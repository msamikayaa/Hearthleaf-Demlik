import type { FocusSignal } from 'steep-focus';

import { AWAY_GRACE_MS, classifyAway } from '../away';

const sig = (type: FocusSignal['type'], atMs: number): FocusSignal => ({ type, atMs });

describe('classifyAway', () => {
  it('returns unknown and never bitter without native signals', () => {
    expect(classifyAway([], 100_000)).toEqual({
      classification: 'unknown',
      awayMs: 0,
      bitter: false,
    });
  });

  it('treats leaving with the screen already off as a lock, however long', () => {
    const out = classifyAway(
      [sig('screen_off', 1_000), sig('app_background_screen_off', 1_005)],
      1_005 + 25 * 60_000,
    );
    expect(out.classification).toBe('locked');
    expect(out.bitter).toBe(false);
    expect(out.awayMs).toBe(25 * 60_000);
  });

  it('is an app switch but not bitter when back within the grace period', () => {
    const out = classifyAway([sig('app_background_screen_on', 0)], AWAY_GRACE_MS);
    expect(out).toEqual({ classification: 'app_switch', awayMs: AWAY_GRACE_MS, bitter: false });
  });

  it('turns bitter after the grace period in another app', () => {
    const out = classifyAway([sig('app_background_screen_on', 0)], AWAY_GRACE_MS + 1);
    expect(out.classification).toBe('app_switch');
    expect(out.bitter).toBe(true);
  });

  it('forgives putting the phone down within the grace period', () => {
    const out = classifyAway(
      [sig('app_background_screen_on', 0), sig('screen_off', 10_000)],
      30 * 60_000,
    );
    expect(out.classification).toBe('locked');
    expect(out.bitter).toBe(false);
  });

  it('does not forgive a screen-off that came after the grace period', () => {
    const out = classifyAway(
      [sig('app_background_screen_on', 0), sig('screen_off', AWAY_GRACE_MS + 1)],
      30 * 60_000,
    );
    expect(out.bitter).toBe(true);
  });

  it('uses the most recent background before the return', () => {
    const out = classifyAway(
      [
        sig('app_background_screen_on', 0),
        sig('app_foreground', 5_000),
        sig('app_background_screen_off', 6_000),
      ],
      100_000,
    );
    expect(out.classification).toBe('locked');
    expect(out.awayMs).toBe(94_000);
  });

  it('ignores signals recorded after the return moment', () => {
    const out = classifyAway(
      [sig('app_background_screen_on', 0), sig('app_background_screen_off', 50_000)],
      20_000,
    );
    expect(out.classification).toBe('app_switch');
    expect(out.bitter).toBe(true);
  });
});
