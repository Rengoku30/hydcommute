import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Briefcase,
  Crosshair,
  GripVertical,
  History,
  Home,
  Lock,
  MapPin,
  Plus,
  Search,
  TrainFront,
  Unlock,
  X,
} from 'lucide-react';
import { searchLocalPlaces } from '../data/hyderabadPlaces';
import { getStopLetter } from '../engine/routeOptimizer';
import { searchHyderabadPlaces } from '../services/routingService';
import { PlaceSuggestion, RecentTrip, SavedFavorites, StopPoint } from '../types/trip';

interface StopQueueBuilderProps {
  stops: StopPoint[];
  darkMode: boolean;
  lockEndDestination: boolean;
  onToggleLockEnd: () => void;
  pickingStopIndex: number | null;
  onStartPickingOnMap: (index: number | null) => void;
  onUpdateStop: (index: number, next: Omit<StopPoint, 'id'>) => void;
  onAddStop: () => void;
  onRemoveStop: (index: number) => void;
  onMoveStop: (index: number, direction: -1 | 1) => void;
  onReorderStop: (fromIndex: number, toIndex: number) => void;
  onReverseStops: () => void;
  onApplyPresetTrip: (stops: StopPoint[]) => void;
  favorites: SavedFavorites;
  onSaveFavorite: (slot: 'home' | 'office', stop: StopPoint) => void;
  recentTrips: RecentTrip[];
}

const SAMPLE_TRIPS: { label: string; stops: StopPoint[] }[] = [
  {
    label: 'Banjara Hills → Gachibowli → Kondapur',
    stops: [
      { id: 'p1-a', name: 'Banjara Hills (Road No. 12)', area: 'Banjara Hills', lat: 17.4126, lng: 78.4426 },
      { id: 'p1-b', name: 'Gachibowli Junction', area: 'Gachibowli', lat: 17.4401, lng: 78.3489 },
      { id: 'p1-c', name: 'Kondapur (AMB Cinemas / Sarath City Mall)', area: 'Kondapur', lat: 17.4573, lng: 78.3637 },
    ],
  },
  {
    label: 'Kukatpally → HITEC City → RGIA Airport',
    stops: [
      { id: 'p2-a', name: 'Nexus Hyderabad Mall (KPHB)', area: 'Kukatpally', lat: 17.4841, lng: 78.3894 },
      { id: 'p2-b', name: 'HITEC City (Cyber Towers)', area: 'Madhapur', lat: 17.4504, lng: 78.3808 },
      { id: 'p2-c', name: 'Rajiv Gandhi International Airport (RGIA)', area: 'Shamshabad', lat: 17.2403, lng: 78.4294 },
    ],
  },
  {
    label: 'Charminar → Mehdipatnam → Jubilee Hills',
    stops: [
      { id: 'p3-a', name: 'Charminar', area: 'Old City', lat: 17.3616, lng: 78.4747 },
      { id: 'p3-b', name: 'Mehdipatnam (Rethibowli)', area: 'Mehdipatnam', lat: 17.395, lng: 78.4312 },
      { id: 'p3-c', name: 'Jubilee Hills (Road No. 36)', area: 'Jubilee Hills', lat: 17.4319, lng: 78.4071 },
    ],
  },
];

