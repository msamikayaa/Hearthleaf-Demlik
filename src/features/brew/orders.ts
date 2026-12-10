import { mulberry32 } from '@/features/town/stress/layout';
import type { DurationBand } from './blends';
import type { DayPart } from './calendar';

export type GuestId = 'mira' | 'tomas' | 'ines';
export const GUESTS: readonly GuestId[] = ['mira', 'tomas', 'ines'];

/** A guest's request for today. Text lives under `orders.*` in translations. */
export type GuestOrder = {
  day: string;
  guest: GuestId;
  band: DurationBand;
  /** null = any time of day */
  dayPart: DayPart | null;
};

const BANDS: readonly DurationBand[] = ['short', 'steady', 'long'];
const PARTS: readonly (DayPart | null)[] = ['morning', 'afternoon', 'evening', null];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic daily order: the same day gives the same order on reinstall.
 * Only guests who already live in the village (`guests`) place orders.
 */
export function orderForDay(
  day: string,
  installSeed = 0,
  guests: readonly GuestId[] = GUESTS,
): GuestOrder {
  const rand = mulberry32(hash(day) ^ installSeed);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)] as T;
  // Long brews are rarer so the order stays achievable most days.
  const band = rand() < 0.2 ? 'long' : pick(BANDS.slice(0, 2));
  const dayPart = pick(PARTS);
  const pool = guests.length > 0 ? guests : (['mira'] as const);
  return { day, guest: pick(pool), band, dayPart };
}

export function orderMatches(
  order: GuestOrder,
  brew: { day: string; band: DurationBand; dayPart: DayPart; completed: boolean },
): boolean {
  if (!brew.completed || brew.day !== order.day) return false;
  const bandOk = BANDS.indexOf(brew.band) >= BANDS.indexOf(order.band);
  const partOk = order.dayPart === null || order.dayPart === brew.dayPart;
  return bandOk && partOk;
}

/** Minimum minutes that satisfy a band (for UI copy and presets). */
export function minutesForBand(band: DurationBand): number {
  return band === 'short' ? 10 : band === 'steady' ? 30 : 60;
}
