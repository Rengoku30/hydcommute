import { describe, expect, it } from 'vitest';
import { isWithinHyderabad } from '../../data/hyderabadPlaces';
import { formatTime12Hour } from '../geo';
import { estimateHyderabadMetro, findMetroShortestPath } from '../metroRouter';
import {
  buildGoogleMapsDirectionsUrl,
  computeAllModeEstimates,
  DEFAULT_FUEL_SETTINGS,
  DEFAULT_TRIP_OPTIONS,
} from '../pricing';
import { analyzeShorterOrder } from '../routeOptimizer';
import { getTrafficProfile } from '../traffic';
import { buildFallbackRoute } from '../../services/routingService';
import { StopPoint } from '../../types/trip';

const AMEERPET: StopPoint = { id: 'a', name: 'Ameerpet', lat: 17.4357, lng: 78.4446 };
const HITEC: StopPoint = { id: 'b', name: 'HITEC City', lat: 17.4504, lng: 78.3808 };
const SECUNDERABAD: StopPoint = { id: 'c', name: 'Secunderabad', lat: 17.4344, lng: 78.5013 };
const MIYAPUR: StopPoint = { id: 'm', name: 'Miyapur', lat: 17.4966, lng: 78.3731 };
const LB_NAGAR: StopPoint = { id: 'l', name: 'LB Nagar', lat: 17.3497, lng: 78.5479 };
const RGIA_AIRPORT: StopPoint = { id: 'r', name: 'RGIA Airport', lat: 17.2403, lng: 78.4294 };

describe('Strict Queue Order, Lock End & Non-Destructive Optimizer', () => {
  it('strictly follows A -> B -> C order in fallback route without reordering', () => {
    const stops = [MIYAPUR, LB_NAGAR, AMEERPET];
    const route = buildFallbackRoute(stops);

    expect(route.legs).toHaveLength(2);
    expect(route.legs[0].fromName).toBe('Miyapur');
    expect(route.legs[0].toName).toBe('LB Nagar');
    expect(route.legs[1].fromName).toBe('LB Nagar');
    expect(route.legs[1].toName).toBe('Ameerpet');
    expect(route.totalDistanceKm).toBeGreaterThan(40);
  });

  it('suggests shorter A -> C -> B order without mutating input array', () => {
    const stops = [MIYAPUR, LB_NAGAR, AMEERPET];
    const snapshot = stops.map((s) => s.id);
    const suggestion = analyzeShorterOrder(stops, false);

    expect(stops.map((s) => s.id)).toEqual(snapshot);
    expect(suggestion).not.toBeNull();
    expect(suggestion!.originalOrderLabels).toEqual(['A', 'B', 'C']);
    expect(suggestion!.suggestedOrderLabels).toEqual(['A', 'C', 'B']);
    expect(suggestion!.previewCoords).toHaveLength(3);
  });

  it('respects lockEndDestination by keeping final stop fixed', () => {
    // With 3 stops, locking End leaves only 1 intermediate stop -> no permutation possible
    expect(analyzeShorterOrder([MIYAPUR, LB_NAGAR, AMEERPET], true)).toBeNull();

    // With 4 stops (Miyapur -> LB Nagar -> Ameerpet -> RGIA), swapping B & C saves distance while keeping End = D
    const fourStops = [MIYAPUR, LB_NAGAR, AMEERPET, RGIA_AIRPORT];
    const locked = analyzeShorterOrder(fourStops, true);
    expect(locked).not.toBeNull();
    expect(locked!.suggestedOrderLabels[3]).toBe('D');
    expect(locked!.mode).toBe('intermediate_only');
  });

  it('returns null when stops are already in shortest order', () => {
    expect(analyzeShorterOrder([MIYAPUR, AMEERPET, LB_NAGAR])).toBeNull();
  });
});

describe('Hyderabad Metro (HMRL), Smart Card & Operating Hours', () => {
  it('computes Red -> Blue interchange at Ameerpet with 10% Smart Card discount', () => {
    const stops = [MIYAPUR, HITEC];
    const route = buildFallbackRoute(stops);
    const traffic = getTrafficProfile(18 * 60 + 30, 'evening_peak');

    const regular = estimateHyderabadMetro(stops, route, traffic, { metroSmartCard: false });
    const smart = estimateHyderabadMetro(stops, route, traffic, { metroSmartCard: true });

    expect(regular.practical).toBe(true);
    expect(smart.costMin).toBeLessThan(regular.costMin);
  });

  it('marks Metro closed/impractical at 1:00 AM (outside 6:00 AM - 11:00 PM)', () => {
    const stops = [MIYAPUR, AMEERPET];
    const route = buildFallbackRoute(stops);
    const lateNight = getTrafficProfile(60, 'custom'); // 1:00 AM
    const metro = estimateHyderabadMetro(stops, route, lateNight);

    expect(metro.practical).toBe(false);
    expect(metro.impracticalReason).toMatch(/closed/i);
  });

  it('computes single-line Red Line path with official slab fare', () => {
    const path = findMetroShortestPath('miyapur', 'ameerpet');
    expect(path).not.toBeNull();
    expect(path!.stationHops).toBe(10);
    expect(path!.ticketFare).toBe(35);
  });
});

