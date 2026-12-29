import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isWithinHyderabad } from '../data/hyderabadPlaces';
import {
  computeAllModeEstimates,
  DEFAULT_FUEL_SETTINGS,
  DEFAULT_TRIP_OPTIONS,
} from '../engine/pricing';
import { analyzeShorterOrder } from '../engine/routeOptimizer';
import { getTrafficProfile } from '../engine/traffic';
import { buildFallbackRoute, fetchStrictOrderRoute } from '../services/routingService';
import {
  FuelSettings,
  ModeEstimate,
  OrderSuggestion,
  RecentTrip,
  RouteResult,
  SavedFavorites,
  StopPoint,
  TimePresetId,
  TripOptions,
} from '../types/trip';

const STORAGE_KEY_STOPS = 'hydcommute_stops_v2';
const STORAGE_KEY_SETTINGS = 'hydcommute_settings_v2';
const STORAGE_KEY_TIME = 'hydcommute_time_v1';
const STORAGE_KEY_OPTIONS = 'hydcommute_options_v1';
const STORAGE_KEY_FAVORITES = 'hydcommute_favorites_v1';
const STORAGE_KEY_RECENTS = 'hydcommute_recents_v1';
const STORAGE_KEY_THEME = 'hydcommute_dark_v1';

export const DEFAULT_STOPS: StopPoint[] = [
  {
    id: 'stop-default-a',
    name: 'Banjara Hills (Road No. 12)',
    area: 'Banjara Hills',
    lat: 17.4126,
    lng: 78.4426,
  },
  {
    id: 'stop-default-b',
    name: 'Gachibowli Junction',
    area: 'Gachibowli',
    lat: 17.4401,
    lng: 78.3489,
  },
  {
    id: 'stop-default-c',
    name: 'Kondapur (AMB Cinemas / Sarath City Mall)',
    area: 'Kondapur',
    lat: 17.4573,
    lng: 78.3637,
  },
];

function sanitizeStops(raw: unknown): StopPoint[] | null {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > 10) return null;
  const cleaned: StopPoint[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i] as Partial<StopPoint> | null;
    if (
      !item ||
      typeof item.name !== 'string' ||
      typeof item.lat !== 'number' ||
      typeof item.lng !== 'number' ||
      !Number.isFinite(item.lat) ||
      !Number.isFinite(item.lng) ||
      !isWithinHyderabad(item.lat, item.lng)
    ) {
      return null;
    }
    cleaned.push({
      id: typeof item.id === 'string' && item.id ? item.id : `stop-${i}-${Date.now()}`,
      name: item.name.slice(0, 100),
      area: typeof item.area === 'string' ? item.area.slice(0, 80) : undefined,
      lat: item.lat,
      lng: item.lng,
    });
  }
  return cleaned;
}

function parseStopsFromUrl(): StopPoint[] | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get('stops');
    if (!encoded) return null;
    const parts = encoded.split('|').filter(Boolean);
    if (parts.length < 2 || parts.length > 10) return null;
    const parsed: StopPoint[] = [];
    for (let i = 0; i < parts.length; i++) {
      const [name, latStr, lngStr] = parts[i].split('~');
      const lat = Number(latStr);
      const lng = Number(lngStr);
      if (!name || !Number.isFinite(lat) || !Number.isFinite(lng) || !isWithinHyderabad(lat, lng)) {
        return null;
      }
      parsed.push({
        id: `url-stop-${i}`,
        name: decodeURIComponent(name).slice(0, 100),
        lat,
        lng,
      });
    }
    return parsed;
  } catch {
    return null;
  }
}

function loadInitialStops(): StopPoint[] {
  const fromUrl = parseStopsFromUrl();
  if (fromUrl) return fromUrl;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STOPS);
    if (raw) {
      const parsed = sanitizeStops(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_STOPS;
}

function loadInitialSettings(): FuelSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (raw) return { ...DEFAULT_FUEL_SETTINGS, ...(JSON.parse(raw) as Partial<FuelSettings>) };
  } catch {
    // ignore
  }
  return DEFAULT_FUEL_SETTINGS;
}

function loadInitialOptions(): TripOptions {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_OPTIONS);
    if (raw) return { ...DEFAULT_TRIP_OPTIONS, ...(JSON.parse(raw) as Partial<TripOptions>) };
  } catch {
    // ignore
  }
  return DEFAULT_TRIP_OPTIONS;
}

function loadInitialTime(): { minutes: number; presetId: TimePresetId } {
  try {
    const params = new URLSearchParams(window.location.search);
    const tParam = params.get('t');
    if (tParam !== null) {
      const mins = Number(tParam);
      if (Number.isFinite(mins) && mins >= 0 && mins < 1440) {
        return { minutes: Math.round(mins), presetId: 'custom' };
      }
    }
    const raw = localStorage.getItem(STORAGE_KEY_TIME);
    if (raw) {
      const parsed = JSON.parse(raw) as { minutes?: number; presetId?: TimePresetId };
      if (typeof parsed.minutes === 'number' && parsed.minutes >= 0 && parsed.minutes < 1440) {
        return { minutes: parsed.minutes, presetId: parsed.presetId ?? 'evening_peak' };
      }
    }
  } catch {
    // ignore
  }
  return { minutes: 18 * 60 + 30, presetId: 'evening_peak' };
}

