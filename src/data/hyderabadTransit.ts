import { LatLng, ModeEstimate, RouteResult, StopPoint, TrafficProfile, TripOptions } from '../types/trip';
import { formatTime12Hour, haversineKm } from '../engine/geo';
import { getLegTrafficAdjustedDuration } from '../engine/traffic';

export interface MmtsStation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  corridor: 'Lingampally-Falaknuma' | 'Lingampally-Hyderabad';
}

// Major Hyderabad MMTS Suburban Rail stations
export const MMTS_STATIONS: MmtsStation[] = [
  { id: 'mmts-lingampally', name: 'Lingampally MMTS', lat: 17.4832, lng: 78.3168, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-chandanagar', name: 'Chandanagar MMTS', lat: 17.4926, lng: 78.3277, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-hafeezpet', name: 'Hafeezpet MMTS', lat: 17.4859, lng: 78.3612, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-hitec', name: 'Hi-Tech City MMTS', lat: 17.4682, lng: 78.3827, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-borabanda', name: 'Borabanda MMTS', lat: 17.4561, lng: 78.4041, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-bharatnagar', name: 'Bharat Nagar MMTS', lat: 17.4631, lng: 78.4272, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-nature-cure', name: 'Nature Cure Hospital MMTS', lat: 17.4418, lng: 78.4505, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-begumpet', name: 'Begumpet MMTS', lat: 17.4384, lng: 78.4596, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-sanjeevaiah', name: 'Sanjeevaiah Park MMTS', lat: 17.4328, lng: 78.4774, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-secunderabad', name: 'Secunderabad Junction', lat: 17.4344, lng: 78.5013, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-sitaphalmandi', name: 'Sitaphalmandi MMTS', lat: 17.4272, lng: 78.5162, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-arts-college', name: 'Arts College MMTS', lat: 17.4193, lng: 78.5159, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-jamia-osmania', name: 'Jamia Osmania MMTS', lat: 17.4109, lng: 78.5131, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-vidyanagar', name: 'Vidyanagar MMTS', lat: 17.4034, lng: 78.5105, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-kacheguda', name: 'Kacheguda MMTS', lat: 17.3887, lng: 78.4987, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-malakpet', name: 'Malakpet MMTS', lat: 17.3765, lng: 78.4944, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-dabeerpura', name: 'Dabeerpura MMTS', lat: 17.3672, lng: 78.4879, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-yakutpura', name: 'Yakutpura MMTS', lat: 17.3582, lng: 78.4852, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-falaknuma', name: 'Falaknuma MMTS', lat: 17.3324, lng: 78.4682, corridor: 'Lingampally-Falaknuma' },
  { id: 'mmts-khairatabad', name: 'Khairatabad MMTS', lat: 17.4106, lng: 78.4609, corridor: 'Lingampally-Hyderabad' },
  { id: 'mmts-lakdikapul', name: 'Lakdikapul MMTS', lat: 17.4017, lng: 78.4616, corridor: 'Lingampally-Hyderabad' },
  { id: 'mmts-nampally', name: 'Hyderabad Deccan (Nampally)', lat: 17.3905, lng: 78.4682, corridor: 'Lingampally-Hyderabad' },
];

const RGIA_COORDS: LatLng = { lat: 17.2403, lng: 78.4294 };

function findNearestMmts(pt: LatLng): { station: MmtsStation; roadKm: number } {
  let best = MMTS_STATIONS[0];
  let bestAir = Number.POSITIVE_INFINITY;
  for (const s of MMTS_STATIONS) {
    const d = haversineKm(pt, s);
    if (d < bestAir) {
      bestAir = d;
      best = s;
    }
  }
  return { station: best, roadKm: Math.round(bestAir * 1.28 * 100) / 100 };
}

function getTgsrtcFare(distanceKm: number): number {
  if (distanceKm <= 0.1) return 0;
  if (distanceKm <= 4) return 15;
  if (distanceKm <= 8) return 20;
  if (distanceKm <= 14) return 25;
  if (distanceKm <= 22) return 35;
  return 45;
}

function getMmtsFare(distanceKm: number): number {
  if (distanceKm <= 0.1) return 0;
  if (distanceKm <= 12) return 5;
  if (distanceKm <= 24) return 10;
  return 15;
}

/**
 * Estimates TGSRTC Metro Express City Bus, TGSRTC Pushpak AC Airport Bus (when near RGIA),
 * and MMTS Suburban Rail across single or multi-stop Hyderabad trips.
 */
