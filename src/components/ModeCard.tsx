import React, { useState } from 'react';
import {
  AlertTriangle,
  Bike,
  Bus,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Fuel,
  Sparkles,
  TrainFront,
  Zap,
} from 'lucide-react';
import { formatDuration, formatInrRange } from '../engine/geo';
import { ModeEstimate } from '../types/trip';

interface ModeCardProps {
  mode: ModeEstimate;
  passengers: number;
  darkMode: boolean;
}

const PROVIDER_ACCENT: Record<ModeEstimate['provider'], string> = {
  'HMRL Metro': 'bg-[#FF4D00] text-[#111111]',
  TGSRTC: 'bg-[#2563EB] text-white',
  'MMTS Rail': 'bg-[#16A34A] text-white',
  'Personal Fuel': 'bg-[#FFF4DE] text-[#111111] ring-1 ring-[#111111]/25',
  Uber: 'bg-[#111111] text-[#FFF4DE] ring-1 ring-[#5A5A5A]/50',
  Ola: 'bg-[#D7FF00] text-[#111111] ring-1 ring-[#111111]/25',
  Rapido: 'bg-[#D7FF00]/80 text-[#111111] ring-1 ring-[#111111]/25',
};

const BADGE_STYLE: Record<ModeEstimate['badges'][number], string> = {
  Fastest: 'bg-[#FF4D00] text-[#111111]',
  Cheapest: 'bg-[#D7FF00] text-[#111111] ring-1 ring-[#111111]',
  'Best Value': 'bg-[#111111] text-[#D7FF00] ring-1 ring-[#D7FF00]/60',
};

