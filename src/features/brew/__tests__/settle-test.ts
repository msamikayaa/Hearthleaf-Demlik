import { mulberry32 } from '@/features/town/stress/layout';
import { orderForDay } from '../orders';
import { INITIAL_BREW_STATE, settleBrew, type BrewState } from '../settle';

const START = new Date(2026, 11, 9, 9, 0, 0); // 9 Dec, morning, winter

function withActive(state: BrewState, plannedMin = 25, startedAt = START): BrewState {
  return {
    ...state,
    active: {
      id: `b-${state.history.length}`,
      plannedMin,
      start: { monoMs: 0, bootId: 1, trusted: true },
      startedAt: startedAt.toISOString(),
    },
  };
}

const min = (m: number) => m * 60_000;

describe('settleBrew', () => {
  it('does nothing without an active brew', () => {
    const out = settleBrew(INITIAL_BREW_STATE, {
      result: 'completed',
      elapsedMs: min(25),
      now: START,
    });
    expect(out.record).toBeNull();
    expect(out.state).toBe(INITIAL_BREW_STATE);
  });

  it('first ever brew: First Pour, daily + new blend bonus, bag + goal material', () => {
    const out = settleBrew(withActive(INITIAL_BREW_STATE), {
      result: 'completed',
      elapsedMs: min(25),
      now: START,
      rand: mulberry32(1),
    });
    const rec = out.record!;
    expect(rec.blend).toBe('first_pour');
    expect(rec.newBlend).toBe(true);
    expect(rec.reward.breakdown).toMatchObject({ base: 10, daily: 10, blend: 5 });
    expect(rec.materials).toHaveLength(2);
    // The goal material is the flower bed's seed (next building to unlock).
    expect(rec.goal).toBe('seed');
    expect(rec.materials).toContain('seed');
    expect(out.state.active).toBeNull();
    expect(out.state.journal.first_pour).toEqual({ count: 1, firstDay: '2026-12-09' });
    expect(out.state.resources.leaves).toBe(rec.reward.leaves);
  });

  it('gives the goal material only on the first completed brew of the day', () => {
    const first = settleBrew(withActive(INITIAL_BREW_STATE), {
      result: 'completed',
      elapsedMs: min(10),
      now: START,
    });
    const second = settleBrew(withActive(first.state), {
      result: 'completed',
      elapsedMs: min(10),
      now: START,
    });
    expect(first.record!.goal).toBe('seed');
    expect(second.record!.goal).toBeNull();
  });

  it('a completed brew opens the next page of the active guest', () => {
    const out = settleBrew(withActive(INITIAL_BREW_STATE), {
      result: 'completed',
      elapsedMs: min(25),
      now: START,
    });
    expect(out.record!.page).toEqual({ guest: 'mira', index: 0 });
    expect(out.state.storyProgress).toEqual({ mira: 1 });
  });

  it('bitter or poured-out brews open no page', () => {
    const out = settleBrew(withActive(INITIAL_BREW_STATE), {
      result: 'bitter',
      elapsedMs: min(25),
      now: START,
    });
    expect(out.record!.page).toBeNull();
    expect(out.state.storyProgress).toEqual({});
  });

  it('gives one extra material once every story is finished', () => {
    const done = { ...INITIAL_BREW_STATE, storyProgress: { mira: 12 } };
    const before = settleBrew(withActive(INITIAL_BREW_STATE), {
      result: 'completed',
      elapsedMs: min(25),
      now: START,
    });
    const after = settleBrew(withActive(done), {
      result: 'completed',
      elapsedMs: min(25),
      now: START,
    });
    expect(after.record!.storyBonus).toBe(true);
    expect(after.record!.page).toBeNull();
    expect(after.record!.materials).toHaveLength(before.record!.materials.length + 1);
  });

  it('the first full brew on a festival day gets one extra material', () => {
    const xmas = new Date(2026, 11, 25, 10, 0, 0);
    const normal = settleBrew(withActive(INITIAL_BREW_STATE), {
      result: 'completed',
      elapsedMs: min(25),
      now: START,
    });
    const fest = settleBrew(withActive(INITIAL_BREW_STATE, 25, xmas), {
      result: 'completed',
      elapsedMs: min(25),
      now: xmas,
    });
    expect(normal.record!.festival).toBeNull();
    expect(fest.record!.festival).toBe('christmas');
    expect(fest.record!.materials).toHaveLength(normal.record!.materials.length + 1);
    const second = settleBrew(withActive(fest.state, 25, xmas), {
      result: 'completed',
      elapsedMs: min(25),
      now: xmas,
    });
    expect(second.record!.festival).toBeNull();
  });

  it('caps credited minutes at the planned length', () => {
    const out = settleBrew(withActive(INITIAL_BREW_STATE, 25), {
      result: 'completed',
      elapsedMs: min(300),
      now: START,
    });
    expect(out.record!.minutes).toBe(25);
  });

  it('gives the daily bonus only once per game day', () => {
    let s = settleBrew(withActive(INITIAL_BREW_STATE), {
      result: 'completed',
      elapsedMs: min(25),
      now: START,
    }).state;
    const second = settleBrew(withActive(s), {
      result: 'completed',
      elapsedMs: min(25),
      now: START,
    });
    expect(second.record!.reward.breakdown.daily).toBe(0);
    expect(second.record!.blend).toBe('dawn_white');
    s = second.state;
    const third = settleBrew(withActive(s), {
      result: 'completed',
      elapsedMs: min(25),
      now: START,
    });
    expect(third.record!.newBlend).toBe(false);
    expect(third.state.journal.dawn_white?.count).toBe(2);
  });

  it('bitter brew keeps half, records Bitter Lesson, no bonuses', () => {
    const out = settleBrew(withActive(INITIAL_BREW_STATE, 50), {
      result: 'bitter',
      elapsedMs: min(40),
      now: START,
    });
    expect(out.record!.blend).toBe('bitter_lesson');
    expect(out.record!.reward.leaves).toBe(8); // floor(16 / 2)
    expect(out.record!.reward.breakdown.daily).toBe(0);
  });

  it('drops cancellations under one minute without a record', () => {
    const out = settleBrew(withActive(INITIAL_BREW_STATE), {
      result: 'cancelled',
      elapsedMs: 30_000,
      now: START,
    });
    expect(out.record).toBeNull();
    expect(out.state.active).toBeNull();
    expect(out.state.history).toHaveLength(0);
  });

  it('fulfils the day order once', () => {
    const day = '2026-12-09';
    const order = orderForDay(day, 0);
    const hour = order.dayPart === 'afternoon' ? 13 : order.dayPart === 'evening' ? 18 : 9;
    const start = new Date(2026, 11, 9, hour, 0, 0);
    let s = settleBrew(withActive(INITIAL_BREW_STATE, 25, start), {
      result: 'completed',
      elapsedMs: min(25),
      now: start,
    }).state;
    const out = settleBrew(withActive(s, 75, start), {
      result: 'completed',
      elapsedMs: min(75),
      now: start,
    });
    expect(out.record!.orderFulfilled).toBe(true);
    expect(out.state.ordersDone[day]).toBe(true);
    s = out.state;
    const again = settleBrew(withActive(s, 75, start), {
      result: 'completed',
      elapsedMs: min(75),
      now: start,
    });
    expect(again.record!.orderFulfilled).toBe(false);
  });
});
