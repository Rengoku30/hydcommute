import { TimePresetId, TrafficProfile } from '../types/trip';

export interface TimePresetOption {
  id: Exclude<TimePresetId, 'custom'>;
  label: string;
  shortLabel: string;
  time12h: string;
  minutesFromMidnight: number;
}

export const TIME_PRESETS: TimePresetOption[] = [
  { id: 'morning_peak', label: 'Morning Peak', shortLabel: 'Morning', time12h: '9:00 AM', minutesFromMidnight: 9 * 60 },
  { id: 'midday', label: 'Midday', shortLabel: 'Midday', time12h: '1:30 PM', minutesFromMidnight: 13 * 60 + 30 },
  { id: 'evening_peak', label: 'Evening Peak', shortLabel: 'Evening', time12h: '6:30 PM', minutesFromMidnight: 18 * 60 + 30 },
  { id: 'night', label: 'Late Night', shortLabel: 'Night', time12h: '10:30 PM', minutesFromMidnight: 22 * 60 + 30 },
];

/**
 * Returns Hyderabad-calibrated traffic speed multipliers, idle fuel burn factor,
 * and ride-hailing surge bands for any departure time (minutes from midnight).
 */
export function getTrafficProfile(
  minutesFromMidnight: number,
  explicitPresetId?: TimePresetId
): TrafficProfile {
  const m = ((Math.round(minutesFromMidnight) % 1440) + 1440) % 1440;

  // Morning Peak: 8:30 AM (510) – 11:00 AM (660)
  if (m >= 510 && m < 660) {
    return {
      departureMinutesFromMidnight: m,
      presetId: explicitPresetId ?? 'morning_peak',
      level: 'Heavy',
      label: 'Morning Peak (8:30 AM – 11:00 AM)',
      carSpeedMultiplier: 1.55,
      bikeSpeedMultiplier: 1.25,
      idleFuelBurnFactor: 1.2,
      surgeMin: 1.2,
      surgeMax: 1.48,
    };
  }

  // Evening Peak: 5:30 PM (1050) – 9:00 PM (1260) — Hyderabad's heaviest IT Corridor jam
  if (m >= 1050 && m < 1260) {
    return {
      departureMinutesFromMidnight: m,
      presetId: explicitPresetId ?? 'evening_peak',
      level: 'Severe',
      label: 'Evening Peak (5:30 PM – 9:00 PM)',
      carSpeedMultiplier: 1.72,
      bikeSpeedMultiplier: 1.32,
      idleFuelBurnFactor: 1.25,
      surgeMin: 1.3,
      surgeMax: 1.65,
    };
  }

  // Midday Moderate: 11:00 AM (660) – 5:30 PM (1050)
  if (m >= 660 && m < 1050) {
    return {
      departureMinutesFromMidnight: m,
      presetId: explicitPresetId ?? 'midday',
      level: 'Moderate',
      label: 'Midday Moderate (11:00 AM – 5:30 PM)',
      carSpeedMultiplier: 1.25,
      bikeSpeedMultiplier: 1.1,
      idleFuelBurnFactor: 1.08,
      surgeMin: 1.0,
      surgeMax: 1.15,
    };
  }

  // Late Night / Early Morning: 9:00 PM – 8:30 AM
  return {
    departureMinutesFromMidnight: m,
    presetId: explicitPresetId ?? 'night',
    level: 'Low',
    label: 'Free-Flow / Night (9:00 PM – 8:30 AM)',
    carSpeedMultiplier: 1.05,
    bikeSpeedMultiplier: 1.0,
    idleFuelBurnFactor: 1.0,
    surgeMin: 1.1,
    surgeMax: 1.28,
  };
}

export function getLegTrafficAdjustedDuration(
  freeFlowMin: number,
  distanceKm: number,
  passesHotspot: boolean,
  profile: TrafficProfile,
  isTwoWheeler: boolean
): number {
  if (distanceKm < 0.1) return 0;
  // OSRM free-flow durations in urban Hyderabad are often optimistic; enforce a sane base floor.
  const baseMin = Math.max(freeFlowMin, (distanceKm / 30) * 60);
  const mult = isTwoWheeler ? profile.bikeSpeedMultiplier : profile.carSpeedMultiplier;
  const hotspotBoost =
    passesHotspot && (profile.level === 'Heavy' || profile.level === 'Severe')
      ? isTwoWheeler
        ? 1.08
        : 1.14
      : 1.0;
  return baseMin * mult * hotspotBoost;
}