function loadInitialFavorites(): SavedFavorites {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_FAVORITES);
    if (raw) return JSON.parse(raw) as SavedFavorites;
  } catch {
    // ignore
  }
  return { home: null, office: null };
}

function loadInitialRecents(): RecentTrip[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RECENTS);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr.slice(0, 5);
    }
  } catch {
    // ignore
  }
  return [];
}

function loadInitialDarkMode(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY_THEME) === 'dark';
  } catch {
    return false;
  }
}

export function useTripState() {
  const [stops, setStops] = useState<StopPoint[]>(loadInitialStops);
  const [settings, setSettings] = useState<FuelSettings>(loadInitialSettings);
  const [tripOptions, setTripOptions] = useState<TripOptions>(loadInitialOptions);
  const [timeState, setTimeState] = useState<{ minutes: number; presetId: TimePresetId }>(loadInitialTime);
  const [favorites, setFavorites] = useState<SavedFavorites>(loadInitialFavorites);
  const [recentTrips, setRecentTrips] = useState<RecentTrip[]>(loadInitialRecents);
  const [darkMode, setDarkMode] = useState<boolean>(loadInitialDarkMode);
  const [previewShorterOrder, setPreviewShorterOrder] = useState(false);

  const [route, setRoute] = useState<RouteResult>(() => buildFallbackRoute(loadInitialStops()));
  const [isRouting, setIsRouting] = useState(false);
  const [dismissedSuggestionKey, setDismissedSuggestionKey] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Persist stops + URL + record recent trips
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_STOPS, JSON.stringify(stops));
      const encoded = stops
        .map((s) => `${encodeURIComponent(s.name)}~${s.lat.toFixed(5)}~${s.lng.toFixed(5)}`)
        .join('|');
      const url = new URL(window.location.href);
      url.searchParams.set('stops', encoded);
      url.searchParams.set('t', String(timeState.minutes));
      window.history.replaceState(null, '', url.toString());

      // Record in recent trips (deduplicated by label)
      const label = stops.map((s) => s.name.split('(')[0].trim().slice(0, 18)).join(' → ');
      setRecentTrips((prev) => {
        const filtered = prev.filter((r) => r.label !== label);
        const next: RecentTrip[] = [
          { id: `rec-${Date.now()}`, label, stops, savedAt: Date.now() },
          ...filtered,
        ].slice(0, 5);
        localStorage.setItem(STORAGE_KEY_RECENTS, JSON.stringify(next));
        return next;
      });
    } catch {
      // ignore
    }
  }, [stops, timeState.minutes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_OPTIONS, JSON.stringify(tripOptions));
    } catch {
      // ignore
    }
  }, [tripOptions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TIME, JSON.stringify(timeState));
    } catch {
      // ignore
    }
  }, [timeState]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_THEME, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Lifecycle audit: BFCache (pageshow), popstate, and cross-tab storage sync
  useEffect(() => {
    const syncFromStorage = () => {
      const fromUrl = parseStopsFromUrl();
      if (fromUrl) {
        setStops(fromUrl);
        return;
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEY_STOPS);
        if (raw) {
          const parsed = sanitizeStops(JSON.parse(raw));
          if (parsed) setStops(parsed);
        }
      } catch {
        // ignore
      }
    };

    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) syncFromStorage();
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY_STOPS) syncFromStorage();
      if (e.key === STORAGE_KEY_SETTINGS && e.newValue) {
        try {
          setSettings({ ...DEFAULT_FUEL_SETTINGS, ...JSON.parse(e.newValue) });
        } catch {
          // ignore
        }
      }
      if (e.key === STORAGE_KEY_THEME && e.newValue) {
        setDarkMode(e.newValue === 'dark');
      }
    };

    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('popstate', syncFromStorage);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('popstate', syncFromStorage);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Strict-order OSRM routing with AbortController + monotonic requestId race guard
  useEffect(() => {
    if (stops.length < 2) return;
    setPreviewShorterOrder(false);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++requestIdRef.current;

    setIsRouting(true);
    fetchStrictOrderRoute(stops, controller.signal)
      .then((res) => {
        if (reqId === requestIdRef.current) {
          setRoute(res);
          setIsRouting(false);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (reqId === requestIdRef.current) {
          setRoute(buildFallbackRoute(stops));
          setIsRouting(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [stops]);

  const traffic = useMemo(
    () => getTrafficProfile(timeState.minutes, timeState.presetId),
    [timeState.minutes, timeState.presetId]
  );

  const estimates: ModeEstimate[] = useMemo(
    () => computeAllModeEstimates(stops, route, traffic, settings, tripOptions),
    [stops, route, traffic, settings, tripOptions]
  );

  const suggestionKey = useMemo(
    () =>
      `${tripOptions.lockEndDestination ? 'L' : 'F'}:` +
      stops.map((s) => `${s.lat.toFixed(4)},${s.lng.toFixed(4)}`).join('|'),
    [stops, tripOptions.lockEndDestination]
  );

  const orderSuggestion: OrderSuggestion | null = useMemo(() => {
    if (dismissedSuggestionKey === suggestionKey) return null;
    return analyzeShorterOrder(stops, tripOptions.lockEndDestination);
  }, [stops, dismissedSuggestionKey, suggestionKey, tripOptions.lockEndDestination]);

  const applySuggestedOrder = useCallback(() => {
    if (!orderSuggestion) return;
    setStops((prev) => orderSuggestion.suggestedIndices.map((idx) => prev[idx]));
    setPreviewShorterOrder(false);
    showToast(
      `Switched queue to ${orderSuggestion.suggestedOrderLabels.join(' → ')} (saved ~${orderSuggestion.savedKm} km).`
    );
  }, [orderSuggestion, showToast]);

  const dismissOrderSuggestion = useCallback(() => {
    setPreviewShorterOrder(false);
    setDismissedSuggestionKey(suggestionKey);
  }, [suggestionKey]);

  const updateStop = useCallback(
    (index: number, next: Omit<StopPoint, 'id'>) => {
      if (!isWithinHyderabad(next.lat, next.lng)) {
        showToast('Phase 1 supports Greater Hyderabad only. Please select a location inside Hyderabad.');
        return;
      }
      setStops((prev) => prev.map((s, i) => (i === index ? { ...next, id: s.id } : s)));
    },
    [showToast]
  );

  const addStop = useCallback(
    (place?: Omit<StopPoint, 'id'>) => {
      setStops((prev) => {
        if (prev.length >= 8) {
          showToast('Maximum 8 stops supported per trip.');
          return prev;
        }
        const defaultPlace: Omit<StopPoint, 'id'> = place ?? {
          name: 'Jubilee Hills (Road No. 36)',
          area: 'Jubilee Hills',
          lat: 17.4319,
          lng: 78.4071,
        };
        const newStop: StopPoint = {
          ...defaultPlace,
          id: `stop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        };
        const copy = [...prev];
        copy.splice(copy.length - 1, 0, newStop);
        return copy;
      });
    },
    [showToast]
  );

  const removeStop = useCallback((index: number) => {
    setStops((prev) => {
      if (prev.length <= 2) return prev;
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const moveStop = useCallback((index: number, direction: -1 | 1) => {
    setStops((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  }, []);

  const reorderStop = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setStops((prev) => {
      if (fromIndex < 0 || fromIndex >= prev.length || toIndex < 0 || toIndex >= prev.length) {
        return prev;
      }
      const copy = [...prev];
      const [item] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, item);
      return copy;
    });
  }, []);

  const reverseStops = useCallback(() => {
    setStops((prev) => [...prev].reverse());
  }, []);

  const saveFavorite = useCallback(
    (slot: 'home' | 'office', stop: StopPoint) => {
      setFavorites((prev) => ({
        ...prev,
        [slot]: { name: stop.name, area: stop.area, lat: stop.lat, lng: stop.lng },
      }));
      showToast(`Saved "${stop.name}" as ${slot === 'home' ? 'Home' : 'Office'}!`);
    },
    [showToast]
  );

  const resetDefaults = useCallback(() => {
    setStops(DEFAULT_STOPS);
    setSettings(DEFAULT_FUEL_SETTINGS);
    setTripOptions(DEFAULT_TRIP_OPTIONS);
    setTimeState({ minutes: 18 * 60 + 30, presetId: 'evening_peak' });
    setDismissedSuggestionKey(null);
    setPreviewShorterOrder(false);
    showToast('Reset to default Hyderabad route & rates.');
  }, [showToast]);

  const copyShareLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Trip link copied to clipboard!');
    } catch {
      showToast('Copy the URL from your browser address bar to share.');
    }
  }, [showToast]);

  return {
    stops,
    setStops,
    settings,
    setSettings,
    tripOptions,
    setTripOptions,
    timeState,
    setTimeState,
    favorites,
    saveFavorite,
    recentTrips,
    darkMode,
    setDarkMode,
    previewShorterOrder,
    setPreviewShorterOrder,
    traffic,
    route,
    isRouting,
    estimates,
    orderSuggestion,
    applySuggestedOrder,
    dismissOrderSuggestion,
    updateStop,
    addStop,
    removeStop,
    moveStop,
    reorderStop,
    reverseStops,
    resetDefaults,
    copyShareLink,
    toastMessage,
    showToast,
  };
}
