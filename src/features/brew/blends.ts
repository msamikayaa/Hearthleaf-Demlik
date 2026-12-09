import type { DayPart, Season } from './calendar';

/**
 * The blend journal: what you brew depends on how long you stay away from
 * the phone, when, and in which season. Names/descriptions live in the
 * translation files under `blends.<id>`.
 */

export type DurationBand = 'short' | 'steady' | 'long';

export type BlendId =
  // base: duration band × day part
  | 'dawn_white'
  | 'morning_green'
  | 'garden_breakfast'
  | 'noon_jasmine'
  | 'afternoon_rize'
  | 'library_earl'
  | 'sunset_rooibos'
  | 'evening_oolong'
  | 'hearth_assam'
  | 'moon_chamomile'
  | 'night_puerh'
  | 'lantern_smoky'
  // seasonal (long sessions)
  | 'spring_blossom'
  | 'spring_rain'
  | 'summer_mint'
  | 'summer_starlight'
  | 'autumn_apple'
  | 'autumn_ember'
  | 'winter_spice'
  | 'winter_snow'
  // specials
  | 'first_pour'
  | 'patience_brew'
  | 'bitter_lesson';

export const BASE_BLENDS: Record<DayPart, Record<DurationBand, BlendId>> = {
  morning: { short: 'dawn_white', steady: 'morning_green', long: 'garden_breakfast' },
  afternoon: { short: 'noon_jasmine', steady: 'afternoon_rize', long: 'library_earl' },
  evening: { short: 'sunset_rooibos', steady: 'evening_oolong', long: 'hearth_assam' },
  night: { short: 'moon_chamomile', steady: 'night_puerh', long: 'lantern_smoky' },
};

export const SEASONAL_BLENDS: Record<Season, { day: BlendId; night: BlendId }> = {
  spring: { day: 'spring_blossom', night: 'spring_rain' },
  summer: { day: 'summer_mint', night: 'summer_starlight' },
  autumn: { day: 'autumn_apple', night: 'autumn_ember' },
  winter: { day: 'winter_spice', night: 'winter_snow' },
};

export const ALL_BLENDS: readonly BlendId[] = [
  ...Object.values(BASE_BLENDS).flatMap((b) => Object.values(b)),
  ...Object.values(SEASONAL_BLENDS).flatMap((s) => [s.day, s.night]),
  'first_pour',
  'patience_brew',
  'bitter_lesson',
];

export const PATIENCE_MINUTES = 90;

export function durationBand(minutes: number): DurationBand {
  if (minutes < 30) return 'short';
  if (minutes < 60) return 'steady';
  return 'long';
}

export type BlendContext = {
  minutes: number;
  result: 'completed' | 'bitter' | 'cancelled';
  dayPart: DayPart;
  season: Season;
  /** True for the very first completed brew of this install. */
  isFirstEver: boolean;
};

/** Decides which blend a finished session produced (null for cancellations). */
export function resolveBlend(ctx: BlendContext): BlendId | null {
  if (ctx.result === 'cancelled') return null;
  if (ctx.result === 'bitter') return 'bitter_lesson';
  if (ctx.isFirstEver) return 'first_pour';
  if (ctx.minutes >= PATIENCE_MINUTES) return 'patience_brew';
  const band = durationBand(ctx.minutes);
  if (band === 'long') {
    const s = SEASONAL_BLENDS[ctx.season];
    return ctx.dayPart === 'night' || ctx.dayPart === 'evening' ? s.night : s.day;
  }
  return BASE_BLENDS[ctx.dayPart][band];
}

/** Tea colour (for the brewing animation and the journal), by blend family. */
export function blendColor(id: BlendId): string {
  if (id.includes('white') || id.includes('chamomile')) return '#D9B26F';
  if (id.includes('green') || id.includes('jasmine') || id.includes('mint')) return '#9DAA4F';
  if (id.includes('rooibos') || id.includes('apple') || id.includes('ember')) return '#B8552E';
  if (id.includes('puerh') || id.includes('smoky') || id === 'bitter_lesson') return '#4A2A18';
  if (id.includes('oolong') || id.includes('blossom')) return '#C08A3E';
  return '#8E3F1C';
}
