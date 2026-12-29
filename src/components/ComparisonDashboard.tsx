import React, { useMemo, useState } from 'react';
import { ArrowDownWideNarrow, CalendarDays, IndianRupee, Sparkles, Zap } from 'lucide-react';
import { formatDuration, formatInr, formatInrRange } from '../engine/geo';
import { ModeEstimate } from '../types/trip';
import { ModeCard } from './ModeCard';

interface ComparisonDashboardProps {
  estimates: ModeEstimate[];
  passengers: number;
  roundTrip: boolean;
  darkMode: boolean;
}

type FilterTab = 'all' | 'public' | 'fuel' | 'ride';
type SortMode = 'best_value' | 'fastest' | 'cheapest';

const WORKING_DAYS_PER_MONTH = 22;

export const ComparisonDashboard: React.FC<ComparisonDashboardProps> = ({
  estimates,
  passengers,
  roundTrip,
  darkMode,
}) => {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [sortBy, setSortBy] = useState<SortMode>('best_value');

  const fastest = useMemo(
    () => estimates.find((m) => m.badges.includes('Fastest')),
    [estimates]
  );
  const cheapest = useMemo(
    () => estimates.find((m) => m.badges.includes('Cheapest')),
    [estimates]
  );
  const bestValue = useMemo(
    () => estimates.find((m) => m.badges.includes('Best Value')),
    [estimates]
  );

  // 22-working-day monthly commute savings (Best Value vs Uber Go baseline)
  const monthlyStats = useMemo(() => {
    const uberGo = estimates.find((m) => m.id === 'uber-go' && m.practical);
    if (!bestValue || !uberGo) return null;
    const dailyFactor = roundTrip ? 1 : 2; // round-trip daily commute = 2 one-way trips/day
    const bvMid = ((bestValue.costMin + bestValue.costMax) / 2) * dailyFactor * WORKING_DAYS_PER_MONTH;
    const cabMid = ((uberGo.costMin + uberGo.costMax) / 2) * dailyFactor * WORKING_DAYS_PER_MONTH;
    const savings = Math.max(0, Math.round(cabMid - bvMid));
    return {
      bestMonthly: Math.round(bvMid),
      cabMonthly: Math.round(cabMid),
      savings,
      bestName: bestValue.name,
    };
  }, [estimates, bestValue, roundTrip]);

  const filteredAndSorted = useMemo(() => {
    const list =
      activeTab === 'all'
        ? [...estimates]
        : activeTab === 'public'
          ? estimates.filter((m) => m.category === 'metro' || m.category === 'transit')
          : estimates.filter((m) => m.category === activeTab);

    const midCost = (m: ModeEstimate) => (m.costMin + m.costMax) / 2;

    list.sort((a, b) => {
      if (a.practical !== b.practical) return a.practical ? -1 : 1;
      if (sortBy === 'fastest') return a.durationMin - b.durationMin || midCost(a) - midCost(b);
      if (sortBy === 'cheapest') return midCost(a) - midCost(b) || a.durationMin - b.durationMin;
      const aBV = a.badges.includes('Best Value') ? 0 : 1;
      const bBV = b.badges.includes('Best Value') ? 0 : 1;
      if (aBV !== bBV) return aBV - bBV;
      return a.durationMin * 2 + midCost(a) - (b.durationMin * 2 + midCost(b));
    });

    return list;
  }, [estimates, activeTab, sortBy]);

  const publicCount = estimates.filter(
    (m) => m.category === 'metro' || m.category === 'transit'
  ).length;

  const tabs: { id: FilterTab; label: string }[] = [
    { id: 'all', label: `All (${estimates.length})` },
    { id: 'public', label: `Metro · Bus · MMTS (${publicCount})` },
    { id: 'fuel', label: 'Fuel & EV' },
    { id: 'ride', label: 'Uber · Ola · Rapido' },
  ];

  return (
    <section aria-label="Travel Mode Comparison" className="space-y-4">
      {/* Top Efficiency Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div
          className={`rounded-2xl border-2 p-3.5 ${
            darkMode
              ? 'border-[#5A5A5A]/70 bg-[#1A1A1A] text-[#FFF4DE]'
              : 'border-[#111111] bg-white text-[#111111] shadow-[3px_3px_0px_#111111]'
          }`}
        >
          <div className="flex items-center gap-1 text-[11px] font-extrabold tracking-wider text-[#FF4D00] uppercase">
            <Zap className="h-3.5 w-3.5" /> Fastest
          </div>
          {fastest ? (
            <>
              <div className="mt-1 truncate text-sm font-extrabold">{fastest.name}</div>
              <div
                className={`mt-0.5 text-xs font-bold ${
                  darkMode ? 'text-[#FFF4DE]/70' : 'text-[#5A5A5A]'
                }`}
              >
                {formatDuration(fastest.durationMin)} ·{' '}
                {formatInrRange(fastest.costMin, fastest.costMax)}
                {passengers > 1 ? '/pax' : ''}
              </div>
            </>
          ) : (
            <div className="mt-1 text-xs text-[#5A5A5A]">Select valid stops</div>
          )}
        </div>

        <div
          className={`rounded-2xl border-2 p-3.5 ${
            darkMode
              ? 'border-[#5A5A5A]/70 bg-[#1A1A1A] text-[#FFF4DE]'
              : 'border-[#111111] bg-white text-[#111111] shadow-[3px_3px_0px_#111111]'
          }`}
        >
          <div className="flex items-center gap-1 text-[11px] font-extrabold tracking-wider uppercase">
            <IndianRupee className="h-3.5 w-3.5 text-[#FF4D00]" /> Cheapest
          </div>
          {cheapest ? (
            <>
              <div className="mt-1 truncate text-sm font-extrabold">{cheapest.name}</div>
              <div
                className={`mt-0.5 text-xs font-bold ${
                  darkMode ? 'text-[#FFF4DE]/70' : 'text-[#5A5A5A]'
                }`}
              >
                {formatInrRange(cheapest.costMin, cheapest.costMax)}
                {passengers > 1 ? '/pax' : ''} · {formatDuration(cheapest.durationMin)}
              </div>
            </>
          ) : (
            <div className="mt-1 text-xs text-[#5A5A5A]">Select valid stops</div>
          )}
        </div>

        <div className="rounded-2xl border-2 border-[#111111] bg-[#111111] p-3.5 text-[#FFF4DE] shadow-[3px_3px_0px_#FF4D00]">
          <div className="flex items-center gap-1 text-[11px] font-extrabold tracking-wider text-[#D7FF00] uppercase">
            <Sparkles className="h-3.5 w-3.5" /> Best Value
          </div>
          {bestValue ? (
            <>
              <div className="mt-1 truncate text-sm font-extrabold text-[#FFF4DE]">
                {bestValue.name}
              </div>
              <div className="mt-0.5 text-xs font-bold text-[#D7FF00]/90">
                {formatInrRange(bestValue.costMin, bestValue.costMax)}
                {passengers > 1 ? '/pax' : ''} · {formatDuration(bestValue.durationMin)}
              </div>
            </>
          ) : (
            <div className="mt-1 text-xs text-[#FFF4DE]/60">Select valid stops</div>
          )}
        </div>
      </div>

      {/* Monthly Commute (22 Working Days) Savings Strip */}
      {monthlyStats && monthlyStats.savings > 500 && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold ${
            darkMode
              ? 'border-[#D7FF00]/60 bg-[#1F2414] text-[#FFF4DE]'
              : 'border-[#111111] bg-[#D7FF00] text-[#111111]'
          }`}
        >
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-[#FF4D00]" />
            <span>
              <strong>Monthly Commute (22 workdays, to &amp; fro):</strong>{' '}
              <strong>{monthlyStats.bestName}</strong> costs ~
              <strong>{formatInr(monthlyStats.bestMonthly)}/mo</strong>
              {passengers > 1 ? ' per person' : ''} — saving{' '}
              <strong className="underline">~{formatInr(monthlyStats.savings)}/month</strong> vs
              Uber Go!
            </span>
          </div>
        </div>
      )}

      {/* Category Filter Tabs + Sort Control */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter commute categories"
          className="flex flex-wrap gap-1.5"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-10 rounded-full border-2 px-3.5 py-1.5 text-xs font-extrabold transition ${
                  active
                    ? 'border-[#FF4D00] bg-[#111111] text-[#D7FF00]'
                    : darkMode
                      ? 'border-[#5A5A5A] bg-[#1A1A1A] text-[#FFF4DE]/80 hover:border-[#D7FF00]'
                      : 'border-[#111111]/20 bg-white text-[#5A5A5A] hover:border-[#111111] hover:text-[#111111]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <ArrowDownWideNarrow
            className={`h-4 w-4 ${darkMode ? 'text-[#D7FF00]' : 'text-[#111111]'}`}
          />
          <label htmlFor="sort-modes" className="sr-only">
            Sort modes by
          </label>
          <select
            id="sort-modes"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
            className={`min-h-10 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold focus:border-[#FF4D00] focus:outline-none ${
              darkMode
                ? 'border-[#5A5A5A] bg-[#1A1A1A] text-[#FFF4DE]'
                : 'border-[#111111] bg-white text-[#111111]'
            }`}
          >
            <option value="best_value">Sort: Best Value</option>
            <option value="fastest">Sort: Fastest Time</option>
            <option value="cheapest">Sort: Lowest Price</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filteredAndSorted.map((mode) => (
          <ModeCard key={mode.id} mode={mode} passengers={passengers} darkMode={darkMode} />
        ))}
      </div>
    </section>
  );
};
