import { z } from 'zod';

import seasonsJson from '../../../content/seasons.json';

/**
 * Village festivals. Fixed-date ones repeat every year ("MM-DD"); moving
 * ones (lunar and Islamic calendars, Diwali) are listed year by year and must
 * be extended in content/seasons.json each year.
 */
const mmdd = z.string().regex(/^\d{2}-\d{2}$/);
const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const festivalSchema = z
  .object({
    id: z.enum([
      'new_year',
      'lunar_new_year',
      'nowruz',
      'ramadan_feast',
      'hidrellez',
      'sacrifice_feast',
      'tea_day',
      'diwali',
      'christmas',
    ]),
    fixed: z.array(z.object({ from: mmdd, to: mmdd })).optional(),
    dated: z.array(z.object({ from: ymd, to: ymd })).optional(),
  })
  .refine((f) => (f.fixed?.length ?? 0) + (f.dated?.length ?? 0) > 0, 'needs dates')
  .refine(
    (f) => [...(f.fixed ?? []), ...(f.dated ?? [])].every((r) => r.from <= r.to),
    'from must not be after to',
  );
export const seasonsSchema = z.object({
  version: z.literal(1),
  festivals: z.array(festivalSchema),
});

export type Festival = z.infer<typeof festivalSchema>;
export type FestivalId = Festival['id'];

export const FESTIVALS: readonly Festival[] = seasonsSchema.parse(seasonsJson).festivals;

/** Festival on a game day ("YYYY-MM-DD"), or null. */
export function festivalOn(
  day: string,
  festivals: readonly Festival[] = FESTIVALS,
): FestivalId | null {
  const md = day.slice(5);
  for (const f of festivals) {
    if (f.fixed?.some((r) => md >= r.from && md <= r.to)) return f.id;
    if (f.dated?.some((r) => day >= r.from && day <= r.to)) return f.id;
  }
  return null;
}

/** Last year for which every moving festival has a date (for the content check). */
export function datedThrough(festivals: readonly Festival[] = FESTIVALS): number {
  const years = festivals
    .filter((f) => f.dated)
    .map((f) => Math.max(...(f.dated ?? []).map((r) => Number(r.to.slice(0, 4)))));
  return years.length ? Math.min(...years) : Infinity;
}
