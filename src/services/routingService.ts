import { HYDERABAD_BOUNDS, isWithinHyderabad, searchLocalPlaces } from '../data/hyderabadPlaces';
import { PlaceSuggestion, RouteLeg, RouteResult, StopPoint } from '../types/trip';
import { haversineKm, legPassesTrafficHotspot } from '../engine/geo';

const ROAD_CIRCUITY_FALLBACK = 1.32;
const ZERO_DISTANCE_THRESHOLD_KM = 0.1;

/**
 * Hybrid Hyderabad-bounded place search:
 * 1) Instant local search over 80+ curated landmarks + all 57 Metro stations.
 * 2) Optional Photon (OpenStreetMap) geocoding bounded strictly to Greater Hyderabad.
 */
export async function searchHyderabadPlaces(
  query: string,
  signal?: AbortSignal
): Promise<{ results: PlaceSuggestion[]; outOfBoundsDetected: boolean }> {
  const local = searchLocalPlaces(query, 6);
  const q = query.trim();
  if (q.length < 3) {
    return { results: local, outOfBoundsDetected: false };
  }

  try {
    const bbox = `${HYDERABAD_BOUNDS.minLng},${HYDERABAD_BOUNDS.minLat},${HYDERABAD_BOUNDS.maxLng},${HYDERABAD_BOUNDS.maxLat}`;
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q + ' Hyderabad')}&limit=6&bbox=${bbox}&lat=${HYDERABAD_BOUNDS.center.lat}&lon=${HYDERABAD_BOUNDS.center.lng}`;
    const res = await fetch(url, { signal });
    if (!res.ok) return { results: local, outOfBoundsDetected: false };

    const data = (await res.json()) as {
      features?: {
        geometry?: { coordinates?: [number, number] };
        properties?: {
          osm_id?: number;
          name?: string;
          street?: string;
          district?: string;
          city?: string;
          locality?: string;
        };
      }[];
    };

    const remote: PlaceSuggestion[] = [];
    for (const f of data.features ?? []) {
      const coords = f.geometry?.coordinates;
      const props = f.properties;
      if (!coords || !props?.name) continue;
      const [lng, lat] = coords;
      if (!isWithinHyderabad(lat, lng)) continue;

      const area = props.district || props.locality || props.street || 'Hyderabad';
      const duplicate =
        local.some(
          (l) =>
            l.name.toLowerCase() === props.name!.toLowerCase() ||
            haversineKm(l, { lat, lng }) < 0.25
        ) || remote.some((r) => haversineKm(r, { lat, lng }) < 0.2);

      if (!duplicate) {
        remote.push({
          id: `photon-${props.osm_id ?? `${lat.toFixed(4)}-${lng.toFixed(4)}`}`,
          name: props.name,
          area,
          category: 'search',
          lat,
          lng,
        });
      }
    }

    return {
      results: [...local, ...remote].slice(0, 9),
      outOfBoundsDetected: false,
    };
  } catch {
    return { results: local, outOfBoundsDetected: false };
  }
}

/**
 * Fallback route builder when OSRM is rate-limited, timed out, or offline.
 * Strictly follows stop queue order A -> B -> C -> ...
 */
export function buildFallbackRoute(stops: StopPoint[], reason?: string): RouteResult {
  const legs: RouteLeg[] = [];
  const warnings: string[] = [
    reason ?? 'Estimated road distance (routing server busy — using Hyderabad road circuity model).',
  ];

  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    const airKm = haversineKm(a, b);
    const isZero = airKm < ZERO_DISTANCE_THRESHOLD_KM;
    const distanceKm = isZero ? 0 : Math.round(airKm * ROAD_CIRCUITY_FALLBACK * 100) / 100;
    const freeFlowDurationMin = isZero ? 0 : Math.round(((distanceKm / 28) * 60) * 10) / 10;

    if (isZero) {
      warnings.push(`Leg ${i + 1} (${a.name} → ${b.name}) has identical or near-identical stops.`);
    }

    legs.push({
      fromIndex: i,
      toIndex: i + 1,
      fromName: a.name,
      toName: b.name,
      distanceKm,
      freeFlowDurationMin,
      geometry: [
        [a.lat, a.lng],
        [b.lat, b.lng],
      ],
      isZeroDistance: isZero,
      passesHotspot: legPassesTrafficHotspot(a, b),
    });
  }

  return {
    legs,
    totalDistanceKm: Math.round(legs.reduce((s, l) => s + l.distanceKm, 0) * 100) / 100,
    totalFreeFlowMin: Math.round(legs.reduce((s, l) => s + l.freeFlowDurationMin, 0) * 10) / 10,
    source: 'fallback',
    warnings,
  };
}

/**
 * Strict-order road routing via OSRM `/route/v1/driving/` (NEVER `/trip/`).
 * Guarantees stops are routed in exact queue order A -> B -> C -> ...
 */
export async function fetchStrictOrderRoute(
  stops: StopPoint[],
  signal?: AbortSignal
): Promise<RouteResult> {
  if (stops.length < 2) {
    return { legs: [], totalDistanceKm: 0, totalFreeFlowMin: 0, source: 'fallback', warnings: [] };
  }

  // Check if all legs are zero distance before calling OSRM
  const allZero = stops.every((s, idx) =>
    idx === 0 ? true : haversineKm(stops[idx - 1], s) < ZERO_DISTANCE_THRESHOLD_KM
  );
  if (allZero) {
    return buildFallbackRoute(stops, 'All selected stops are at the same location.');
  }

  const coordStr = stops.map((s) => `${s.lng.toFixed(6)},${s.lat.toFixed(6)}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson&steps=true`;

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 7000);

  const combinedSignal = signal
    ? AbortSignal.any([signal, timeoutController.signal])
    : timeoutController.signal;

  try {
    const res = await fetch(url, { signal: combinedSignal });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return buildFallbackRoute(stops);
    }

    const data = (await res.json()) as {
      code?: string;
      routes?: {
        distance: number;
        duration: number;
        geometry: { coordinates: [number, number][] };
        legs: {
          distance: number;
          duration: number;
          steps?: { geometry?: { coordinates?: [number, number][] } }[];
        }[];
      }[];
    };

    const primary = data.routes?.[0];
    if (data.code !== 'Ok' || !primary || primary.legs.length !== stops.length - 1) {
      return buildFallbackRoute(stops);
    }

    const warnings: string[] = [];
    const legs: RouteLeg[] = primary.legs.map((osrmLeg, i) => {
      const a = stops[i];
      const b = stops[i + 1];
      const airKm = haversineKm(a, b);
      const isZero = airKm < ZERO_DISTANCE_THRESHOLD_KM;
      const distanceKm = isZero ? 0 : Math.round((osrmLeg.distance / 1000) * 100) / 100;
      const freeFlowDurationMin = isZero ? 0 : Math.round((osrmLeg.duration / 60) * 10) / 10;

      if (isZero) {
        warnings.push(`Leg ${i + 1} (${a.name} → ${b.name}) has identical or near-identical stops.`);
      }

      // Extract per-leg coordinates from steps for crisp multi-color leg rendering
      const stepCoords: [number, number][] = [];
      for (const step of osrmLeg.steps ?? []) {
        for (const pt of step.geometry?.coordinates ?? []) {
          stepCoords.push([pt[1], pt[0]]);
        }
      }
      const geometry: [number, number][] =
        stepCoords.length >= 2
          ? stepCoords
          : [
              [a.lat, a.lng],
              [b.lat, b.lng],
            ];

      return {
        fromIndex: i,
        toIndex: i + 1,
        fromName: a.name,
        toName: b.name,
        distanceKm,
        freeFlowDurationMin,
        geometry,
        isZeroDistance: isZero,
        passesHotspot: legPassesTrafficHotspot(a, b),
      };
    });

    return {
      legs,
      totalDistanceKm: Math.round(legs.reduce((s, l) => s + l.distanceKm, 0) * 100) / 100,
      totalFreeFlowMin: Math.round(legs.reduce((s, l) => s + l.freeFlowDurationMin, 0) * 10) / 10,
      source: 'osrm',
      warnings,
    };
  } catch (err) {
    clearTimeout(timeoutId);
    if (signal?.aborted) {
      throw err; // Let caller ignore intentionally aborted stale requests
    }
    return buildFallbackRoute(stops);
  }
}
