import { estimateHyderabadPublicTransit } from '../data/hyderabadTransit';
import {
  FuelSettings,
  FuelType,
  ModeEstimate,
  RouteResult,
  StopPoint,
  TrafficProfile,
  TripOptions,
  VehicleClass,
} from '../types/trip';
import { formatTime12Hour } from './geo';
import { estimateHyderabadMetro } from './metroRouter';
import { getLegTrafficAdjustedDuration } from './traffic';

export const DEFAULT_FUEL_SETTINGS: FuelSettings = {
  petrolPrice: 107.41, // Hyderabad petrol baseline ₹/L
  dieselPrice: 95.65, // Hyderabad diesel baseline ₹/L
  cngPrice: 95.0, // Hyderabad CNG baseline ₹/kg
  electricityRate: 9.0, // Telangana domestic EV charging ₹/kWh
  vehicleClass: 'hatchback',
  twoWheelerMileage: 45, // km/L
  evScooterEfficiency: 40, // km/kWh (e.g., Ather / Ola S1)
  carPetrolMileage: 15, // km/L city
  carDieselMileage: 19, // km/L city
  carCngMileage: 22, // km/kg city
  evCarEfficiency: 6.5, // km/kWh (e.g., Tata Nexon EV / Tiago EV)
  stopWaitMinutes: 5,
  includeParking: false,
  parkingPerStop: 30,
  includeOrrToll: false,
  orrTollAmount: 70,
  metroSmartCard: false,
  surgeOverride: null,
};

export const DEFAULT_TRIP_OPTIONS: TripOptions = {
  passengers: 1,
  roundTrip: false,
  lockEndDestination: false,
};

export const VEHICLE_VALID_FUELS: Record<VehicleClass, FuelType[]> = {
  two_wheeler: ['petrol', 'ev'],
  hatchback: ['petrol', 'diesel', 'cng', 'ev'],
  sedan: ['petrol', 'diesel', 'cng', 'ev'],
  suv: ['petrol', 'diesel', 'cng', 'ev'],
};

const VEHICLE_MILEAGE_FACTOR: Record<VehicleClass, number> = {
  two_wheeler: 1.0,
  hatchback: 1.0,
  sedan: 0.92,
  suv: 0.8,
};

const VEHICLE_LABELS: Record<VehicleClass, string> = {
  two_wheeler: 'Scooter / Bike',
  hatchback: 'Hatchback',
  sedan: 'Sedan',
  suv: 'SUV',
};

interface RideTariff {
  id: string;
  provider: 'Uber' | 'Ola' | 'Rapido';
  name: string;
  subtitle: string;
  isTwoWheeler: boolean;
  maxPassengersPerVehicle: number;
  supportsMultiStopWait: boolean;
  baseFare: number;
  perKm: number;
  perMin: number;
  minFare: number;
  waitPerMin: number;
}

