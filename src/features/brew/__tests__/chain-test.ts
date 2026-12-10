import { breakEndReading, chainPlan, newChain, stepChain } from '../chain';

const start = { monoMs: 1_000, bootId: 2, trusted: true };

describe('demlik chain', () => {
  it('keeps rounds between 2 and 4', () => {
    expect(newChain(1, null).rounds).toBe(2);
    expect(newChain(9, 'study').rounds).toBe(4);
    expect(newChain(3, null)).toEqual({ rounds: 3, done: 0, intent: null, breakStart: null });
  });

  it('a completed round starts the break at the planned end of the round', () => {
    const out = stepChain(newChain(3, null), { start, plannedMin: 25 }, 'completed');
    expect(out.chain?.done).toBe(1);
    expect(out.chain?.breakStart?.monoMs).toBe(1_000 + 25 * 60_000);
    expect(out.bonus).toBe(0);
  });

  it('the last round ends the chain with a bonus', () => {
    const chain = { ...newChain(2, null), done: 1 };
    expect(stepChain(chain, { start, plannedMin: 25 }, 'completed')).toEqual({
      chain: null,
      bonus: 10,
      finished: true,
    });
  });

  it('a bitter or poured-out round ends the chain without a bonus', () => {
    for (const r of ['bitter', 'cancelled'] as const) {
      expect(stepChain(newChain(4, null), { start, plannedMin: 25 }, r).chain).toBeNull();
    }
  });

  it('the break ends five minutes after it began', () => {
    expect(breakEndReading(start).monoMs).toBe(1_000 + 5 * 60_000);
  });

  it('plans every remaining notification of the chain', () => {
    expect(chainPlan(600, 2)).toEqual({
      readyAt: [600, 600 + 1800, 600 + 3600],
      breakOverAt: [600 + 300, 600 + 2100],
    });
    expect(chainPlan(60, 0)).toEqual({ readyAt: [60], breakOverAt: [] });
  });
});
