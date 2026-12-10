import type { BrewRecord } from '../settle';
import { computeStats, lastSevenDays } from '../stats';

const rec = (day: string, minutes: number, result: BrewRecord['result'] = 'completed') =>
  ({ day, minutes, result }) as BrewRecord;

const NOW = new Date(2026, 11, 9, 12);

describe('computeStats', () => {
  it('is empty with no history', () => {
    expect(computeStats([], NOW)).toEqual({
      todayMinutes: 0,
      weekMinutes: 0,
      currentStreak: 0,
      bestStreak: 0,
      completedCount: 0,
    });
  });

  it('sums today and the last 7 days, including bitter minutes', () => {
    const s = computeStats(
      [
        rec('2026-12-09', 25),
        rec('2026-12-09', 10, 'bitter'),
        rec('2026-12-03', 50),
        rec('2026-12-02', 90),
      ],
      NOW,
    );
    expect(s.todayMinutes).toBe(35);
    expect(s.weekMinutes).toBe(85);
  });

  it("keeps yesterday's streak alive today and tracks the best run", () => {
    const s = computeStats(
      [
        rec('2026-12-08', 25),
        rec('2026-12-07', 25),
        rec('2026-12-01', 25),
        rec('2026-11-30', 25),
        rec('2026-11-29', 25),
        rec('2026-11-28', 25),
      ],
      NOW,
    );
    expect(s.currentStreak).toBe(2);
    expect(s.bestStreak).toBe(4);
  });

  it('breaks the streak after a missed day and ignores bitter days', () => {
    const s = computeStats([rec('2026-12-07', 25), rec('2026-12-08', 25, 'bitter')], NOW);
    expect(s.currentStreak).toBe(0);
    expect(s.bestStreak).toBe(1);
  });
});

describe('lastSevenDays', () => {
  it('returns seven game days ending today, summing minutes per day', () => {
    const bars = lastSevenDays(
      [
        rec('2026-12-09', 25),
        rec('2026-12-09', 10, 'bitter'),
        rec('2026-12-03', 50),
        rec('2026-12-02', 99),
      ],
      NOW,
    );
    expect(bars.map((b) => b.day)).toEqual([
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
    ]);
    expect(bars[6]).toEqual({ day: '2026-12-09', minutes: 35, completed: true });
    expect(bars[0]!.minutes).toBe(50);
  });

  it('treats 01:00 as part of the previous game day', () => {
    const bars = lastSevenDays([], new Date(2026, 11, 10, 1));
    expect(bars[6]!.day).toBe('2026-12-09');
  });
});