const HYDERABAD_RIDE_TARIFFS: RideTariff[] = [
  {
    id: 'rapido-bike',
    provider: 'Rapido',
    name: 'Rapido Bike Taxi',
    subtitle: '2-Wheeler · Fast through jams',
    isTwoWheeler: true,
    maxPassengersPerVehicle: 1,
    supportsMultiStopWait: false,
    baseFare: 20,
    perKm: 7.5,
    perMin: 1.0,
    minFare: 30,
    waitPerMin: 0,
  },
  {
    id: 'rapido-auto',
    provider: 'Rapido',
    name: 'Rapido Auto',
    subtitle: '3-Wheeler · Up to 3 pax/auto',
    isTwoWheeler: false,
    maxPassengersPerVehicle: 3,
    supportsMultiStopWait: false,
    baseFare: 30,
    perKm: 13.0,
    perMin: 1.2,
    minFare: 45,
    waitPerMin: 0,
  },
  {
    id: 'rapido-cab',
    provider: 'Rapido',
    name: 'Rapido Cab Economy',
    subtitle: 'AC Hatchback · Up to 4 pax',
    isTwoWheeler: false,
    maxPassengersPerVehicle: 4,
    supportsMultiStopWait: true,
    baseFare: 55,
    perKm: 14.5,
    perMin: 1.6,
    minFare: 85,
    waitPerMin: 2.0,
  },
  {
    id: 'uber-moto',
    provider: 'Uber',
    name: 'Uber Moto',
    subtitle: '2-Wheeler · Beat traffic',
    isTwoWheeler: true,
    maxPassengersPerVehicle: 1,
    supportsMultiStopWait: false,
    baseFare: 22,
    perKm: 8.0,
    perMin: 1.0,
    minFare: 32,
    waitPerMin: 0,
  },
  {
    id: 'uber-auto',
    provider: 'Uber',
    name: 'Uber Auto',
    subtitle: '3-Wheeler · Up to 3 pax/auto',
    isTwoWheeler: false,
    maxPassengersPerVehicle: 3,
    supportsMultiStopWait: false,
    baseFare: 32,
    perKm: 13.5,
    perMin: 1.3,
    minFare: 50,
    waitPerMin: 0,
  },
  {
    id: 'uber-go',
    provider: 'Uber',
    name: 'Uber Go',
    subtitle: 'AC Hatchback · Up to 4 pax',
    isTwoWheeler: false,
    maxPassengersPerVehicle: 4,
    supportsMultiStopWait: true,
    baseFare: 60,
    perKm: 15.5,
    perMin: 1.8,
    minFare: 95,
    waitPerMin: 2.5,
  },
  {
    id: 'uber-premier',
    provider: 'Uber',
    name: 'Uber Premier',
    subtitle: 'AC Sedan · Up to 4 pax',
    isTwoWheeler: false,
    maxPassengersPerVehicle: 4,
    supportsMultiStopWait: true,
    baseFare: 75,
    perKm: 18.5,
    perMin: 2.1,
    minFare: 120,
    waitPerMin: 3.0,
  },
  {
    id: 'ola-bike',
    provider: 'Ola',
    name: 'Ola Bike',
    subtitle: '2-Wheeler · Quick solo ride',
    isTwoWheeler: true,
    maxPassengersPerVehicle: 1,
    supportsMultiStopWait: false,
    baseFare: 21,
    perKm: 7.8,
    perMin: 1.0,
    minFare: 30,
    waitPerMin: 0,
  },
  {
    id: 'ola-auto',
    provider: 'Ola',
    name: 'Ola Auto',
    subtitle: '3-Wheeler · Up to 3 pax/auto',
    isTwoWheeler: false,
    maxPassengersPerVehicle: 3,
    supportsMultiStopWait: false,
    baseFare: 32,
    perKm: 13.5,
    perMin: 1.25,
    minFare: 48,
    waitPerMin: 0,
  },
  {
    id: 'ola-mini',
    provider: 'Ola',
    name: 'Ola Mini',
    subtitle: 'AC Hatchback · Up to 4 pax',
    isTwoWheeler: false,
    maxPassengersPerVehicle: 4,
    supportsMultiStopWait: true,
    baseFare: 58,
    perKm: 15.2,
    perMin: 1.75,
    minFare: 90,
    waitPerMin: 2.5,
  },
  {
    id: 'ola-prime-sedan',
    provider: 'Ola',
    name: 'Ola Prime Sedan',
    subtitle: 'AC Sedan · Up to 4 pax',
    isTwoWheeler: false,
    maxPassengersPerVehicle: 4,
    supportsMultiStopWait: true,
    baseFare: 72,
    perKm: 18.0,
    perMin: 2.0,
    minFare: 115,
    waitPerMin: 3.0,
  },
];

