import { dayPartOf, daysBetween, gameDayKey, seasonOf } from '../calendar';

const at = (y: number, mo: number, d: number, h = 12) => new Date(y, mo - 1, d, h, 0, 0);

describe('calendar', () => {
  it('rolls the game day over at 04:00', () => {
    expect(gameDayKey(at(2026, 12, 9, 3))).toBe('2026-12-08');
    expect(gameDayKey(at(2026, 12, 9, 4))).toBe('2026-12-09');
    expect(gameDayKey(at(2027, 1, 1, 1))).toBe('2026-12-31');
  });

  it.each([
    [5, 'morning'],
    [11, 'morning'],
    [12, 'afternoon'],
    [17, 'evening'],
    [22, 'night'],
    [2, 'night'],
  ] as const)('%i:00 is %s', (h, part) => {
    expect(dayPartOf(at(2026, 6, 1, h))).toBe(part);
  });

  it('maps months to seasons and flips them in the south', () => {
    expect(seasonOf(at(2026, 12, 9))).toBe('winter');
    expect(seasonOf(at(2026, 4, 1))).toBe('spring');
    expect(seasonOf(at(2026, 7, 1))).toBe('summer');
    expect(seasonOf(at(2026, 10, 1))).toBe('autumn');
    expect(seasonOf(at(2026, 12, 9), true)).toBe('summer');
  });

  it('counts days between keys across months and DST', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-12-09', '2026-12-09')).toBe(0);
  });
});
