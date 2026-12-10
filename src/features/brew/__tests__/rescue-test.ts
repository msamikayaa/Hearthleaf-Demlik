import { canRescue } from '../rescue';
import type { BrewRecord } from '../settle';

const base = {
  result: 'bitter',
  away: { classification: 'app_switch', awayMs: 30_000, bitter: true },
} as unknown as BrewRecord;

describe('call rescue', () => {
  it('is offered for a bitter app switch once per day', () => {
    expect(canRescue(base, null, '2026-12-10')).toBe(true);
    expect(canRescue(base, '2026-12-10', '2026-12-10')).toBe(false);
    expect(canRescue(base, '2026-12-09', '2026-12-10')).toBe(true);
  });

  it('is not offered for other results', () => {
    expect(canRescue({ ...base, result: 'completed' }, null, 'd')).toBe(false);
    expect(canRescue({ ...base, away: undefined }, null, 'd')).toBe(false);
    expect(canRescue(null, null, 'd')).toBe(false);
  });
});