export const StopQueueBuilder: React.FC<StopQueueBuilderProps> = ({
  stops,
  darkMode,
  lockEndDestination,
  onToggleLockEnd,
  pickingStopIndex,
  onStartPickingOnMap,
  onUpdateStop,
  onAddStop,
  onRemoveStop,
  onMoveStop,
  onReorderStop,
  onReverseStops,
  onApplyPresetTrip,
  favorites,
  onSaveFavorite,
  recentTrips,
}) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveIndex(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;
    setSuggestions(searchLocalPlaces(query, 7));

    if (query.trim().length < 3) {
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    const timer = setTimeout(() => {
      searchHyderabadPlaces(query, controller.signal)
        .then((res) => {
          setSuggestions(res.results);
          setIsSearching(false);
        })
        .catch(() => {
          setIsSearching(false);
        });
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, activeIndex]);

  const queueSignature = stops.map((_, i) => getStopLetter(i)).join(' → ');

  return (
    <section
      ref={containerRef}
      aria-label="Trip Route Queue"
      className={`relative rounded-2xl border-2 p-4 ${
        darkMode
          ? 'border-[#FF4D00]/70 bg-[#1A1A1A] text-[#FFF4DE] shadow-[4px_4px_0px_#FF4D00]'
          : 'border-[#111111] bg-white text-[#111111] shadow-[4px_4px_0px_#111111]'
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-extrabold tracking-wider uppercase">Trip Route Queue</h2>
          <span className="rounded-full bg-[#D7FF00] px-2.5 py-0.5 text-[11px] font-extrabold text-[#111111] ring-1 ring-[#111111]">
            Strict: {queueSignature}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLockEnd}
            title="Lock final destination so shorter-order tips only reorder intermediate stops"
            className={`inline-flex min-h-8 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-extrabold transition ${
              lockEndDestination
                ? 'border-[#111111] bg-[#FF4D00] text-[#111111]'
                : darkMode
                  ? 'border-[#5A5A5A] bg-[#252525] text-[#FFF4DE]/80 hover:border-[#D7FF00]'
                  : 'border-[#111111]/25 bg-[#FFF4DE] text-[#111111] hover:border-[#111111]'
            }`}
          >
            {lockEndDestination ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
            {lockEndDestination ? 'End Locked' : 'Lock End'}
          </button>

          <button
            type="button"
            onClick={onReverseStops}
            title="Reverse route order"
            className={`inline-flex min-h-8 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-extrabold transition ${
              darkMode
                ? 'border-[#5A5A5A] bg-[#252525] text-[#FFF4DE] hover:border-[#D7FF00]'
                : 'border-[#111111]/25 bg-[#FFF4DE] text-[#111111] hover:border-[#111111]'
            }`}
          >
            <ArrowUpDown className="h-3 w-3" />
            Reverse
          </button>
        </div>
      </div>

      {/* Saved Home & Office Favorites */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (favorites.home) {
              onUpdateStop(0, favorites.home);
            } else {
              onSaveFavorite('home', stops[0]);
            }
          }}
          className={`inline-flex min-h-8 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
            darkMode
              ? 'border-[#5A5A5A] bg-[#252525] text-[#FFF4DE] hover:border-[#D7FF00]'
              : 'border-[#111111]/15 bg-[#FFF4DE]/80 text-[#111111] hover:border-[#FF4D00]'
          }`}
        >
          <Home className="h-3 w-3 text-[#FF4D00]" />
          {favorites.home ? `Home: ${favorites.home.name.split('(')[0].slice(0, 14)}` : 'Save Start as Home'}
        </button>

        <button
          type="button"
          onClick={() => {
            if (favorites.office) {
              onUpdateStop(stops.length - 1, favorites.office);
            } else {
              onSaveFavorite('office', stops[stops.length - 1]);
            }
          }}
          className={`inline-flex min-h-8 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
            darkMode
              ? 'border-[#5A5A5A] bg-[#252525] text-[#FFF4DE] hover:border-[#D7FF00]'
              : 'border-[#111111]/15 bg-[#FFF4DE]/80 text-[#111111] hover:border-[#FF4D00]'
          }`}
        >
          <Briefcase className="h-3 w-3 text-[#FF4D00]" />
          {favorites.office
            ? `Office: ${favorites.office.name.split('(')[0].slice(0, 14)}`
            : 'Save End as Office'}
        </button>
      </div>

      <div className="space-y-2.5">
        {stops.map((stop, idx) => {
          const letter = getStopLetter(idx);
          const isStart = idx === 0;
          const isEnd = idx === stops.length - 1;
          const isOpen = activeIndex === idx;
          const isPicking = pickingStopIndex === idx;
          const isDragOver = dragOverIndex === idx && dragIndex !== idx;

          const badgeStyle = isStart
            ? 'bg-[#FF4D00] text-[#111111]'
            : isEnd
              ? 'bg-[#111111] text-[#D7FF00] ring-1 ring-[#D7FF00]/60'
              : 'bg-[#5A5A5A] text-[#FFF4DE]';

          const roleLabel = isStart ? 'Start' : isEnd ? 'Destination' : `Stop ${idx}`;

          return (
            <div
              key={stop.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverIndex(idx);
              }}
              onDragLeave={() => setDragOverIndex(null)}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIndex !== null && dragIndex !== idx) {
                  onReorderStop(dragIndex, idx);
                }
                setDragIndex(null);
                setDragOverIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setDragOverIndex(null);
              }}
              className="relative"
            >
              <div
                className={`flex items-center gap-1.5 rounded-xl border p-2 transition ${
                  isDragOver
                    ? 'border-2 border-[#D7FF00] bg-[#D7FF00]/15'
                    : isOpen
                      ? 'border-[#FF4D00] ring-2 ring-[#FF4D00]/25 ' +
                        (darkMode ? 'bg-[#222222]' : 'bg-white')
                      : isPicking
                        ? 'border-[#D7FF00] bg-[#D7FF00]/20 ring-2 ring-[#D7FF00]/30'
                        : darkMode
                          ? 'border-[#5A5A5A]/50 bg-[#232323] hover:border-[#FF4D00]/60'
                          : 'border-[#111111]/15 bg-[#FFF4DE]/55 hover:border-[#111111]/40'
                }`}
              >
                <span
                  title="Drag to reorder"
                  className="hidden cursor-grab text-[#5A5A5A] active:cursor-grabbing sm:flex"
                >
                  <GripVertical className="h-4 w-4" />
                </span>

                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold shadow-xs ${badgeStyle}`}
                  aria-hidden="true"
                >
                  {letter}
                </span>

                <div className="min-w-0 flex-1">
                  <label
                    htmlFor={`stop-input-${stop.id}`}
                    className={`block text-[11px] font-bold ${
                      darkMode ? 'text-[#FFF4DE]/65' : 'text-[#5A5A5A]'
                    }`}
                  >
                    {roleLabel}
                    {isEnd && lockEndDestination ? ' · Locked' : ''}
                  </label>
                  <input
                    id={`stop-input-${stop.id}`}
                    type="text"
                    value={isOpen ? query : stop.name}
                    onFocus={() => {
                      setActiveIndex(idx);
                      setQuery(stop.name);
                    }}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search Hyderabad area, IT park, Metro..."
                    autoComplete="off"
                    className={`w-full min-w-0 bg-transparent text-sm font-bold focus:outline-none ${
                      darkMode
                        ? 'text-[#FFF4DE] placeholder:text-[#FFF4DE]/40'
                        : 'text-[#111111] placeholder:text-[#5A5A5A]/70'
                    }`}
                  />
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveIndex(null);
                      onStartPickingOnMap(isPicking ? null : idx);
                    }}
                    title="Pick this stop on Hyderabad map"
                    aria-label={`Pick ${roleLabel} on map`}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                      isPicking
                        ? 'border-[#111111] bg-[#FF4D00] text-[#111111]'
                        : darkMode
                          ? 'border-[#5A5A5A] bg-[#1A1A1A] text-[#FFF4DE]/80 hover:border-[#D7FF00]'
                          : 'border-[#111111]/20 bg-white text-[#5A5A5A] hover:border-[#111111] hover:text-[#111111]'
                    }`}
                  >
                    <Crosshair className="h-4 w-4" />
                  </button>

                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveStop(idx, -1)}
                      aria-label={`Move ${roleLabel} up`}
                      className={`flex h-5 w-7 items-center justify-center rounded border transition disabled:opacity-30 ${
                        darkMode
                          ? 'border-[#5A5A5A] bg-[#1A1A1A] text-[#FFF4DE] hover:bg-[#303030]'
                          : 'border-[#111111]/20 bg-white text-[#111111] hover:bg-[#FFF4DE]'
                      }`}
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === stops.length - 1}
                      onClick={() => onMoveStop(idx, 1)}
                      aria-label={`Move ${roleLabel} down`}
                      className={`flex h-5 w-7 items-center justify-center rounded border transition disabled:opacity-30 ${
                        darkMode
                          ? 'border-[#5A5A5A] bg-[#1A1A1A] text-[#FFF4DE] hover:bg-[#303030]'
                          : 'border-[#111111]/20 bg-white text-[#111111] hover:bg-[#FFF4DE]'
                      }`}
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>

                  {stops.length > 2 && (
                    <button
                      type="button"
                      onClick={() => onRemoveStop(idx)}
                      aria-label={`Remove ${roleLabel}`}
                      className="flex h-9 w-8 items-center justify-center rounded-lg text-[#5A5A5A] transition hover:bg-[#FF4D00]/15 hover:text-[#FF4D00]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {isOpen && (
                <div
                  role="listbox"
                  aria-label="Hyderabad location suggestions"
                  className={`absolute left-0 right-0 top-full z-[700] mt-1.5 max-h-64 overflow-y-auto rounded-xl border-2 p-1.5 shadow-xl ${
                    darkMode
                      ? 'border-[#FF4D00] bg-[#1A1A1A] text-[#FFF4DE]'
                      : 'border-[#111111] bg-white text-[#111111]'
                  }`}
                >
                  <div className="flex items-center justify-between px-2.5 py-1 text-[11px] font-bold text-[#5A5A5A]">
                    <span className="flex items-center gap-1">
                      <Search className="h-3 w-3 text-[#FF4D00]" />
                      {isSearching ? 'Searching Hyderabad...' : 'Hyderabad Locations & Metro Stations'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveIndex(null)}
                      className="hover:text-[#FF4D00]"
                    >
                      Close
                    </button>
                  </div>

                  {suggestions.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-[#5A5A5A]">
                      No Hyderabad match found. Try a locality, IT park, or tap the crosshair to pick on the map.
                    </div>
                  ) : (
                    suggestions.map((place) => (
                      <button
                        key={place.id}
                        type="button"
                        role="option"
                        onClick={() => {
                          onUpdateStop(idx, {
                            name: place.name,
                            area: place.area,
                            lat: place.lat,
                            lng: place.lng,
                          });
                          setActiveIndex(null);
                        }}
                        className={`flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition ${
                          darkMode ? 'hover:bg-[#2A2A2A]' : 'hover:bg-[#FFF4DE]'
                        }`}
                      >
                        {place.category === 'metro' ? (
                          <TrainFront className="h-4 w-4 shrink-0 text-[#FF4D00]" />
                        ) : (
                          <MapPin className="h-4 w-4 shrink-0 text-[#5A5A5A]" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-bold">{place.name}</div>
                          <div
                            className={`truncate text-xs ${
                              darkMode ? 'text-[#FFF4DE]/60' : 'text-[#5A5A5A]'
                            }`}
                          >
                            {place.area}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {pickingStopIndex !== null && (
        <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[#111111] bg-[#D7FF00] px-3 py-2 text-xs font-extrabold text-[#111111]">
          <span>
            Tap anywhere inside Hyderabad on the map to set Stop {getStopLetter(pickingStopIndex)}.
          </span>
          <button
            type="button"
            onClick={() => onStartPickingOnMap(null)}
            className="ml-2 underline"
          >
            Cancel
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onAddStop}
        disabled={stops.length >= 8}
        className={`mt-3 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-3 py-2 text-sm font-extrabold transition disabled:opacity-40 ${
          darkMode
            ? 'border-[#5A5A5A] bg-[#222222] text-[#FFF4DE] hover:border-[#FF4D00] hover:bg-[#FF4D00]/15'
            : 'border-[#111111]/40 bg-[#FFF4DE]/60 text-[#111111] hover:border-[#FF4D00] hover:bg-[#FF4D00]/10'
        }`}
      >
        <Plus className="h-4 w-4 text-[#FF4D00]" />
        Add Intermediate Stop ({stops.length}/8)
      </button>

      {/* Quick Hyderabad Presets */}
      <div className="mt-3 border-t border-[#5A5A5A]/20 pt-3">
        <div className="mb-1.5 text-[11px] font-extrabold tracking-wide text-[#5A5A5A] uppercase">
          Quick Hyderabad Presets
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_TRIPS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onApplyPresetTrip(preset.stops)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                darkMode
                  ? 'border-[#5A5A5A] bg-[#252525] text-[#FFF4DE] hover:border-[#FF4D00] hover:bg-[#FF4D00] hover:text-[#111111]'
                  : 'border-[#111111]/15 bg-[#FFF4DE] text-[#111111] hover:border-[#FF4D00] hover:bg-[#FF4D00] hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Recent Trips */}
      {recentTrips.length > 1 && (
        <div className="mt-3 border-t border-[#5A5A5A]/20 pt-3">
          <div className="mb-1.5 flex items-center gap-1 text-[11px] font-extrabold tracking-wide text-[#5A5A5A] uppercase">
            <History className="h-3 w-3" /> Recent Routes
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recentTrips.slice(1, 4).map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => onApplyPresetTrip(rec.stops)}
                className={`max-w-full truncate rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                  darkMode
                    ? 'border-[#5A5A5A]/60 bg-[#202020] text-[#FFF4DE]/80 hover:border-[#D7FF00]'
                    : 'border-[#111111]/15 bg-white text-[#5A5A5A] hover:border-[#111111] hover:text-[#111111]'
                }`}
              >
                {rec.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
