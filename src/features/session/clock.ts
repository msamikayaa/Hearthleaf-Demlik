import { SteepFocus } from 'steep-focus';

export type ClockReading = {
  /** Monotonic ms that keep counting during deep sleep. */
  monoMs: number;
  /** Changes on every reboot; -1 when unknown. */
  bootId: number;
  /** False when we had to fall back to a clock that pauses in sleep. */
  trusted: boolean;
};

/**
 * Reads the anti-cheat clock. Wall-clock time (Date.now) is never used for
 * session length, so changing the device time cannot speed a session up.
 */
export function readClock(): ClockReading {
  if (SteepFocus) {
    return {
      monoMs: SteepFocus.elapsedRealtimeMs(),
      bootId: SteepFocus.bootCount(),
      trusted: true,
    };
  }
  // iOS (phase 2) / tests: performance.now is monotonic but pauses in sleep.
  return { monoMs: performance.now(), bootId: -1, trusted: false };
}

export type ElapsedResult =
  { ok: true; elapsedMs: number } | { ok: false; reason: 'rebooted' | 'clock_went_back' };

/** Elapsed time between two readings, refusing readings across a reboot. */
export function elapsedBetween(start: ClockReading, now: ClockReading): ElapsedResult {
  if (start.bootId !== now.bootId) return { ok: false, reason: 'rebooted' };
  const elapsedMs = now.monoMs - start.monoMs;
  if (elapsedMs < 0) return { ok: false, reason: 'clock_went_back' };
  return { ok: true, elapsedMs };
}