describe('EV Fuel, TGSRTC/Pushpak, MMTS, Passengers & Round Trip', () => {
  it('includes EV Scooter, EV Car, Petrol, Diesel, and CNG under Fuel', () => {
    const stops = [AMEERPET, HITEC];
    const route = buildFallbackRoute(stops);
    const estimates = computeAllModeEstimates(
      stops,
      route,
      getTrafficProfile(13 * 60 + 30, 'midday'),
      DEFAULT_FUEL_SETTINGS,
      DEFAULT_TRIP_OPTIONS
    );

    const fuelIds = estimates.filter((m) => m.category === 'fuel').map((m) => m.id);
    expect(fuelIds).toEqual([
      'fuel-bike-petrol',
      'fuel-bike-ev',
      'fuel-car-petrol',
      'fuel-car-diesel',
      'fuel-car-cng',
      'fuel-car-ev',
    ]);
  });

  it('shows TGSRTC Pushpak AC Airport Bus when route involves RGIA Airport', () => {
    const stops = [AMEERPET, RGIA_AIRPORT];
    const route = buildFallbackRoute(stops);
    const estimates = computeAllModeEstimates(
      stops,
      route,
      getTrafficProfile(18 * 60 + 30, 'evening_peak'),
      DEFAULT_FUEL_SETTINGS,
      DEFAULT_TRIP_OPTIONS
    );

    expect(estimates.some((m) => m.id === 'tgsrtc-pushpak')).toBe(true);
    expect(estimates.some((m) => m.id === 'tgsrtc-bus')).toBe(true);
    expect(estimates.some((m) => m.id === 'mmts-rail')).toBe(true);
  });

  it('splits Uber Go & Car cost across 3 passengers while scaling Bike Taxi & Metro per person', () => {
    const stops = [AMEERPET, HITEC];
    const route = buildFallbackRoute(stops);
    const traffic = getTrafficProfile(18 * 60 + 30, 'evening_peak');

    const solo = computeAllModeEstimates(stops, route, traffic, DEFAULT_FUEL_SETTINGS, {
      passengers: 1,
      roundTrip: false,
      lockEndDestination: false,
    });
    const group3 = computeAllModeEstimates(stops, route, traffic, DEFAULT_FUEL_SETTINGS, {
      passengers: 3,
      roundTrip: false,
      lockEndDestination: false,
    });

    const uberSolo = solo.find((m) => m.id === 'uber-go')!;
    const uberGroup = group3.find((m) => m.id === 'uber-go')!;
    expect(uberGroup.costMin).toBeLessThan(uberSolo.costMin);
    expect(uberGroup.totalCostMin).toBe(uberSolo.totalCostMin);

    const bikeSolo = solo.find((m) => m.id === 'rapido-bike')!;
    const bikeGroup = group3.find((m) => m.id === 'rapido-bike')!;
    // 3 passengers need 3 separate bike taxis -> totalCost triples, per-person stays same
    expect(bikeGroup.totalCostMin).toBe(bikeSolo.totalCostMin * 3);
  });

  it('doubles cost and duration when Round Trip is enabled', () => {
    const stops = [AMEERPET, HITEC];
    const route = buildFallbackRoute(stops);
    const traffic = getTrafficProfile(13 * 60 + 30, 'midday');

    const oneWay = computeAllModeEstimates(stops, route, traffic, DEFAULT_FUEL_SETTINGS, {
      passengers: 1,
      roundTrip: false,
      lockEndDestination: false,
    });
    const round = computeAllModeEstimates(stops, route, traffic, DEFAULT_FUEL_SETTINGS, {
      passengers: 1,
      roundTrip: true,
      lockEndDestination: false,
    });

    const metro1 = oneWay.find((m) => m.id === 'hmrl-metro')!;
    const metro2 = round.find((m) => m.id === 'hmrl-metro')!;
    expect(metro2.costMin).toBe(metro1.costMin * 2);
    expect(metro2.durationMin).toBe(metro1.durationMin * 2);
  });

  it('builds valid Google Maps multi-stop strict-order directions URL', () => {
    const url = buildGoogleMapsDirectionsUrl([AMEERPET, HITEC, SECUNDERABAD]);
    expect(url).toContain('google.com/maps/dir/');
    expect(url).toContain('waypoints=');
  });
});

describe('Geofence, Duplicate Stops & 12-Hour Time Formatting', () => {
  it('enforces Greater Hyderabad geofence', () => {
    expect(isWithinHyderabad(17.3616, 78.4747)).toBe(true);
    expect(isWithinHyderabad(19.076, 72.8777)).toBe(false);
  });

  it('formats times in strict 12-hour clock format', () => {
    expect(formatTime12Hour(0)).toBe('12:00 AM');
    expect(formatTime12Hour(18 * 60 + 30)).toBe('6:30 PM');
  });
});
