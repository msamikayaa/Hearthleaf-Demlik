import type { FocusSignal } from 'steep-focus';

const native = {
  now: 1_000_000,
  boot: 3,
  signals: [] as FocusSignal[],
};

jest.mock('steep-focus', () => ({
  SteepFocus: {
    elapsedRealtimeMs: () => native.now,
    bootCount: () => native.boot,
    isInteractive: () => true,
    isDeviceLocked: () => false,
    getSignals: () => native.signals,
    clearSignals: () => {
      native.signals = [];
    },
  },
}));

// eslint-disable-next-line import/first
import { useBrewStore } from '../brewStore';
// eslint-disable-next-line import/first
import { starterBuildings } from '@/features/town/townOps';

const MIN = 60_000;

function reset() {
  native.now = 1_000_000;
  native.boot = 3;
  native.signals = [];
  useBrewStore.setState({
    active: null,
    checks: null,
    history: [],
    journal: {},
    ordersDone: {},
    lastResult: null,
    resources: { leaves: 0, brick: 0, wood: 0, seed: 0, fabric: 0 },
    bag: [],
    buildings: starterBuildings(),
    storyProgress: {},
    storyRead: {},
    chosenGuest: null,
    beforeBitter: null,
    lastRescueDay: null,
  });
}

describe('brew store (with native signals)', () => {
  beforeEach(reset);

  it('clamps the planned length to 10–180 minutes', () => {
    useBrewStore.getState().start(3);
    expect(useBrewStore.getState().active?.plannedMin).toBe(10);
    reset();
    useBrewStore.getState().start(500);
    expect(useBrewStore.getState().active?.plannedMin).toBe(180);
  });

  it('completes after the planned time on the monotonic clock', () => {
    const s = useBrewStore.getState();
    s.start(25);
    native.now += 24 * MIN;
    expect(useBrewStore.getState().evaluate()).toBeNull();
    native.now += 1 * MIN;
    const rec = useBrewStore.getState().evaluate();
    expect(rec?.result).toBe('completed');
    expect(rec?.minutes).toBe(25);
    expect(useBrewStore.getState().active).toBeNull();
    expect(useBrewStore.getState().lastResult?.id).toBe(rec?.id);
  });

  it('locking the phone for the whole brew still completes it', () => {
    useBrewStore.getState().start(25);
    const t0 = native.now;
    native.signals = [
      { type: 'screen_off', atMs: t0 + 1_000 },
      { type: 'app_background_screen_off', atMs: t0 + 1_010 },
      { type: 'user_present', atMs: t0 + 26 * MIN },
      { type: 'app_foreground', atMs: t0 + 26 * MIN + 50 },
    ];
    native.now = t0 + 26 * MIN + 100;
    expect(useBrewStore.getState().evaluate()?.result).toBe('completed');
  });

  it('turns bitter after 15 s in another app and credits time until leaving', () => {
    useBrewStore.getState().start(50);
    const t0 = native.now;
    native.signals = [
      { type: 'app_background_screen_on', atMs: t0 + 20 * MIN },
      { type: 'app_foreground', atMs: t0 + 20 * MIN + 20_000 },
    ];
    native.now = t0 + 20 * MIN + 20_100;
    const rec = useBrewStore.getState().evaluate();
    expect(rec?.result).toBe('bitter');
    expect(rec?.minutes).toBe(20);
    expect(rec?.blend).toBe('bitter_lesson');
  });

  it('forgives a quick app switch and judges each return only once', () => {
    useBrewStore.getState().start(25);
    const t0 = native.now;
    native.signals = [
      { type: 'app_background_screen_on', atMs: t0 + MIN },
      { type: 'app_foreground', atMs: t0 + MIN + 5_000 },
    ];
    native.now = t0 + MIN + 5_100;
    expect(useBrewStore.getState().evaluate()).toBeNull();
    native.now = t0 + 10 * MIN; // much later, same signals: must not become bitter
    expect(useBrewStore.getState().evaluate()).toBeNull();
    expect(useBrewStore.getState().active).not.toBeNull();
  });

  it('a wall-clock jump does not speed the brew up', () => {
    useBrewStore.getState().start(25);
    const realNow = Date.now;
    Date.now = () => realNow() + 3 * 3_600_000;
    try {
      native.now += 1 * MIN;
      expect(useBrewStore.getState().evaluate()).toBeNull();
    } finally {
      Date.now = realNow;
    }
  });

  it('after a reboot, ends the brew crediting only up to the last checkpoint', () => {
    useBrewStore.getState().start(50);
    native.now += 12 * MIN;
    useBrewStore.getState().evaluate(); // checkpoint at 12 min
    native.boot = 4;
    native.now = 5_000;
    const rec = useBrewStore.getState().evaluate();
    expect(rec?.result).toBe('cancelled');
    expect(rec?.minutes).toBe(12);
  });

  it('cancelling keeps half', () => {
    useBrewStore.getState().start(50);
    native.now += 30 * MIN;
    const rec = useBrewStore.getState().cancel();
    expect(rec?.result).toBe('cancelled');
    expect(rec?.reward.leaves).toBe(6); // floor(12 / 2)
  });

  it('a finished brew pays for the flower bed, which can then be built', () => {
    const s = useBrewStore.getState();
    s.start(25);
    native.now += 25 * MIN;
    useBrewStore.getState().evaluate();
    // 10 base + 10 first of day + 5 new blend (+15 if today's order matched), plus the goal seed.
    const earned = useBrewStore.getState().resources;
    expect(earned.seed).toBeGreaterThanOrEqual(1);
    expect(earned.leaves).toBeGreaterThanOrEqual(25);
    const r = useBrewStore.getState().build({ type: 'flower_bed', x: 0, y: 0, rotation: 0 });
    expect(r.ok).toBe(true);
    expect(useBrewStore.getState().buildings.map((b) => b.type)).toEqual([
      'tea_stove',
      'flower_bed',
    ]);
    expect(useBrewStore.getState().resources.leaves).toBe(earned.leaves - 15);
  });

  it('moving onto the tea stove is refused and changes nothing', () => {
    useBrewStore.setState({ resources: { leaves: 99, brick: 0, wood: 0, seed: 1, fabric: 0 } });
    useBrewStore.getState().build({ type: 'flower_bed', x: 0, y: 0, rotation: 0 });
    const id = useBrewStore.getState().buildings[1]!.id;
    const before = useBrewStore.getState().buildings;
    expect(useBrewStore.getState().moveBuilding(id, { x: 5, y: 5, rotation: 0 })).toEqual({
      ok: false,
      error: 'overlap',
    });
    expect(useBrewStore.getState().buildings).toBe(before);
  });

  it('marks pages read, never past what is unlocked', () => {
    useBrewStore.setState({ storyProgress: { mira: 2 } });
    useBrewStore.getState().markRead('mira', 0);
    expect(useBrewStore.getState().storyRead).toEqual({ mira: 1 });
    useBrewStore.getState().markRead('mira', 7);
    expect(useBrewStore.getState().storyRead).toEqual({ mira: 2 });
    useBrewStore.getState().chooseGuest('tomas');
    expect(useBrewStore.getState().chosenGuest).toBe('tomas');
  });

  it('a phone call rescue undoes the bitter result once a day and the brew continues', () => {
    useBrewStore.getState().start(50);
    const t0 = native.now;
    native.signals = [
      { type: 'app_background_screen_on', atMs: t0 + 20 * MIN },
      { type: 'app_foreground', atMs: t0 + 20 * MIN + 60_000 },
    ];
    native.now = t0 + 20 * MIN + 60_100;
    expect(useBrewStore.getState().evaluate()?.result).toBe('bitter');
    const historyBefore = useBrewStore.getState().history.length;

    expect(useBrewStore.getState().rescueCall()).toBe(true);
    const st = useBrewStore.getState();
    expect(st.active).not.toBeNull();
    expect(st.lastResult).toBeNull();
    expect(st.history.length).toBe(historyBefore - 1);
    // The same return is not judged again.
    native.now += MIN;
    expect(useBrewStore.getState().evaluate()).toBeNull();
    // Finishes normally later.
    native.now = t0 + 50 * MIN;
    expect(useBrewStore.getState().evaluate()?.result).toBe('completed');

    // Second bitter brew the same day: no more rescue.
    useBrewStore.getState().start(25);
    const t1 = native.now;
    native.signals = [
      { type: 'app_background_screen_on', atMs: t1 + MIN },
      { type: 'app_foreground', atMs: t1 + MIN + 30_000 },
    ];
    native.now = t1 + MIN + 30_100;
    expect(useBrewStore.getState().evaluate()?.result).toBe('bitter');
    expect(useBrewStore.getState().rescueCall()).toBe(false);
  });

  it('delete my data resets everything to a fresh village', () => {
    useBrewStore.setState({
      resources: { leaves: 50, brick: 1, wood: 1, seed: 1, fabric: 1 },
      storyProgress: { mira: 3 },
      journal: { first_pour: { count: 1, firstDay: '2026-12-01' } },
    });
    useBrewStore.getState().resetAll();
    const st = useBrewStore.getState();
    expect(st.resources.leaves).toBe(0);
    expect(st.storyProgress).toEqual({});
    expect(st.journal).toEqual({});
    expect(st.buildings.map((b) => b.type)).toEqual(['tea_stove']);
  });
});
