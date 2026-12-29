import { OrderSuggestion, StopPoint } from '../types/trip';
import { haversineKm } from './geo';

const ROAD_CIRCUITY_APPROX = 1.32;
const STOP_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function getStopLetter(index: number): string {
  return STOP_LETTERS[index] ?? String(index + 1);
}

function generatePermutations(arr: number[]): number[][] {
  if (arr.length <= 1) return [arr];
  const result: number[][] = [];
  for (let i = 0; i < arr.length; i++) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const perm of generatePermutations(rest)) {
      result.push([arr[i], ...perm]);
    }
  }
  return result;
}

function totalApproxRoadDistance(stops: StopPoint[], order: number[]): number {
  let sum = 0;
  for (let i = 0; i < order.length - 1; i++) {
    sum += haversineKm(stops[order[i]], stops[order[i + 1]]) * ROAD_CIRCUITY_APPROX;
  }
  return sum;
}

/**
 * Non-destructive multi-stop order analyzer.
 * HARD INVARIANT: Never mutates the input `stops` array.
 *
 * - When `lockEndDestination` is true: keeps Start (0) AND End (n-1) fixed,
 *   permuting only intermediate stops (requires >= 4 total stops).
 * - When `lockEndDestination` is false: keeps Start (0) fixed and evaluates
 *   permutations of [1 .. n-1] (works for 3+ stops, e.g., A->B->C vs A->C->B).
 */
export function analyzeShorterOrder(
  stops: StopPoint[],
  lockEndDestination = false
): OrderSuggestion | null {
  if (stops.length < 3 || stops.length > 7) return null;
  if (lockEndDestination && stops.length < 4) return null;

  const originalIndices = stops.map((_, i) => i);
  const originalDist = totalApproxRoadDistance(stops, originalIndices);
  if (originalDist < 1) return null;

  let bestOrder = originalIndices;
  let bestDist = originalDist;

  if (lockEndDestination) {
    const middleIndices = originalIndices.slice(1, -1);
    const endIdx = stops.length - 1;
    for (const mid of generatePermutations(middleIndices)) {
      const candidate = [0, ...mid, endIdx];
      const dist = totalApproxRoadDistance(stops, candidate);
      if (dist < bestDist) {
        bestDist = dist;
        bestOrder = candidate;
      }
    }
  } else {
    const tailIndices = originalIndices.slice(1);
    for (const tail of generatePermutations(tailIndices)) {
      const candidate = [0, ...tail];
      const dist = totalApproxRoadDistance(stops, candidate);
      if (dist < bestDist) {
        bestDist = dist;
        bestOrder = candidate;
      }
    }
  }

  const savedKm = originalDist - bestDist;
  const savedPct = savedKm / originalDist;

  if (savedKm < 1.5 || savedPct < 0.1) return null;

  const isSame = bestOrder.every((idx, pos) => idx === pos);
  if (isSame) return null;

  const endFixed = bestOrder[bestOrder.length - 1] === stops.length - 1;
  const savedMinEstimate = Math.max(4, Math.round(savedKm * 2.7));

  return {
    originalOrderLabels: originalIndices.map(getStopLetter),
    suggestedOrderLabels: bestOrder.map(getStopLetter),
    suggestedIndices: bestOrder,
    previewCoords: bestOrder.map((idx) => [stops[idx].lat, stops[idx].lng] as [number, number]),
    originalDistanceKm: Math.round(originalDist * 10) / 10,
    suggestedDistanceKm: Math.round(bestDist * 10) / 10,
    savedKm: Math.round(savedKm * 10) / 10,
    savedMinEstimate,
    mode: endFixed ? 'intermediate_only' : 'flexible_end',
  };
}
