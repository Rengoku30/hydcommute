import React, { useState } from 'react';
import { AlertCircle, Moon, RotateCcw, Share2, SlidersHorizontal, Sun } from 'lucide-react';
import { ComparisonDashboard } from './components/ComparisonDashboard';
import { FuelSettingsDialog } from './components/FuelSettingsDialog';
import { MapCanvas } from './components/MapCanvas';
import { OrderSuggestionBanner } from './components/OrderSuggestionBanner';
import { StopQueueBuilder } from './components/StopQueueBuilder';
import { TimeOfDayBar } from './components/TimeOfDayBar';
import { useTripState } from './hooks/useTripState';

export const App: React.FC = () => {
  const {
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
  } = useTripState();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pickingStopIndex, setPickingStopIndex] = useState<number | null>(null);

  const handleMapPick = (lat: number, lng: number) => {
    if (pickingStopIndex === null) return;
    updateStop(pickingStopIndex, {
      name: `Pinned Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      area: 'Hyderabad Map Pin',
      lat,
      lng,
    });
    setPickingStopIndex(null);
  };

  return (
    <div
      className={`min-h-[100dvh] transition-colors ${
        darkMode ? 'bg-[#111111] text-[#FFF4DE]' : 'bg-[#FFF4DE] text-[#111111]'
      }`}
    >
      {/* Sticky Top Header — Poster Black + Warning Orange + Acid Yellow */}
      <header className="sticky top-0 z-[500] border-b-2 border-[#FF4D00] bg-[#111111] text-[#FFF4DE]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF4D00] text-sm font-extrabold text-[#111111] shadow-sm">
              HC
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display truncate text-base font-extrabold tracking-tight text-[#FFF4DE] sm:text-lg">
                  HydCommute
                </span>
                <span className="hidden rounded-full bg-[#D7FF00] px-2.5 py-0.5 text-[11px] font-extrabold text-[#111111] sm:inline-block">
                  Hyderabad Only · Phase 1
                </span>
              </div>
              <p className="hidden text-[11px] text-[#FFF4DE]/70 md:block">
                Metro, TGSRTC, MMTS, Petrol/Diesel/CNG/EV, Uber, Ola &amp; Rapido
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              title={darkMode ? 'Switch to Light (Cream Flash)' : 'Switch to Dark (Poster Black)'}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#5A5A5A] bg-[#1D1D1D] text-[#D7FF00] transition hover:border-[#D7FF00]"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#5A5A5A] bg-[#1D1D1D] px-3 py-2 text-xs font-bold text-[#FFF4DE] transition hover:border-[#FF4D00] hover:bg-[#262626]"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#FF4D00]" />
              <span className="hidden sm:inline">Fuel &amp; Rates</span>
              <span className="sm:hidden">Rates</span>
            </button>

            <button
              type="button"
              onClick={copyShareLink}
              aria-label="Share trip link"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#5A5A5A] bg-[#1D1D1D] px-3 py-2 text-xs font-bold text-[#FFF4DE] transition hover:border-[#D7FF00] hover:bg-[#262626]"
            >
              <Share2 className="h-4 w-4 text-[#D7FF00]" />
              <span className="hidden sm:inline">Share</span>
            </button>

            <button
              type="button"
              onClick={resetDefaults}
              title="Reset to default route"
              aria-label="Reset route"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#5A5A5A] bg-[#1D1D1D] text-[#FFF4DE]/80 transition hover:border-[#FF4D00] hover:text-[#FFF4DE]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Layout */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-3 py-4 sm:px-6 sm:py-6 lg:grid-cols-[410px_minmax(0,1fr)] lg:gap-6">
        <div className="space-y-4">
          <StopQueueBuilder
            stops={stops}
            darkMode={darkMode}
            lockEndDestination={tripOptions.lockEndDestination}
            onToggleLockEnd={() =>
              setTripOptions((o) => ({ ...o, lockEndDestination: !o.lockEndDestination }))
            }
            pickingStopIndex={pickingStopIndex}
            onStartPickingOnMap={setPickingStopIndex}
            onUpdateStop={updateStop}
            onAddStop={() => addStop()}
            onRemoveStop={removeStop}
            onMoveStop={moveStop}
            onReorderStop={reorderStop}
            onReverseStops={reverseStops}
            onApplyPresetTrip={(presetStops) => {
              setStops(presetStops);
              setPickingStopIndex(null);
            }}
            favorites={favorites}
            onSaveFavorite={saveFavorite}
            recentTrips={recentTrips}
          />

          {orderSuggestion && (
            <OrderSuggestionBanner
              suggestion={orderSuggestion}
              previewActive={previewShorterOrder}
              onTogglePreview={() => setPreviewShorterOrder((v) => !v)}
              onApply={applySuggestedOrder}
              onDismiss={dismissOrderSuggestion}
            />
          )}

          <TimeOfDayBar
            minutes={timeState.minutes}
            presetId={timeState.presetId}
            traffic={traffic}
            surgeOverride={settings.surgeOverride}
            tripOptions={tripOptions}
            metroSmartCard={settings.metroSmartCard}
            darkMode={darkMode}
            onChangeTime={(minutes, presetId) => setTimeState({ minutes, presetId })}
            onChangeSurgeOverride={(val) => setSettings((s) => ({ ...s, surgeOverride: val }))}
            onChangeTripOptions={setTripOptions}
            onToggleSmartCard={() =>
              setSettings((s) => ({ ...s, metroSmartCard: !s.metroSmartCard }))
            }
          />
        </div>

        <div className="min-w-0 space-y-4">
          <MapCanvas
            stops={stops}
            route={route}
            isRouting={isRouting}
            darkMode={darkMode}
            pickingStopIndex={pickingStopIndex}
            previewCoords={
              previewShorterOrder && orderSuggestion ? orderSuggestion.previewCoords : null
            }
            onMapPick={handleMapPick}
            onOutOfBoundsClick={() =>
              showToast('Phase 1 supports Greater Hyderabad only. Please tap inside Hyderabad.')
            }
          />

          {route.warnings.length > 0 && (
            <div
              className={`flex items-start gap-2 rounded-xl border-2 border-[#FF4D00] px-3.5 py-2.5 text-xs font-semibold ${
                darkMode ? 'bg-[#261914] text-[#FFF4DE]' : 'bg-[#FFFBF2] text-[#111111]'
              }`}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D00]" />
              <div className="space-y-0.5">
                {route.warnings.map((w, i) => (
                  <p key={i}>{w}</p>
                ))}
              </div>
            </div>
          )}

          <ComparisonDashboard
            estimates={estimates}
            passengers={tripOptions.passengers}
            roundTrip={tripOptions.roundTrip}
            darkMode={darkMode}
          />
        </div>
      </main>

      <footer className="mt-8 border-t-2 border-[#FF4D00]/40 bg-[#111111] py-5 text-center text-xs text-[#FFF4DE]/75">
        <div className="mx-auto max-w-7xl px-4">
          <strong className="text-[#D7FF00]">HydCommute (Phase 1 — Hyderabad, India)</strong> ·
          Zero-key open routing + Hyderabad Metro, TGSRTC, MMTS, Petrol/Diesel/CNG/EV &amp;
          Uber/Ola/Rapido estimator. Installable PWA. Strict stop queue order is always preserved.
        </div>
      </footer>

      <FuelSettingsDialog
        open={settingsOpen}
        settings={settings}
        onChange={setSettings}
        onClose={() => setSettingsOpen(false)}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-[800] w-[min(92vw,26rem)] -translate-x-1/2 rounded-xl border-2 border-[#D7FF00] bg-[#111111] px-4 py-3 text-center text-xs font-bold text-[#FFF4DE] shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default App;
