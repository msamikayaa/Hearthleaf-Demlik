import { ALL_BLENDS, durationBand, resolveBlend, type BlendContext } from '../blends';
import en from '@/lib/i18n/locales/en.json';
import tr from '@/lib/i18n/locales/tr.json';

const base: BlendContext = {
  minutes: 25,
  result: 'completed',
  dayPart: 'morning',
  season: 'winter',
  isFirstEver: false,
};

describe('blends', () => {
  it('has 23 unique blends', () => {
    expect(new Set(ALL_BLENDS).size).toBe(23);
    expect(ALL_BLENDS).toHaveLength(23);
  });

  it('every blend has a name and note in both languages', () => {
    for (const id of ALL_BLENDS) {
      const e = (en.blends as Record<string, { name: string; note: string }>)[id];
      const t = (tr.blends as Record<string, { name: string; note: string }>)[id];
      expect(e?.name && e.note && t?.name && t.note).toBeTruthy();
    }
  });

  it('bands durations', () => {
    expect(durationBand(10)).toBe('short');
    expect(durationBand(29)).toBe('short');
    expect(durationBand(30)).toBe('steady');
    expect(durationBand(60)).toBe('long');
  });

  it('gives a base blend by day part and band', () => {
    expect(resolveBlend(base)).toBe('dawn_white');
    expect(resolveBlend({ ...base, minutes: 50, dayPart: 'afternoon' })).toBe('afternoon_rize');
  });

  it('gives seasonal blends for long brews', () => {
    expect(resolveBlend({ ...base, minutes: 60 })).toBe('winter_spice');
    expect(resolveBlend({ ...base, minutes: 75, dayPart: 'night', season: 'summer' })).toBe(
      'summer_starlight',
    );
  });

  it('handles specials in priority order', () => {
    expect(resolveBlend({ ...base, result: 'cancelled' })).toBeNull();
    expect(resolveBlend({ ...base, result: 'bitter', isFirstEver: true })).toBe('bitter_lesson');
    expect(resolveBlend({ ...base, isFirstEver: true, minutes: 120 })).toBe('first_pour');
    expect(resolveBlend({ ...base, minutes: 90 })).toBe('patience_brew');
  });
});
