import { minutesByIntent } from '../intents';
import type { BrewRecord } from '../settle';

const rec = (day: string, minutes: number, intent: BrewRecord['intent']) =>
  ({ day, minutes, intent, result: 'completed' }) as BrewRecord;

describe('minutes by intention', () => {
  it('sums the last 30 days per intention, largest first, untagged as null', () => {
    const out = minutesByIntent(
      [
        rec('2026-12-10', 25, 'study'),
        rec('2026-12-09', 50, 'study'),
        rec('2026-12-08', 30, 'read'),
        rec('2026-12-07', 10, null),
        rec('2026-10-01', 500, 'work'),
      ],
      new Date(2026, 11, 10, 12),
    );
    expect(out).toEqual([
      { intent: 'study', minutes: 75 },
      { intent: 'read', minutes: 30 },
      { intent: null, minutes: 10 },
    ]);
  });
});