export function estimateHyderabadPublicTransit(
  stops: StopPoint[],
  route: RouteResult,
  traffic: TrafficProfile,
  options: TripOptions
): ModeEstimate[] {
  const results: ModeEstimate[] = [];
  const mult = options.roundTrip ? 2 : 1;
  const pax = options.passengers;

  // 1. TGSRTC Metro Express City Bus
  {
    const depMin = traffic.departureMinutesFromMidnight;
    const isLateNight = depMin < 330 || depMin >= 1380; // 5:30 AM - 11:00 PM
    const legBreakdown = route.legs.map((leg) => {
      if (leg.isZeroDistance) {
        return {
          fromName: leg.fromName,
          toName: leg.toName,
          distanceKm: 0,
          durationMin: 0,
          costMin: 0,
          costMax: 0,
        };
      }
      const busRoadMin =
        getLegTrafficAdjustedDuration(
          leg.freeFlowDurationMin,
          leg.distanceKm,
          leg.passesHotspot,
          traffic,
          false
        ) * 1.28 +
        10; // bus wait + intermediate stops
      const farePerPax = getTgsrtcFare(leg.distanceKm);
      return {
        fromName: leg.fromName,
        toName: leg.toName,
        distanceKm: leg.distanceKm,
        durationMin: Math.round(busRoadMin),
        costMin: farePerPax,
        costMax: farePerPax,
        note: `TGSRTC Metro Express ticket: ₹${farePerPax}/person (+10 min wait/boarding)`,
      };
    });

    const oneWayCostPerPax = legBreakdown.reduce((s, l) => s + l.costMin, 0);
    const oneWayMin = legBreakdown.reduce((s, l) => s + l.durationMin, 0);
    const costPerPax = oneWayCostPerPax * mult;
    const totalCost = costPerPax * pax;
    const totalMin = oneWayMin * mult;

    results.push({
      id: 'tgsrtc-bus',
      category: 'transit',
      provider: 'TGSRTC',
      name: 'TGSRTC Metro Express Bus',
      subtitle: pax > 1 ? `₹${costPerPax}/person · ₹${totalCost} for ${pax}` : 'City Bus · Widest coverage',
      costMin: costPerPax,
      costMax: costPerPax,
      totalCostMin: totalCost,
      totalCostMax: totalCost,
      durationMin: totalMin,
      arrivalTimeFormatted: formatTime12Hour(traffic.departureMinutesFromMidnight + totalMin),
      practical: route.totalDistanceKm >= 0.1 && !isLateNight,
      impracticalReason: isLateNight
        ? 'Limited TGSRTC city bus frequency between 11:00 PM and 5:30 AM.'
        : undefined,
      badges: [],
      notes: [
        'Covers areas outside Metro corridors (Gachibowli, Kondapur, Mehdipatnam, Kompally).',
        'Includes ~10 min average bus wait & stoppages per leg.',
        ...(options.roundTrip ? ['Includes Return Trip (×2 fare & duration)'] : []),
      ],
      multiStopBehavior:
        route.legs.length > 1
          ? `${route.legs.length} separate bus tickets${options.roundTrip ? ' (×2 Round Trip)' : ''}`
          : options.roundTrip
            ? 'Round-trip bus tickets'
            : 'Single TGSRTC ticket',
      legBreakdown,
    });
  }

  // 2. TGSRTC Pushpak AC Airport Bus (shown whenever any stop is within 4 km of RGIA Airport)
  const involvesAirport = stops.some((s) => haversineKm(s, RGIA_COORDS) <= 4.0);
  if (involvesAirport && route.totalDistanceKm >= 0.1) {
    const oneWayPerPax = 280; // Standard Pushpak AC Airport Liner fare (₹250–₹300)
    const oneWayMin = Math.round(
      route.legs.reduce(
        (s, leg) =>
          s +
          getLegTrafficAdjustedDuration(
            leg.freeFlowDurationMin,
            leg.distanceKm,
            leg.passesHotspot,
            traffic,
            false
          ),
        0
      ) *
        1.15 +
        15
    );
    const costPerPax = oneWayPerPax * mult;
    const totalCost = costPerPax * pax;
    const totalMin = oneWayMin * mult;

    results.push({
      id: 'tgsrtc-pushpak',
      category: 'transit',
      provider: 'TGSRTC',
      name: 'TGSRTC Pushpak AC Airport Bus',
      subtitle: '24×7 Airport Liner · Direct AC Coach',
      costMin: costPerPax,
      costMax: costPerPax,
      totalCostMin: totalCost,
      totalCostMax: totalCost,
      durationMin: totalMin,
      arrivalTimeFormatted: formatTime12Hour(traffic.departureMinutesFromMidnight + totalMin),
      practical: true,
      badges: [],
      notes: [
        '24×7 electric AC airport coach connecting RGIA with Gachibowli, Miyapur, Jubilee Hills, Secunderabad & LB Nagar.',
        'Huge savings vs airport cabs (~₹800–₹1,400).',
      ],
      multiStopBehavior: options.roundTrip ? 'Round-trip Pushpak tickets' : 'Direct Airport Coach',
      legBreakdown: route.legs.map((leg) => ({
        fromName: leg.fromName,
        toName: leg.toName,
        distanceKm: leg.distanceKm,
        durationMin: Math.round(oneWayMin / Math.max(1, route.legs.length)),
        costMin: Math.round(oneWayPerPax / Math.max(1, route.legs.length)),
        costMax: Math.round(oneWayPerPax / Math.max(1, route.legs.length)),
      })),
    });
  }

  // 3. MMTS Suburban Rail
  {
    let practical = route.totalDistanceKm >= 0.1;
    let reason: string | undefined;
    const depMin = traffic.departureMinutesFromMidnight;
    if (depMin < 330 || depMin >= 1350) {
      practical = false;
      reason = 'MMTS suburban trains generally operate between 5:30 AM and 10:30 PM.';
    }

    const legBreakdown = route.legs.map((leg) => {
      const fromStop = stops[leg.fromIndex];
      const toStop = stops[leg.toIndex];
      const startM = findNearestMmts(fromStop);
      const endM = findNearestMmts(toStop);
      const feederKm = startM.roadKm + endM.roadKm;

      if (startM.station.id === endM.station.id) {
        practical = false;
        reason = reason ?? `Both stops map to ${startM.station.name}; road travel is direct.`;
      } else if (startM.roadKm > 5 || endM.roadKm > 5) {
        practical = false;
        reason = reason ?? 'Stop is over 5 km from the nearest MMTS suburban railway station.';
      } else if (leg.distanceKm > 0 && feederKm >= leg.distanceKm * 0.8) {
        practical = false;
        reason = reason ?? 'Feeder distance to MMTS stations nearly equals direct road distance.';
      }

      const ticket = getMmtsFare(leg.distanceKm);
      const feederCost =
        (startM.roadKm > 1.2 ? Math.round(22 + startM.roadKm * 9) : 0) +
        (endM.roadKm > 1.2 ? Math.round(22 + endM.roadKm * 9) : 0);
      const railMin = Math.max(12, Math.round((leg.distanceKm / 34) * 60) + 12); // ~12 min train wait
      const feederMin = Math.round((feederKm / 14) * 60);

      return {
        fromName: leg.fromName,
        toName: leg.toName,
        distanceKm: leg.distanceKm,
        durationMin: railMin + feederMin,
        costMin: ticket + feederCost,
        costMax: ticket + feederCost,
        note: `${startM.station.name} → ${endM.station.name} (₹${ticket} rail + ₹${feederCost} feeder)`,
      };
    });

    const oneWayPerPax = legBreakdown.reduce((s, l) => s + l.costMin, 0);
    const oneWayMin = legBreakdown.reduce((s, l) => s + l.durationMin, 0);
    const costPerPax = oneWayPerPax * mult;
    const totalCost = costPerPax * pax;
    const totalMin = oneWayMin * mult;

    results.push({
      id: 'mmts-rail',
      category: 'transit',
      provider: 'MMTS Rail',
      name: 'Hyderabad MMTS Local Train',
      subtitle: 'Ultra-low fare suburban rail (₹5–₹15)',
      costMin: costPerPax,
      costMax: costPerPax,
      totalCostMin: totalCost,
      totalCostMax: totalCost,
      durationMin: totalMin,
      arrivalTimeFormatted: formatTime12Hour(traffic.departureMinutesFromMidnight + totalMin),
      practical,
      impracticalReason: reason,
      badges: [],
      notes: [
        'Fastest budget option along Lingampally ↔ HITEC City ↔ Begumpet ↔ Secunderabad ↔ Falaknuma.',
        'Includes ~12 min average train headway + first/last-mile feeder.',
      ],
      multiStopBehavior:
        route.legs.length > 1
          ? `${route.legs.length} separate MMTS tickets`
          : options.roundTrip
            ? 'Round-trip MMTS tickets'
            : 'Single MMTS ticket',
      legBreakdown,
    });
  }

  return results;
}
