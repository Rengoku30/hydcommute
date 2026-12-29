import { HYDERABAD_METRO, MetroLine, MetroStation, getHmrlFare } from '../data/hyderabadMetro';
import {
  FuelSettings,
  LatLng,
  MetroLegDetail,
  ModeEstimate,
  RouteResult,
  StopPoint,
  TrafficProfile,
  TripOptions,
} from '../types/trip';
import { formatTime12Hour, haversineKm } from './geo';

const INTERCHANGE_TRANSFER_MIN = 5;
const STATION_ENTRY_WAIT_MIN = 6;
const WALK_THRESHOLD_KM = 1.2;
const ROAD_CIRCUITY = 1.28;

export interface NearestStationResult {
  station: MetroStation;
  airDistanceKm: number;
  roadDistanceKm: number;
}

export function findNearestMetroStation(point: LatLng): NearestStationResult {
  let best = HYDERABAD_METRO.stations[0];
  let bestAirKm = Number.POSITIVE_INFINITY;
  for (const s of HYDERABAD_METRO.stations) {
    const d = haversineKm(point, s);
    if (d < bestAirKm) {
      bestAirKm = d;
      best = s;
    }
  }
  return {
    station: best,
    airDistanceKm: bestAirKm,
    roadDistanceKm: Math.round(bestAirKm * ROAD_CIRCUITY * 100) / 100,
  };
}

export interface MetroPathResult {
  stationIds: string[];
  stationHops: number;
  linesUsed: MetroLine[];
  interchanges: string[];
  rideMinutes: number;
  ticketFare: number;
}

export function findMetroShortestPath(fromId: string, toId: string): MetroPathResult | null {
  if (fromId === toId) {
    return {
      stationIds: [fromId],
      stationHops: 0,
      linesUsed: [],
      interchanges: [],
      rideMinutes: 0,
      ticketFare: 0,
    };
  }

  interface State {
    key: string;
    stationId: string;
    line: MetroLine | null;
    cost: number;
    path: string[];
    lines: MetroLine[];
    interchanges: string[];
  }

  const dist = new Map<string, number>();
  const queue: State[] = [
    {
      key: `${fromId}:NONE`,
      stationId: fromId,
      line: null,
      cost: 0,
      path: [fromId],
      lines: [],
      interchanges: [],
    },
  ];
  dist.set(`${fromId}:NONE`, 0);

  let bestGoal: State | null = null;

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const curr = queue.shift()!;

    if (curr.stationId === toId) {
      bestGoal = curr;
      break;
    }

    const edges = HYDERABAD_METRO.adjacency.get(curr.stationId) ?? [];
    for (const edge of edges) {
      const isTransfer = curr.line !== null && curr.line !== edge.line;
      const nextCost = curr.cost + edge.minutes + (isTransfer ? INTERCHANGE_TRANSFER_MIN : 0);
      const nextKey = `${edge.to}:${edge.line}`;

      if (nextCost < (dist.get(nextKey) ?? Number.POSITIVE_INFINITY)) {
        dist.set(nextKey, nextCost);
        const nextLines = curr.lines.includes(edge.line) ? curr.lines : [...curr.lines, edge.line];
        const nextInterchanges = isTransfer
          ? [...curr.interchanges, HYDERABAD_METRO.stationMap.get(curr.stationId)?.name ?? curr.stationId]
          : curr.interchanges;

        queue.push({
          key: nextKey,
          stationId: edge.to,
          line: edge.line,
          cost: nextCost,
          path: [...curr.path, edge.to],
          lines: nextLines,
          interchanges: nextInterchanges,
        });
      }
    }
  }

  if (!bestGoal) return null;

  const hops = Math.max(0, bestGoal.path.length - 1);
  return {
    stationIds: bestGoal.path,
    stationHops: hops,
    linesUsed: bestGoal.lines,
    interchanges: bestGoal.interchanges,
    rideMinutes: Math.round(bestGoal.cost),
    ticketFare: getHmrlFare(hops),
  };
}

function estimateFeederLeg(distanceKm: number, traffic: TrafficProfile): {
  mode: 'Walk' | 'Rapido Bike / Auto';
  cost: number;
  minutes: number;
} {
  if (distanceKm <= 0.15) {
    return { mode: 'Walk', cost: 0, minutes: 2 };
  }
  if (distanceKm <= WALK_THRESHOLD_KM) {
    return {
      mode: 'Walk',
      cost: 0,
      minutes: Math.max(3, Math.round((distanceKm / 4.5) * 60)),
    };
  }
  const baseFeederCost = 22 + Math.max(0, distanceKm - 1.5) * 9.5;
  const rideMin = Math.max(6, Math.round((distanceKm / 20) * 60 * traffic.bikeSpeedMultiplier + 4));
  return {
    mode: 'Rapido Bike / Auto',
    cost: Math.round(baseFeederCost),
    minutes: rideMin,
  };
}

