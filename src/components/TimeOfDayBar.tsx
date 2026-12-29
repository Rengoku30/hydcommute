import React from 'react';
import { Clock, CreditCard, Flame, Repeat, Users } from 'lucide-react';
import { formatTime12Hour } from '../engine/geo';
import { TIME_PRESETS } from '../engine/traffic';
import { TimePresetId, TrafficProfile, TripOptions } from '../types/trip';

interface TimeOfDayBarProps {
  minutes: number;
  presetId: TimePresetId;
  traffic: TrafficProfile;
  surgeOverride: number | null;
  tripOptions: TripOptions;
  metroSmartCard: boolean;
  darkMode: boolean;
  onChangeTime: (minutes: number, presetId: TimePresetId) => void;
  onChangeSurgeOverride: (val: number | null) => void;
  onChangeTripOptions: (next: TripOptions) => void;
  onToggleSmartCard: () => void;
}

const LEVEL_STYLES: Record<TrafficProfile['level'], string> = {
  Low: 'bg-[#D7FF00] text-[#111111] ring-[#111111]',
  Moderate: 'bg-[#FFF4DE] text-[#111111] ring-[#5A5A5A]',
  Heavy: 'bg-[#FF4D00]/20 text-[#FF4D00] ring-[#FF4D00]',
  Severe: 'bg-[#FF4D00] text-[#111111] ring-[#111111]',
};

export const TimeOfDayBar: React.FC<TimeOfDayBarProps> = ({
  minutes,
  presetId,
  traffic,
  surgeOverride,
  tripOptions,
  metroSmartCard,
  darkMode,
  onChangeTime,
  onChangeSurgeOverride,
  onChangeTripOptions,
  onToggleSmartCard,
}) => {
  return (
    <section
      aria-label="Departure time, passengers, and Hyderabad traffic"
      className={`rounded-2xl border-2 p-4 ${
        darkMode
          ? 'border-[#FF4D00]/70 bg-[#1A1A1A] text-[#FFF4DE] shadow-[4px_4px_0px_#FF4D00]'
          : 'border-[#111111] bg-white text-[#111111] shadow-[4px_4px_0px_#111111]'
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-[#FF4D00]" />
          <h2 className="text-xs font-extrabold tracking-wider uppercase">
            Departure &amp; Trip Mode
          </h2>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ring-1 ${LEVEL_STYLES[traffic.level]}`}
        >
          <Flame className="h-3 w-3" />
          {traffic.level} · {formatTime12Hour(minutes)}
        </span>
      </div>

      {/* Passengers (1-4) + Round Trip + Metro Smart Card */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div
          className={`inline-flex items-center gap-1 rounded-xl border p-1 ${
            darkMode ? 'border-[#5A5A5A] bg-[#232323]' : 'border-[#111111]/20 bg-[#FFF4DE]/70'
          }`}
          role="group"
          aria-label="Number of passengers"
        >
          <Users className="ml-1.5 h-3.5 w-3.5 text-[#FF4D00]" />
          {([1, 2, 3, 4] as const).map((n) => {
            const active = tripOptions.passengers === n;
            return (
              <button
                key={n}
                type="button"
                onClick={() => onChangeTripOptions({ ...tripOptions, passengers: n })}
                className={`h-8 w-8 rounded-lg text-xs font-extrabold transition ${
                  active
                    ? 'bg-[#111111] text-[#D7FF00]'
                    : darkMode
                      ? 'text-[#FFF4DE]/80 hover:bg-[#333333]'
                      : 'text-[#111111] hover:bg-white'
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() =>
            onChangeTripOptions({ ...tripOptions, roundTrip: !tripOptions.roundTrip })
          }
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
            tripOptions.roundTrip
              ? 'border-[#111111] bg-[#FF4D00] text-[#111111]'
              : darkMode
                ? 'border-[#5A5A5A] bg-[#232323] text-[#FFF4DE] hover:border-[#D7FF00]'
                : 'border-[#111111]/20 bg-[#FFF4DE]/70 text-[#111111] hover:border-[#111111]'
          }`}
        >
          <Repeat className="h-3.5 w-3.5" />
          Round Trip
        </button>

        <button
          type="button"
          onClick={onToggleSmartCard}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
            metroSmartCard
              ? 'border-[#111111] bg-[#D7FF00] text-[#111111]'
              : darkMode
                ? 'border-[#5A5A5A] bg-[#232323] text-[#FFF4DE] hover:border-[#D7FF00]'
                : 'border-[#111111]/20 bg-[#FFF4DE]/70 text-[#111111] hover:border-[#111111]'
          }`}
        >
          <CreditCard className="h-3.5 w-3.5" />
          Metro Card -10%
        </button>
      </div>

      {/* 4 Hyderabad Traffic Presets */}
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {TIME_PRESETS.map((p) => {
          const active = presetId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onChangeTime(p.minutesFromMidnight, p.id)}
              className={`min-h-11 rounded-xl border px-2 py-2 text-center transition ${
                active
                  ? 'border-[#FF4D00] bg-[#111111] text-[#FFF4DE] shadow-xs'
                  : darkMode
                    ? 'border-[#5A5A5A]/50 bg-[#232323] text-[#FFF4DE] hover:border-[#D7FF00]'
                    : 'border-[#111111]/15 bg-[#FFF4DE]/65 text-[#111111] hover:border-[#111111] hover:bg-[#FFF4DE]'
              }`}
            >
              <div
                className={`text-[11px] font-bold ${
                  active ? 'text-[#FFF4DE]/80' : darkMode ? 'text-[#FFF4DE]/60' : 'text-[#5A5A5A]'
                }`}
              >
                {p.shortLabel}
              </div>
              <div
                className={`text-xs font-extrabold ${
                  active ? 'text-[#D7FF00]' : darkMode ? 'text-[#FFF4DE]' : 'text-[#111111]'
                }`}
              >
                {p.time12h}
              </div>
            </button>
          );
        })}
      </div>

      {/* Custom 12-hour departure slider + optional surge */}
      <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#5A5A5A]/20 pt-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <label
              htmlFor="departure-slider"
              className={`font-bold ${darkMode ? 'text-[#FFF4DE]/75' : 'text-[#5A5A5A]'}`}
            >
              Custom Departure
            </label>
            <span className="font-extrabold">{formatTime12Hour(minutes)}</span>
          </div>
          <input
            id="departure-slider"
            type="range"
            min={0}
            max={1425}
            step={15}
            value={minutes}
            onChange={(e) => onChangeTime(Number(e.target.value), 'custom')}
            className="h-2 w-full cursor-pointer accent-[#FF4D00]"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <label
              htmlFor="surge-slider"
              className={`font-bold ${darkMode ? 'text-[#FFF4DE]/75' : 'text-[#5A5A5A]'}`}
            >
              Cab/Bike Surge
            </label>
            <span className="font-extrabold">
              {surgeOverride !== null
                ? `${surgeOverride.toFixed(2)}x (Manual)`
                : `Auto (${traffic.surgeMin.toFixed(1)}–${traffic.surgeMax.toFixed(1)}x)`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              id="surge-slider"
              type="range"
              min={1.0}
              max={2.2}
              step={0.1}
              value={surgeOverride ?? traffic.surgeMin}
              onChange={(e) => onChangeSurgeOverride(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[#D7FF00]"
            />
            {surgeOverride !== null && (
              <button
                type="button"
                onClick={() => onChangeSurgeOverride(null)}
                className="shrink-0 rounded-md bg-[#FF4D00] px-2 py-0.5 text-[11px] font-extrabold text-[#111111]"
              >
                Auto
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
