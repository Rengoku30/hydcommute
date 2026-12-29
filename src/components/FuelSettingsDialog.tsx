import React, { useEffect, useRef } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { DEFAULT_FUEL_SETTINGS } from '../engine/pricing';
import { FuelSettings, VehicleClass } from '../types/trip';

interface FuelSettingsDialogProps {
  open: boolean;
  settings: FuelSettings;
  onChange: (next: FuelSettings) => void;
  onClose: () => void;
}

export const FuelSettingsDialog: React.FC<FuelSettingsDialogProps> = ({
  open,
  settings,
  onChange,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const updateNum = (key: keyof FuelSettings, raw: string, min: number, max: number) => {
    const val = Number(raw);
    if (!Number.isFinite(val)) return;
    onChange({ ...settings, [key]: Math.min(max, Math.max(min, val)) });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="fuel-settings-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[min(94vw,34rem)] max-h-[88dvh] overflow-y-auto rounded-2xl border-2 border-[#111111] bg-white p-0 text-[#111111] shadow-[6px_6px_0px_#FF4D00]"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b-2 border-[#FF4D00] bg-[#111111] px-5 py-4 text-[#FFF4DE]">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#D7FF00]" />
          <h1 id="fuel-settings-title" className="text-base font-extrabold text-[#FFF4DE]">
            Hyderabad Fuel, EV &amp; Transit Rates
          </h1>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close settings"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#FFF4DE]/80 transition hover:bg-[#262626] hover:text-[#D7FF00]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-5 p-5">
        {/* Fuel & Electricity Prices */}
        <div>
          <h2 className="mb-2.5 text-xs font-extrabold tracking-wider text-[#5A5A5A] uppercase">
            Hyderabad Energy Prices (INR)
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="block">
              <span className="mb-1 block text-xs font-extrabold text-[#111111]">Petrol (₹/L)</span>
              <input
                type="number"
                step="0.1"
                min={50}
                max={200}
                value={settings.petrolPrice}
                onChange={(e) => updateNum('petrolPrice', e.target.value, 50, 200)}
                className="min-h-11 w-full rounded-xl border-2 border-[#111111]/20 bg-[#FFF4DE]/40 px-2.5 text-sm font-extrabold text-[#111111] focus:border-[#FF4D00] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-extrabold text-[#111111]">Diesel (₹/L)</span>
              <input
                type="number"
                step="0.1"
                min={50}
                max={200}
                value={settings.dieselPrice}
                onChange={(e) => updateNum('dieselPrice', e.target.value, 50, 200)}
                className="min-h-11 w-full rounded-xl border-2 border-[#111111]/20 bg-[#FFF4DE]/40 px-2.5 text-sm font-extrabold text-[#111111] focus:border-[#FF4D00] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-extrabold text-[#111111]">CNG (₹/kg)</span>
              <input
                type="number"
                step="0.5"
                min={40}
                max={180}
                value={settings.cngPrice}
                onChange={(e) => updateNum('cngPrice', e.target.value, 40, 180)}
                className="min-h-11 w-full rounded-xl border-2 border-[#111111]/20 bg-[#FFF4DE]/40 px-2.5 text-sm font-extrabold text-[#111111] focus:border-[#FF4D00] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-extrabold text-[#111111]">EV (₹/kWh)</span>
              <input
                type="number"
                step="0.5"
                min={3}
                max={30}
                value={settings.electricityRate}
                onChange={(e) => updateNum('electricityRate', e.target.value, 3, 30)}
                className="min-h-11 w-full rounded-xl border-2 border-[#111111]/20 bg-[#FFF4DE]/40 px-2.5 text-sm font-extrabold text-[#111111] focus:border-[#FF4D00] focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Car Class & Mileage */}
        <div>
          <h2 className="mb-2.5 text-xs font-extrabold tracking-wider text-[#5A5A5A] uppercase">
            Car Segment &amp; Efficiency
          </h2>
          <div className="mb-3 grid grid-cols-3 gap-2">
            {(['hatchback', 'sedan', 'suv'] as VehicleClass[]).map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => onChange({ ...settings, vehicleClass: cls })}
                className={`min-h-10 rounded-xl border-2 text-xs font-extrabold capitalize transition ${
                  settings.vehicleClass === cls
                    ? 'border-[#111111] bg-[#111111] text-[#D7FF00]'
                    : 'border-[#111111]/15 bg-[#FFF4DE]/60 text-[#111111] hover:border-[#111111]'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-extrabold text-[#111111]">Bike (km/L)</span>
              <input
                type="number"
                min={15}
                max={90}
                value={settings.twoWheelerMileage}
                onChange={(e) => updateNum('twoWheelerMileage', e.target.value, 15, 90)}
                className="min-h-11 w-full rounded-xl border-2 border-[#111111]/20 bg-[#FFF4DE]/40 px-3 text-sm font-extrabold text-[#111111] focus:border-[#FF4D00] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-extrabold text-[#111111]">EV Scooter (km/kWh)</span>
              <input
                type="number"
                min={15}
                max={80}
                value={settings.evScooterEfficiency}
                onChange={(e) => updateNum('evScooterEfficiency', e.target.value, 15, 80)}
                className="min-h-11 w-full rounded-xl border-2 border-[#111111]/20 bg-[#FFF4DE]/40 px-3 text-sm font-extrabold text-[#111111] focus:border-[#FF4D00] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-extrabold text-[#111111]">EV Car (km/kWh)</span>
              <input
                type="number"
                step="0.5"
                min={3}
                max={15}
                value={settings.evCarEfficiency}
                onChange={(e) => updateNum('evCarEfficiency', e.target.value, 3, 15)}
                className="min-h-11 w-full rounded-xl border-2 border-[#111111]/20 bg-[#FFF4DE]/40 px-3 text-sm font-extrabold text-[#111111] focus:border-[#FF4D00] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-extrabold text-[#111111]">Car Petrol (km/L)</span>
              <input
                type="number"
                min={6}
                max={35}
                value={settings.carPetrolMileage}
                onChange={(e) => updateNum('carPetrolMileage', e.target.value, 6, 35)}
                className="min-h-11 w-full rounded-xl border-2 border-[#111111]/20 bg-[#FFF4DE]/40 px-3 text-sm font-extrabold text-[#111111] focus:border-[#FF4D00] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-extrabold text-[#111111]">Car Diesel (km/L)</span>
              <input
                type="number"
                min={8}
                max={35}
                value={settings.carDieselMileage}
                onChange={(e) => updateNum('carDieselMileage', e.target.value, 8, 35)}
                className="min-h-11 w-full rounded-xl border-2 border-[#111111]/20 bg-[#FFF4DE]/40 px-3 text-sm font-extrabold text-[#111111] focus:border-[#FF4D00] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-extrabold text-[#111111]">Car CNG (km/kg)</span>
              <input
                type="number"
                min={10}
                max={40}
                value={settings.carCngMileage}
                onChange={(e) => updateNum('carCngMileage', e.target.value, 10, 40)}
                className="min-h-11 w-full rounded-xl border-2 border-[#111111]/20 bg-[#FFF4DE]/40 px-3 text-sm font-extrabold text-[#111111] focus:border-[#FF4D00] focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Multi-Stop Wait, Smart Card, Parking & ORR Toll */}
        <div className="space-y-3 border-t border-[#111111]/10 pt-4">
          <label className="block">
            <span className="mb-1 block text-xs font-extrabold text-[#111111]">
              Cab Wait Time per Intermediate Stop (minutes)
            </span>
            <input
              type="number"
              min={0}
              max={60}
              value={settings.stopWaitMinutes}
              onChange={(e) => updateNum('stopWaitMinutes', e.target.value, 0, 60)}
              className="min-h-11 w-full rounded-xl border-2 border-[#111111]/20 bg-[#FFF4DE]/40 px-3 text-sm font-extrabold text-[#111111] focus:border-[#FF4D00] focus:outline-none"
            />
          </label>

          <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-xl border border-[#111111]/20 bg-[#FFF4DE]/65 px-3.5 py-2">
            <div>
              <div className="text-xs font-extrabold text-[#111111]">HMRL Metro Smart Card (10% Off)</div>
              <div className="text-[11px] font-semibold text-[#5A5A5A]">
                Applies 10% discount on Hyderabad Metro ticket fares
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.metroSmartCard}
              onChange={(e) => onChange({ ...settings, metroSmartCard: e.target.checked })}
              className="h-5 w-5 accent-[#FF4D00]"
            />
          </label>

          <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-xl border border-[#111111]/20 bg-[#FFF4DE]/65 px-3.5 py-2">
            <div>
              <div className="text-xs font-extrabold text-[#111111]">Include Parking Fee</div>
              <div className="text-[11px] font-semibold text-[#5A5A5A]">
                ₹{settings.parkingPerStop} per stop/destination (cars)
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.includeParking}
              onChange={(e) => onChange({ ...settings, includeParking: e.target.checked })}
              className="h-5 w-5 accent-[#FF4D00]"
            />
          </label>

          <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-xl border border-[#111111]/20 bg-[#FFF4DE]/65 px-3.5 py-2">
            <div>
              <div className="text-xs font-extrabold text-[#111111]">Include Outer Ring Road (ORR) Toll</div>
              <div className="text-[11px] font-semibold text-[#5A5A5A]">
                +₹{settings.orrTollAmount} for cars/cabs (e.g., Gachibowli ↔ RGIA Airport)
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.includeOrrToll}
              onChange={(e) => onChange({ ...settings, includeOrrToll: e.target.checked })}
              className="h-5 w-5 accent-[#FF4D00]"
            />
          </label>
        </div>
      </div>

      <div className="sticky bottom-0 flex items-center justify-between border-t border-[#111111]/15 bg-[#FFF4DE] px-5 py-3.5">
        <button
          type="button"
          onClick={() => onChange(DEFAULT_FUEL_SETTINGS)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold text-[#5A5A5A] transition hover:bg-[#111111]/10 hover:text-[#111111]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Rates
        </button>

        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="min-h-10 rounded-xl bg-[#111111] px-5 py-2 text-xs font-extrabold text-[#D7FF00] transition hover:bg-[#FF4D00] hover:text-[#111111]"
        >
          Done
        </button>
      </div>
    </dialog>
  );
};
