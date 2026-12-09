import type { FocusSignal } from 'steep-focus';

/** Grace period before leaving the app turns the tea bitter. */
export const AWAY_GRACE_MS = 15_000;

export type AwayClassification = 'locked' | 'app_switch' | 'unknown';

export type AwayOutcome = {
  classification: AwayClassification;
  /** How long the app was in the background, in ms. */
  awayMs: number;
  /** True when this absence breaks the session. */
  bitter: boolean;
};

/**
 * Classifies one absence from the app, from the background signal to the
 * moment the user came back.
 *
 * Rules (product: "when in doubt, don't punish"):
 * - Screen already off when the app went to background → locked.
 * - Screen turned off within the grace period after leaving → locked
 *   (the user put the phone down).
 * - Screen on, no screen-off within grace → app_switch.
 * - No background signal at all (no native module) → unknown, never bitter.
 */
export function classifyAway(
  signals: readonly FocusSignal[],
  returnedAtMs: number,
  graceMs: number = AWAY_GRACE_MS,
): AwayOutcome {
  const background = findLast(
    signals,
    (s) =>
      (s.type === 'app_background_screen_on' || s.type === 'app_background_screen_off') &&
      s.atMs <= returnedAtMs,
  );
  if (!background) return { classification: 'unknown', awayMs: 0, bitter: false };

  const awayMs = Math.max(0, returnedAtMs - background.atMs);

  if (background.type === 'app_background_screen_off') {
    return { classification: 'locked', awayMs, bitter: false };
  }

  const screenOffInGrace = signals.some(
    (s) =>
      s.type === 'screen_off' &&
      s.atMs >= background.atMs &&
      s.atMs <= Math.min(returnedAtMs, background.atMs + graceMs),
  );
  if (screenOffInGrace) return { classification: 'locked', awayMs, bitter: false };

  return { classification: 'app_switch', awayMs, bitter: awayMs > graceMs };
}

function findLast<T>(items: readonly T[], predicate: (item: T) => boolean): T | undefined {
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (item !== undefined && predicate(item)) return item;
  }
  return undefined;
}