export const ModeCard: React.FC<ModeCardProps> = ({ mode, passengers, darkMode }) => {
  const [expanded, setExpanded] = useState(false);
  const isHighlighted = mode.badges.includes('Best Value') && mode.practical;

  const Icon =
    mode.category === 'metro' || mode.provider === 'MMTS Rail'
      ? TrainFront
      : mode.provider === 'TGSRTC'
        ? Bus
        : mode.category === 'fuel'
          ? mode.fuelType === 'ev'
            ? Zap
            : Fuel
          : mode.name.toLowerCase().includes('bike') || mode.name.toLowerCase().includes('moto')
            ? Bike
            : Car;

  return (
    <article
      className={`flex flex-col rounded-2xl border-2 p-4 transition ${
        !mode.practical
          ? darkMode
            ? 'border-[#5A5A5A]/40 bg-[#181818] text-[#FFF4DE]/75 opacity-80'
            : 'border-[#5A5A5A]/30 bg-white/70 text-[#111111] opacity-80'
          : isHighlighted
            ? darkMode
              ? 'border-[#D7FF00] bg-[#202020] text-[#FFF4DE] shadow-[4px_4px_0px_#FF4D00]'
              : 'border-[#111111] bg-[#FFFBF2] text-[#111111] shadow-[4px_4px_0px_#FF4D00]'
            : darkMode
              ? 'border-[#5A5A5A]/50 bg-[#1A1A1A] text-[#FFF4DE] hover:border-[#FF4D00]'
              : 'border-[#111111]/20 bg-white text-[#111111] shadow-xs hover:border-[#111111]'
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-extrabold ${PROVIDER_ACCENT[mode.provider]}`}
        >
          <Icon className="h-3 w-3" />
          {mode.provider}
        </span>

        {mode.fuelType && (
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold uppercase ${
              mode.fuelType === 'ev'
                ? 'bg-[#D7FF00] text-[#111111]'
                : darkMode
                  ? 'bg-[#303030] text-[#FFF4DE]'
                  : 'bg-[#5A5A5A]/15 text-[#111111]'
            }`}
          >
            {mode.fuelType}
          </span>
        )}

        {mode.badges.map((b) => (
          <span
            key={b}
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${BADGE_STYLE[b]}`}
          >
            {b === 'Fastest' && <Zap className="h-2.5 w-2.5" />}
            {b === 'Best Value' && <Sparkles className="h-2.5 w-2.5" />}
            {b}
          </span>
        ))}
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-extrabold">{mode.name}</h3>
          <p
            className={`truncate text-xs font-semibold ${
              darkMode ? 'text-[#FFF4DE]/65' : 'text-[#5A5A5A]'
            }`}
          >
            {mode.subtitle}
          </p>
        </div>

        <div className="shrink-0 text-right">
          {mode.practical ? (
            <>
              <div className="text-lg font-extrabold tracking-tight">
                {formatInrRange(mode.costMin, mode.costMax)}
                {passengers > 1 && (
                  <span
                    className={`ml-0.5 text-[10px] font-bold ${
                      darkMode ? 'text-[#D7FF00]' : 'text-[#5A5A5A]'
                    }`}
                  >
                    /pax
                  </span>
                )}
              </div>
              {passengers > 1 && (
                <div
                  className={`text-[10px] font-bold ${
                    darkMode ? 'text-[#FFF4DE]/60' : 'text-[#5A5A5A]'
                  }`}
                >
                  Total {formatInrRange(mode.totalCostMin, mode.totalCostMax)}
                </div>
              )}
              <div className="flex items-center justify-end gap-1 text-xs font-extrabold text-[#FF4D00]">
                <Clock className="h-3 w-3" />
                {formatDuration(mode.durationMin)}
              </div>
              <div
                className={`text-[11px] font-semibold ${
                  darkMode ? 'text-[#FFF4DE]/60' : 'text-[#5A5A5A]'
                }`}
              >
                Arr {mode.arrivalTimeFormatted}
              </div>
            </>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FF4D00]/15 px-2 py-1 text-xs font-extrabold text-[#FF4D00] ring-1 ring-[#FF4D00]">
              <AlertTriangle className="h-3.5 w-3.5" />
              Not Practical
            </span>
          )}
        </div>
      </div>

      {!mode.practical && mode.impracticalReason ? (
        <p
          className={`mt-2.5 rounded-xl border border-[#FF4D00]/50 px-3 py-2 text-xs font-semibold ${
            darkMode ? 'bg-[#261914] text-[#FFF4DE]' : 'bg-[#FFF4DE] text-[#111111]'
          }`}
        >
          {mode.impracticalReason}
        </p>
      ) : (
        <ul
          className={`mt-2.5 space-y-1 text-xs ${
            darkMode ? 'text-[#FFF4DE]/75' : 'text-[#5A5A5A]'
          }`}
        >
          {mode.notes.map((n, i) => (
            <li key={i} className="leading-snug">
              • {n}
            </li>
          ))}
        </ul>
      )}

      <div
        className={`mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 ${
          darkMode ? 'border-[#5A5A5A]/30' : 'border-[#111111]/10'
        }`}
      >
        <span
          className={`truncate text-[11px] font-bold ${
            darkMode ? 'text-[#FFF4DE]/60' : 'text-[#5A5A5A]'
          }`}
        >
          {mode.multiStopBehavior}
        </span>

        <div className="flex items-center gap-1.5">
          {mode.bookingUrl && mode.practical && (
            <a
              href={mode.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[#111111] px-2.5 py-1 text-[11px] font-extrabold text-[#D7FF00] transition hover:bg-[#FF4D00] hover:text-[#111111]"
            >
              {mode.bookingLabel ?? 'Book'}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-extrabold text-[#FF4D00] transition hover:bg-[#FF4D00]/10"
          >
            {expanded ? 'Hide Legs' : 'Leg Details'}
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div
          className={`mt-2 space-y-2 rounded-xl border p-2.5 text-xs ${
            darkMode
              ? 'border-[#5A5A5A]/40 bg-[#141414]'
              : 'border-[#111111]/15 bg-[#FFF4DE]/65'
          }`}
        >
          {mode.legBreakdown.map((leg, idx) => (
            <div
              key={idx}
              className={`border-b pb-2 last:border-b-0 last:pb-0 ${
                darkMode ? 'border-[#5A5A5A]/30' : 'border-[#111111]/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-extrabold">
                <span className="truncate">
                  Leg {idx + 1}: {leg.fromName} → {leg.toName}
                </span>
                <span className="shrink-0">{formatInrRange(leg.costMin, leg.costMax)}</span>
              </div>
              <div
                className={`mt-0.5 flex items-center justify-between text-[11px] font-semibold ${
                  darkMode ? 'text-[#FFF4DE]/60' : 'text-[#5A5A5A]'
                }`}
              >
                <span>
                  {leg.distanceKm.toFixed(1)} km · {formatDuration(leg.durationMin)}
                </span>
              </div>
              {leg.note && <p className="mt-1 text-[11px] font-bold text-[#FF4D00]">{leg.note}</p>}
            </div>
          ))}
        </div>
      )}
    </article>
  );
};