const DEFAULT_OPTIONS: TripOptions = { passengers: 1, roundTrip: false, lockEndDestination: false };

export function estimateHyderabadMetro(
  stops: StopPoint[],
  route: RouteResult,
  traffic: TrafficProfile,
  settings?: Partial<FuelSettings>,
  options: TripOptions = DEFAULT_OPTIONS
): ModeEstimate {
  const metroLegs: MetroLegDetail[] = [];
  let oneWayCostPerPax = 0;
  let oneWayMin = 0;
  let anyImpractical = false;
  let firstImpracticalReason: string | undefined;

  // Hard operating-hours guard: Hyderabad Metro operates 6:00 AM (360) – 11:00 PM (1380)
  const depMin = traffic.departureMinutesFromMidnight;
  const metroClosed = depMin < 360 || depMin >= 1380;
  if (metroClosed) {
    anyImpractical = true;
    firstImpracticalReason = `Hyderabad Metro is closed at ${formatTime12Hour(depMin)} (operates 6:00 AM – 11:00 PM).`;
  }

  const smartCardDiscount = settings?.metroSmartCard ? 0.9 : 1.0;

  for (let i = 0; i < route.legs.length; i++) {
    const leg = route.legs[i];
    const fromStop = stops[leg.fromIndex];
    const toStop = stops[leg.toIndex];

    if (leg.isZeroDistance) {
      metroLegs.push({
        legIndex: i,
        fromName: leg.fromName,
        toName: leg.toName,
        boardStation: 'Same location',
        alightStation: 'Same location',
        stationCount: 0,
        linesUsed: [],
        interchanges: [],
        firstMileKm: 0,
        firstMileMode: 'Walk',
        firstMileCost: 0,
        firstMileMin: 0,
        metroTicketCost: 0,
        metroRideMin: 0,
        lastMileKm: 0,
        lastMileMode: 'Walk',
        lastMileCost: 0,
        lastMileMin: 0,
        totalLegCost: 0,
        totalLegMin: 0,
        practical: true,
      });
      continue;
    }

    const nearestStart = findNearestMetroStation(fromStop);
    const nearestEnd = findNearestMetroStation(toStop);
    const firstMile = estimateFeederLeg(nearestStart.roadDistanceKm, traffic);
    const lastMile = estimateFeederLeg(nearestEnd.roadDistanceKm, traffic);

    const sameStation = nearestStart.station.id === nearestEnd.station.id;
    const totalFeederKm = nearestStart.roadDistanceKm + nearestEnd.roadDistanceKm;
    const feederDominates = leg.distanceKm > 0 && totalFeederKm >= leg.distanceKm * 0.85;
    const tooFarFromMetro = nearestStart.roadDistanceKm > 9 || nearestEnd.roadDistanceKm > 9;

    const path = findMetroShortestPath(nearestStart.station.id, nearestEnd.station.id);

    let practical = !metroClosed;
    let impracticalReason: string | undefined = metroClosed ? firstImpracticalReason : undefined;

    if (!metroClosed) {
      if (sameStation) {
        practical = false;
        impracticalReason = `Both "${leg.fromName}" and "${leg.toName}" map to ${nearestStart.station.name} Metro — road travel is direct.`;
      } else if (tooFarFromMetro) {
        practical = false;
        const farPlace = nearestStart.roadDistanceKm > 9 ? leg.fromName : leg.toName;
        impracticalReason = `"${farPlace}" is over 9 km from the nearest Metro station (no direct HMRL coverage yet).`;
      } else if (feederDominates) {
        practical = false;
        impracticalReason = `First/last-mile feeder (${totalFeederKm.toFixed(1)} km) nearly equals the direct road distance (${leg.distanceKm.toFixed(1)} km).`;
      } else if (!path) {
        practical = false;
        impracticalReason = 'No Metro rail path found between nearest stations.';
      }
    }

    const metroRideMin = path ? path.rideMinutes + STATION_ENTRY_WAIT_MIN : 0;
    const metroTicketCost = path ? Math.round(path.ticketFare * smartCardDiscount) : 0;
    const legCost = firstMile.cost + metroTicketCost + lastMile.cost;
    const legMin = firstMile.minutes + metroRideMin + lastMile.minutes;

    if (!practical) {
      anyImpractical = true;
      if (!firstImpracticalReason) firstImpracticalReason = impracticalReason;
    }

    oneWayCostPerPax += legCost;
    oneWayMin += legMin;

    metroLegs.push({
      legIndex: i,
      fromName: leg.fromName,
      toName: leg.toName,
      boardStation: nearestStart.station.name,
      alightStation: nearestEnd.station.name,
      stationCount: path?.stationHops ?? 0,
      linesUsed: path?.linesUsed ?? [],
      interchanges: path?.interchanges ?? [],
      firstMileKm: nearestStart.roadDistanceKm,
      firstMileMode: firstMile.mode,
      firstMileCost: firstMile.cost,
      firstMileMin: firstMile.minutes,
      metroTicketCost,
      metroRideMin,
      lastMileKm: nearestEnd.roadDistanceKm,
      lastMileMode: lastMile.mode,
      lastMileCost: lastMile.cost,
      lastMileMin: lastMile.minutes,
      totalLegCost: legCost,
      totalLegMin: legMin,
      practical,
      impracticalReason,
    });
  }

  const mult = options.roundTrip ? 2 : 1;
  const pax = options.passengers;
  const costPerPax = oneWayCostPerPax * mult;
  const totalCost = costPerPax * pax;
  const totalMin = Math.round(oneWayMin * mult);

  const allLines = Array.from(new Set(metroLegs.flatMap((l) => l.linesUsed)));
  const allInterchanges = Array.from(new Set(metroLegs.flatMap((l) => l.interchanges)));
  const totalTickets = metroLegs.reduce((sum, l) => sum + l.metroTicketCost, 0) * mult;
  const totalFeeder = metroLegs.reduce((sum, l) => sum + l.firstMileCost + l.lastMileCost, 0) * mult;

  const notes: string[] = [];
  if (allLines.length > 0) {
    notes.push(`Lines: ${allLines.join(', ')} Line${settings?.metroSmartCard ? ' (10% Smart Card applied)' : ''}`);
  }
  if (allInterchanges.length > 0) {
    notes.push(`Interchange at ${allInterchanges.join(', ')} (+5 min)`);
  }
  notes.push(
    totalFeeder > 0
      ? `Includes ₹${totalTickets} HMRL ticket(s) + ₹${totalFeeder} first/last-mile feeder${pax > 1 ? ` per person (₹${totalCost} total for ${pax})` : ''}`
      : `Walkable stations — ₹${totalTickets} HMRL ticket(s), ₹0 feeder${pax > 1 ? ` (₹${totalCost} total for ${pax})` : ''}`
  );
  if (options.roundTrip) {
    notes.push('Includes Return Trip (×2 fare & duration)');
  }

  return {
    id: 'hmrl-metro',
    category: 'metro',
    provider: 'HMRL Metro',
    name: 'Hyderabad Metro + Feeder',
    subtitle:
      allLines.length > 0
        ? `${allLines.join(' · ')} Line${settings?.metroSmartCard ? ' · Smart Card' : ''}`
        : 'HMRL Rail Network',
    costMin: costPerPax,
    costMax: costPerPax,
    totalCostMin: totalCost,
    totalCostMax: totalCost,
    durationMin: totalMin,
    arrivalTimeFormatted: formatTime12Hour(traffic.departureMinutesFromMidnight + totalMin),
    practical: !anyImpractical && route.totalDistanceKm >= 0.1,
    impracticalReason: firstImpracticalReason,
    badges: [],
    notes,
    multiStopBehavior:
      route.legs.length > 1
        ? `${route.legs.length} separate Metro tickets${options.roundTrip ? ' (×2 Round Trip)' : ''}`
        : options.roundTrip
          ? 'Round-trip HMRL tickets'
          : 'Single HMRL ticket + station access',
    metroLegs,
    legBreakdown: metroLegs.map((ml, idx) => ({
      fromName: ml.fromName,
      toName: ml.toName,
      distanceKm: route.legs[idx]?.distanceKm ?? 0,
      durationMin: ml.totalLegMin,
      costMin: ml.totalLegCost,
      costMax: ml.totalLegCost,
      note: ml.practical
        ? `${ml.boardStation} → ${ml.alightStation} (${ml.stationCount} stops, ₹${ml.metroTicketCost} + ₹${ml.firstMileCost + ml.lastMileCost} feeder)`
        : ml.impracticalReason,
    })),
  };
}