export function buildGoogleMapsDirectionsUrl(stops: StopPoint[]): string {
  if (stops.length < 2) return 'https://www.google.com/maps';
  const origin = `${stops[0].lat.toFixed(6)},${stops[0].lng.toFixed(6)}`;
  const destination = `${stops[stops.length - 1].lat.toFixed(6)},${stops[stops.length - 1].lng.toFixed(6)}`;
  const waypoints = stops
    .slice(1, -1)
    .map((s) => `${s.lat.toFixed(6)},${s.lng.toFixed(6)}`)
    .join('|');
  const params = new URLSearchParams({
    api: '1',
    origin,
    destination,
    travelmode: 'driving',
  });
  if (waypoints) params.set('waypoints', waypoints);
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function buildProviderBookingLink(
  provider: 'Uber' | 'Ola' | 'Rapido',
  stops: StopPoint[]
): { url: string; label: string } {
  const start = stops[0];
  const end = stops[stops.length - 1];
  if (!start || !end) return { url: 'https://m.uber.com', label: `Open ${provider}` };

  if (provider === 'Uber') {
    const u = `https://m.uber.com/ul/?action=setPickup&pickup[latitude]=${start.lat.toFixed(5)}&pickup[longitude]=${start.lng.toFixed(5)}&pickup[nickname]=${encodeURIComponent(start.name)}&dropoff[latitude]=${end.lat.toFixed(5)}&dropoff[longitude]=${end.lng.toFixed(5)}&dropoff[nickname]=${encodeURIComponent(end.name)}`;
    return { url: u, label: 'Open Uber' };
  }
  if (provider === 'Ola') {
    const u = `https://book.olacabs.com/?lat=${start.lat.toFixed(5)}&lng=${start.lng.toFixed(5)}&drop_lat=${end.lat.toFixed(5)}&drop_lng=${end.lng.toFixed(5)}&utm_source=hydcommute`;
    return { url: u, label: 'Open Ola' };
  }
  return { url: 'https://www.rapido.bike/', label: 'Open Rapido' };
}

function buildFuelEstimates(
  route: RouteResult,
  traffic: TrafficProfile,
  settings: FuelSettings,
  options: TripOptions
): ModeEstimate[] {
  const estimates: ModeEstimate[] = [];
  const mult = options.roundTrip ? 2 : 1;
  const pax = options.passengers;
  const intermediateStops = Math.max(0, route.legs.length - 1);
  const parkingStops = route.legs.length;
  const parkingCost = settings.includeParking ? parkingStops * settings.parkingPerStop * mult : 0;

  // 1. Personal Two-Wheelers (Petrol & EV — max 2 riders per bike)
  const twoWheelerVehicles = Math.ceil(pax / 2);
  const twoWheelerConfigs: {
    id: string;
    name: string;
    fuelType: FuelType;
    unit: string;
    price: number;
    mileage: number;
    idleImpact: number;
  }[] = [
    {
      id: 'fuel-bike-petrol',
      name: 'Own Bike / Scooter (Petrol)',
      fuelType: 'petrol',
      unit: 'L',
      price: settings.petrolPrice,
      mileage: Math.max(10, settings.twoWheelerMileage),
      idleImpact: 0.5,
    },
    {
      id: 'fuel-bike-ev',
      name: 'Own EV Scooter (Electric)',
      fuelType: 'ev',
      unit: 'kWh',
      price: settings.electricityRate,
      mileage: Math.max(15, settings.evScooterEfficiency),
      idleImpact: 0.1, // EVs don't idle-burn fuel in jams
    },
  ];

  for (const tw of twoWheelerConfigs) {
    const effectiveMileage = tw.mileage / (1 + (traffic.idleFuelBurnFactor - 1) * tw.idleImpact);
    const legBreakdown = route.legs.map((leg) => {
      const dur = getLegTrafficAdjustedDuration(
        leg.freeFlowDurationMin,
        leg.distanceKm,
        leg.passesHotspot,
        traffic,
        true
      );
      const cost = (leg.distanceKm / effectiveMileage) * tw.price;
      return {
        fromName: leg.fromName,
        toName: leg.toName,
        distanceKm: leg.distanceKm,
        durationMin: Math.round(dur),
        costMin: Math.round(cost),
        costMax: Math.round(cost),
      };
    });
    const oneWayTotalFuel = (route.totalDistanceKm / effectiveMileage) * tw.price;
    const totalGroupCost = Math.round((oneWayTotalFuel * mult + parkingCost * 0.5) * twoWheelerVehicles);
    const perPersonCost = Math.round(totalGroupCost / pax);
    const totalMin = Math.round(legBreakdown.reduce((s, l) => s + l.durationMin, 0) * mult);

    estimates.push({
      id: tw.id,
      category: 'fuel',
      provider: 'Personal Fuel',
      name: tw.name,
      subtitle: `${tw.mileage} km/${tw.unit} · ₹${tw.price.toFixed(2)}/${tw.unit}`,
      fuelType: tw.fuelType,
      costMin: perPersonCost,
      costMax: perPersonCost,
      totalCostMin: totalGroupCost,
      totalCostMax: totalGroupCost,
      durationMin: totalMin,
      arrivalTimeFormatted: formatTime12Hour(traffic.departureMinutesFromMidnight + totalMin),
      practical: route.totalDistanceKm >= 0.1,
      badges: [],
      notes: [
        tw.fuelType === 'ev'
          ? `Zero tailpipe idle burn in Hyderabad jams (~${((route.totalDistanceKm * mult) / effectiveMileage).toFixed(2)} kWh)`
          : `Traffic-adjusted mileage: ${effectiveMileage.toFixed(1)} km/L (faster filtering in jams)`,
        'Note: Two-wheelers are not permitted on Outer Ring Road (ORR).',
        ...(twoWheelerVehicles > 1 ? [`Requires ${twoWheelerVehicles} two-wheelers for ${pax} passengers`] : []),
        ...(options.roundTrip ? ['Includes Return Trip (×2 distance & time)'] : []),
      ],
      multiStopBehavior:
        intermediateStops > 0
          ? `Own vehicle across ${route.legs.length} legs${options.roundTrip ? ' (Round Trip)' : ''}`
          : options.roundTrip
            ? 'Round-trip drive'
            : 'Direct drive',
      legBreakdown,
    });
  }

  // 2. Personal Car — Petrol, Diesel, CNG, and EV (splits cleanly across 1–4 passengers)
  const carClass = settings.vehicleClass === 'two_wheeler' ? 'hatchback' : settings.vehicleClass;
  const classFactor = VEHICLE_MILEAGE_FACTOR[carClass];
  const classLabel = VEHICLE_LABELS[carClass];
  const tollCost = settings.includeOrrToll ? settings.orrTollAmount * mult : 0;

  const carFuels: {
    fuelType: FuelType;
    label: string;
    unit: string;
    price: number;
    baseMileage: number;
    idleFactor: number;
  }[] = [
    {
      fuelType: 'petrol',
      label: 'Petrol',
      unit: 'L',
      price: settings.petrolPrice,
      baseMileage: Math.max(5, settings.carPetrolMileage * classFactor),
      idleFactor: traffic.idleFuelBurnFactor,
    },
    {
      fuelType: 'diesel',
      label: 'Diesel',
      unit: 'L',
      price: settings.dieselPrice,
      baseMileage: Math.max(6, settings.carDieselMileage * classFactor),
      idleFactor: traffic.idleFuelBurnFactor,
    },
    {
      fuelType: 'cng',
      label: 'CNG',
      unit: 'kg',
      price: settings.cngPrice,
      baseMileage: Math.max(8, settings.carCngMileage * classFactor),
      idleFactor: traffic.idleFuelBurnFactor,
    },
    {
      fuelType: 'ev',
      label: 'EV',
      unit: 'kWh',
      price: settings.electricityRate,
      baseMileage: Math.max(4, settings.evCarEfficiency * classFactor),
      idleFactor: 1 + (traffic.idleFuelBurnFactor - 1) * 0.15, // AC draw only in traffic
    },
  ];

  for (const cf of carFuels) {
    const effectiveMileage = cf.baseMileage / cf.idleFactor;
    const legBreakdown = route.legs.map((leg) => {
      const dur = getLegTrafficAdjustedDuration(
        leg.freeFlowDurationMin,
        leg.distanceKm,
        leg.passesHotspot,
        traffic,
        false
      );
      const units = leg.distanceKm / effectiveMileage;
      const cost = units * cf.price;
      return {
        fromName: leg.fromName,
        toName: leg.toName,
        distanceKm: leg.distanceKm,
        durationMin: Math.round(dur),
        costMin: Math.round(cost),
        costMax: Math.round(cost),
      };
    });

    const fuelUnits = (route.totalDistanceKm * mult) / effectiveMileage;
    const fuelCost = fuelUnits * cf.price;
    const totalGroupCost = Math.round(fuelCost + parkingCost + tollCost);
    const perPersonCost = Math.round(totalGroupCost / pax);
    const totalMin = Math.round(legBreakdown.reduce((s, l) => s + l.durationMin, 0) * mult);
    const idlePct = Math.round((cf.idleFactor - 1) * 100);

    estimates.push({
      id: `fuel-car-${cf.fuelType}`,
      category: 'fuel',
      provider: 'Personal Fuel',
      name: `Own ${classLabel} (${cf.label})`,
      subtitle: `${cf.baseMileage.toFixed(1)} km/${cf.unit} · ₹${cf.price.toFixed(2)}/${cf.unit}`,
      fuelType: cf.fuelType,
      costMin: perPersonCost,
      costMax: perPersonCost,
      totalCostMin: totalGroupCost,
      totalCostMax: totalGroupCost,
      durationMin: totalMin,
      arrivalTimeFormatted: formatTime12Hour(traffic.departureMinutesFromMidnight + totalMin),
      practical: route.totalDistanceKm >= 0.1,
      badges: [],
      notes: [
        cf.fuelType === 'ev'
          ? `Uses ~${fuelUnits.toFixed(2)} kWh (home tariff ₹${cf.price}/unit; minimal traffic idle loss)`
          : `Uses ~${fuelUnits.toFixed(2)} ${cf.unit} of ${cf.label}${idlePct > 0 ? ` (+${idlePct}% Hyderabad traffic idle burn)` : ''}`,
        ...(pax > 1 ? [`Split across ${pax} passengers: ₹${perPersonCost}/person (₹${totalGroupCost} total)`] : []),
        ...(parkingCost > 0 ? [`Includes ₹${parkingCost} parking`] : []),
        ...(tollCost > 0 ? [`Includes ₹${tollCost} ORR toll`] : []),
        ...(options.roundTrip ? ['Includes Return Trip (×2 distance & time)'] : []),
      ],
      multiStopBehavior:
        intermediateStops > 0
          ? `Own car across ${route.legs.length} legs${options.roundTrip ? ' (Round Trip)' : ''}`
          : options.roundTrip
            ? 'Round-trip drive'
            : 'Direct drive',
      legBreakdown,
    });
  }

  return estimates;
}

function buildRideEstimates(
  stops: StopPoint[],
  route: RouteResult,
  traffic: TrafficProfile,
  settings: FuelSettings,
  options: TripOptions
): ModeEstimate[] {
  const mult = options.roundTrip ? 2 : 1;
  const pax = options.passengers;
  const intermediateStops = Math.max(0, route.legs.length - 1);
  const surgeMin = settings.surgeOverride ?? traffic.surgeMin;
  const surgeMax = settings.surgeOverride ?? traffic.surgeMax;
  const tollCost = settings.includeOrrToll ? settings.orrTollAmount * mult : 0;

  return HYDERABAD_RIDE_TARIFFS.map((t) => {
    const vehiclesNeeded = Math.ceil(pax / t.maxPassengersPerVehicle);
    const pickupWaitMin = t.isTwoWheeler ? 4 : 6;

    const perLegData = route.legs.map((leg) => {
      if (leg.isZeroDistance) {
        return {
          fromName: leg.fromName,
          toName: leg.toName,
          distanceKm: 0,
          durationMin: 0,
          costMin: 0,
          costMax: 0,
          note: 'Same location (₹0)',
        };
      }
      const rideMin = getLegTrafficAdjustedDuration(
        leg.freeFlowDurationMin,
        leg.distanceKm,
        leg.passesHotspot,
        traffic,
        t.isTwoWheeler
      );

      if (t.supportsMultiStopWait) {
        const variableFare = leg.distanceKm * t.perKm + rideMin * t.perMin;
        return {
          fromName: leg.fromName,
          toName: leg.toName,
          distanceKm: leg.distanceKm,
          durationMin: Math.round(rideMin),
          costMin: Math.round(variableFare * surgeMin),
          costMax: Math.round(variableFare * surgeMax),
        };
      } else {
        const raw = Math.max(t.minFare, t.baseFare + leg.distanceKm * t.perKm + rideMin * t.perMin);
        return {
          fromName: leg.fromName,
          toName: leg.toName,
          distanceKm: leg.distanceKm,
          durationMin: Math.round(rideMin + pickupWaitMin),
          costMin: Math.round(raw * surgeMin),
          costMax: Math.round(raw * surgeMax),
          note: route.legs.length > 1 ? 'Separate booking for this leg' : undefined,
        };
      }
    });

    let oneWayVehicleMin = 0;
    let oneWayVehicleMax = 0;
    let oneWayDurationMin = 0;

    if (t.supportsMultiStopWait) {
      const totalRideMin = perLegData.reduce((s, l) => s + l.durationMin, 0);
      const waitMinTotal = intermediateStops * settings.stopWaitMinutes;
      const waitFee = waitMinTotal * t.waitPerMin;
      const rawFare = Math.max(
        t.minFare,
        t.baseFare + route.totalDistanceKm * t.perKm + totalRideMin * t.perMin + waitFee
      );
      oneWayVehicleMin = Math.round(rawFare * surgeMin);
      oneWayVehicleMax = Math.round(rawFare * surgeMax);
      oneWayDurationMin = Math.round(totalRideMin + waitMinTotal + pickupWaitMin);
    } else {
      oneWayVehicleMin = perLegData.reduce((s, l) => s + l.costMin, 0);
      oneWayVehicleMax = perLegData.reduce((s, l) => s + l.costMax, 0);
      oneWayDurationMin = Math.round(perLegData.reduce((s, l) => s + l.durationMin, 0));
    }

    const totalGroupMin = Math.round(
      oneWayVehicleMin * mult * vehiclesNeeded + (t.supportsMultiStopWait ? tollCost * vehiclesNeeded : 0)
    );
    const totalGroupMax = Math.round(
      oneWayVehicleMax * mult * vehiclesNeeded + (t.supportsMultiStopWait ? tollCost * vehiclesNeeded : 0)
    );
    const perPersonMin = Math.round(totalGroupMin / pax);
    const perPersonMax = Math.round(totalGroupMax / pax);
    const totalDurationMin = Math.round(oneWayDurationMin * mult);

    const notes: string[] = [];
    if (surgeMin > 1.02 || surgeMax > 1.02) {
      notes.push(
        settings.surgeOverride
          ? `Manual surge: ${settings.surgeOverride.toFixed(2)}x`
          : `Traffic surge band: ${surgeMin.toFixed(2)}x – ${surgeMax.toFixed(2)}x`
      );
    }
    if (pax > 1) {
      notes.push(
        vehiclesNeeded > 1
          ? `Needs ${vehiclesNeeded} ${t.isTwoWheeler ? 'bikes' : 'autos'} for ${pax} passengers (₹${totalGroupMin}–₹${totalGroupMax} total)`
          : `1 vehicle split ${pax} ways (₹${totalGroupMin}–₹${totalGroupMax} total)`
      );
    }
    if (intermediateStops > 0) {
      if (t.supportsMultiStopWait) {
        notes.push(
          `Single multi-stop cab (+${intermediateStops * settings.stopWaitMinutes} min stop wait)`
        );
        if (intermediateStops > 3) {
          notes.push('Warning: Most apps cap multi-stop bookings at 3–4 stops.');
        }
      } else {
        notes.push(`${route.legs.length} separate bookings (Bike/Auto do not wait at stops)`);
      }
    }
    if (options.roundTrip) {
      notes.push('Includes Return Trip (×2 fare & duration)');
    }

    const booking = buildProviderBookingLink(t.provider, stops);

    return {
      id: t.id,
      category: 'ride',
      provider: t.provider,
      name: t.name,
      subtitle: t.subtitle,
      costMin: perPersonMin,
      costMax: perPersonMax,
      totalCostMin: totalGroupMin,
      totalCostMax: totalGroupMax,
      durationMin: totalDurationMin,
      arrivalTimeFormatted: formatTime12Hour(traffic.departureMinutesFromMidnight + totalDurationMin),
      practical: route.totalDistanceKm >= 0.1,
      badges: [],
      notes,
      multiStopBehavior:
        intermediateStops > 0
          ? t.supportsMultiStopWait
            ? `Single booking (+${settings.stopWaitMinutes} min wait/stop)`
            : `${route.legs.length} separate leg bookings`
          : options.roundTrip
            ? 'Round-trip bookings'
            : 'Single booking',
      bookingUrl: booking.url,
      bookingLabel: booking.label,
      legBreakdown: perLegData,
    };
  });
}

export function computeAllModeEstimates(
  stops: StopPoint[],
  route: RouteResult,
  traffic: TrafficProfile,
  settings: FuelSettings,
  options: TripOptions = DEFAULT_TRIP_OPTIONS
): ModeEstimate[] {
  const metro = estimateHyderabadMetro(stops, route, traffic, settings, options);
  const publicTransit = estimateHyderabadPublicTransit(stops, route, traffic, options);
  const fuels = buildFuelEstimates(route, traffic, settings, options);
  const rides = buildRideEstimates(stops, route, traffic, settings, options);

  const all = [metro, ...publicTransit, ...fuels, ...rides];
  const practicalModes = all.filter((m) => m.practical && m.durationMin > 0);

  if (practicalModes.length > 0) {
    const fastest = practicalModes.reduce((best, curr) =>
      curr.durationMin < best.durationMin ? curr : best
    );
    fastest.badges.push('Fastest');

    const midCost = (m: ModeEstimate) => (m.costMin + m.costMax) / 2;
    const cheapest = practicalModes.reduce((best, curr) =>
      midCost(curr) < midCost(best) ? curr : best
    );
    cheapest.badges.push('Cheapest');

    const minT = Math.min(...practicalModes.map((m) => m.durationMin));
    const maxT = Math.max(...practicalModes.map((m) => m.durationMin));
    const minC = Math.min(...practicalModes.map(midCost));
    const maxC = Math.max(...practicalModes.map(midCost));

    const score = (m: ModeEstimate) => {
      const tNorm = maxT === minT ? 0 : (m.durationMin - minT) / (maxT - minT);
      const cNorm = maxC === minC ? 0 : (midCost(m) - minC) / (maxC - minC);
      return 0.52 * tNorm + 0.48 * cNorm;
    };

    const bestValue = practicalModes.reduce((best, curr) =>
      score(curr) < score(best) ? curr : best
    );
    bestValue.badges.push('Best Value');
  }

  return all;
}
