import { range } from './wheel';
import type { WalkPart } from '@/store/types';

/** What the time roller offers, in minutes. */
export const WALK_MINUTES = range(1, 60, 1);
/** Treadmill console incline. Half steps, because that is how the dial moves. */
export const WALK_INCLINES = range(0, 15, 0.5);
/** Walking speed in miles per hour. */
export const WALK_SPEEDS = range(0.5, 6, 0.1);

export function walkMinutes(parts: readonly { minutes: number }[]): number {
  return parts.reduce((n, p) => n + p.minutes, 0);
}

export function walkSeconds(parts: readonly { minutes: number }[]): number {
  return walkMinutes(parts) * 60;
}

/**
 * Which part `elapsedSec` falls in.
 *
 * The boundary belongs to the next part: at exactly 5:00 of a 5-minute part, that part is over.
 * Past the end, the index is `parts.length`, which is how the clock knows the walk is finished.
 */
export function walkPartIndex(parts: readonly { minutes: number }[], elapsedSec: number): number {
  let cursor = 0;
  for (let i = 0; i < parts.length; i++) {
    cursor += parts[i].minutes * 60;
    if (elapsedSec < cursor) return i;
  }
  return parts.length;
}

/** Seconds left in the current part. Zero once the walk is over. */
export function partRemaining(parts: readonly { minutes: number }[], elapsedSec: number): number {
  const index = walkPartIndex(parts, elapsedSec);
  if (index >= parts.length) return 0;
  let end = 0;
  for (let i = 0; i <= index; i++) end += parts[i].minutes * 60;
  return end - elapsedSec;
}

export function formatIncline(n: number): string {
  return Number.isInteger(n) ? `${n}°` : `${n.toFixed(1)}°`;
}

export function formatSpeed(n: number): string {
  return `${n.toFixed(1)} mph`;
}

/** Minute window of one part, counted from the start of the walk. "0–10 min". */
export function partSpan(parts: readonly { minutes: number }[], index: number): string {
  let start = 0;
  for (let i = 0; i < index; i++) start += parts[i].minutes;
  return `${start}–${start + parts[index].minutes} min`;
}

export function partCue(parts: readonly WalkPart[], index: number): string {
  const part = parts[index];
  return `${partSpan(parts, index)}. Set incline to ${formatIncline(part.incline)} and speed to ${formatSpeed(part.speedMph)}.`;
}

export const WALK_DONE_CUE = 'Walk finished. You can stop the treadmill.';

export type WalkCue =
  | { index: number; body: string; kind: 'go' | 'done' }
  | { index: number; body: string; kind: 'quiet' };

/**
 * The cue owed at this moment, or null if this part was already announced.
 *
 * `quiet` is a walk whose time ran out while the app was closed. Announcing it on the next
 * launch would be a notification about a treadmill nobody is on.
 */
export function cueFor(
  parts: readonly WalkPart[],
  elapsedSec: number,
  already: number | null,
): WalkCue | null {
  const index = walkPartIndex(parts, elapsedSec);
  if (already === index) return null;
  if (index >= parts.length) {
    const overdue = elapsedSec > walkSeconds(parts) + 30;
    return { index, body: WALK_DONE_CUE, kind: overdue ? 'quiet' : 'done' };
  }
  return { index, body: partCue(parts, index), kind: 'go' };
}
