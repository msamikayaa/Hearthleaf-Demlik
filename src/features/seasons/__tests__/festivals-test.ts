import seasonsJson from '../../../../content/seasons.json';
import en from '@/lib/i18n/locales/en.json';
import tr from '@/lib/i18n/locales/tr.json';
import { FESTIVALS, datedThrough, festivalOn, seasonsSchema } from '../festivals';

describe('festivals', () => {
  it('content passes the schema and every festival has EN + TR copy', () => {
    expect(seasonsSchema.safeParse(seasonsJson).success).toBe(true);
    for (const f of FESTIVALS) {
      expect(en.festivals[f.id].name).toBeTruthy();
      expect(tr.festivals[f.id].name).toBeTruthy();
      expect(en.festivals[f.id].line).toBeTruthy();
      expect(tr.festivals[f.id].line).toBeTruthy();
    }
  });

  it('rejects a range that ends before it starts', () => {
    const bad = {
      version: 1,
      festivals: [{ id: 'tea_day', fixed: [{ from: '05-22', to: '05-21' }] }],
    };
    expect(seasonsSchema.safeParse(bad).success).toBe(false);
  });

  it('finds fixed festivals every year', () => {
    expect(festivalOn('2026-12-25')).toBe('christmas');
    expect(festivalOn('2031-12-31')).toBe('new_year');
    expect(festivalOn('2029-01-01')).toBe('new_year');
    expect(festivalOn('2027-05-21')).toBe('tea_day');
    expect(festivalOn('2027-05-06')).toBe('hidrellez');
  });

  it('finds moving festivals only in their listed year', () => {
    expect(festivalOn('2027-03-10')).toBe('ramadan_feast');
    expect(festivalOn('2027-05-19')).toBe('sacrifice_feast');
    expect(festivalOn('2027-02-06')).toBe('lunar_new_year');
    expect(festivalOn('2027-10-29')).toBe('diwali');
    expect(festivalOn('2028-03-10')).toBeNull();
    expect(festivalOn('2027-06-15')).toBeNull();
  });

  it('moving festivals are dated at least through this year', () => {
    // Fails once content/seasons.json needs the next year's dates.
    expect(datedThrough()).toBeGreaterThanOrEqual(new Date().getFullYear());
  });
});
