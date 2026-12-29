import { LatLng } from '../types/trip';
import { TRAFFIC_HOTSPOTS } from '../data/hyderabadPlaces';

const EARTH_RADIUS_KM = 6371;

export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Checks whether either endpoint or midpoint of a leg passes near a known
 * Hyderabad congestion hotspot (HITEC City, Gachibowli, Panjagutta, etc.).
 */
export function legPassesTrafficHotspot(a: LatLng, b: LatLng): boolean {
  const mid: LatLng = { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 };
  const samplePoints = [a, mid, b];
  return TRAFFIC_HOTSPOTS.some((spot) =>
    samplePoints.some((pt) => haversineKm(pt, spot) <= spot.radiusKm)
  );
}

/**
 * Formats minutes-from-midnight (0..1439+) into strict 12-hour format (e.g., "6:30 PM", "12:05 AM").
 */
export function formatTime12Hour(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${mins.toString().padStart(2, '0')} ${suffix}`;
}

export function formatDuration(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  if (rounded < 60) return `${rounded} min`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatInrRange(min: number, max: number): string {
  const rMin = Math.round(min);
  const rMax = Math.round(max);
  if (Math.abs(rMax - rMin) <= 3) return formatInr(rMin);
  return `${formatInr(rMin)}–${formatInr(rMax)}`;
}
