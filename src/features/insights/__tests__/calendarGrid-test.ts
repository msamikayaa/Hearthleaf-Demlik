import type { BrewRecord } from '@/features/brew/settle';
import { intensity, monthGrid } from '../calendarGrid';

const rec = (day: string, minutes: number, result: BrewRecord['result'] = 'completed') =>
  ({ day, minutes, result }) as BrewRecord;

describe('month calendar', () => {
  it('starts weeks on Monday and pads with null', () => {
    // December 2026 starts on a Tuesday and has 31 days.
    const weeks = monthGrid([], 2026, 11);
    expect(weeks[0]![0]).toBeNull();
    expect(weeks[0]![1]!.day).toBe('2026-12-01');
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });

  it('sums minutes per game day', () => {
    const weeks = monthGrid(
      [rec('2026-12-10', 25), rec('2026-12-10', 5, 'bitter'), rec('2026-11-30', 99)],
      2026,
      11,
    );
    const ten = weeks.flat().find((c) => c?.day === '2026-12-10');
    expect(ten).toEqual({ day: '2026-12-10', date: 10, minutes: 30, completed: true });
  });

  it('buckets intensity', () => {
    expect([0, 10, 25, 60, 120].map(intensity)).toEqual([0, 1, 2, 3, 4]);
  });
});
