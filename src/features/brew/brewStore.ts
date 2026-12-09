import { SteepFocus, type FocusSignal } from 'steep-focus';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { classifyAway, type AwayOutcome } from '@/features/session/away';
import { elapsedBetween, readClock } from '@/features/session/clock';
import { track, minutesBucket } from '@/lib/analytics';
import { zustandStorage } from '@/lib/storage/mmkv';
import { INITIAL_BREW_STATE, settleBrew, type BrewRecord, type BrewState } from './settle';

export const MIN_BREW_MINUTES = 10;
export const MAX_BREW_MINUTES = 180;

type Checks = {
  /** Last monotonic reading saved while brewing (for reboot recovery). */
  checkpointMs: number;
  /** Foreground signal already judged, so a return is evaluated once. */
  judgedForegroundMs: number;
};

type BrewStore = BrewState & {
  checks: Checks | null;
  lastResult: BrewRecord | null;
  start: (plannedMin: number) => void;
  /** Call on every tick and when the app returns to the foreground. */
  evaluate: () => BrewRecord | null;
  cancel: () => BrewRecord | null;
  dismissResult: () => void;
  /** Remaining ms of the active brew (0 when none). */
  remainingMs: () => number;
};

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function signalsSince(startMs: number): FocusSignal[] {
  return (SteepFocus?.getSignals() ?? []).filter((s) => s.atMs >= startMs);
}

export const useBrewStore = create<BrewStore>()(
  persist(
    (set, get) => {
      const finish = (
        result: BrewRecord['result'],
        elapsedMs: number,
        away?: AwayOutcome,
      ): BrewRecord | null => {
        const out = settleBrew(get(), { result, elapsedMs, now: new Date(), away });
        set({ ...out.state, checks: null, lastResult: out.record });
        if (out.record) {
          track({
            name: 'session_result',
            props: { result, minutes_bucket: minutesBucket(out.record.minutes) },
          });
        }
        return out.record;
      };

      return {
        ...INITIAL_BREW_STATE,
        installSeed: Math.floor(Math.random() * 2 ** 31),
        checks: null,
        lastResult: null,

        start: (plannedMin) => {
          const minutes = Math.min(
            MAX_BREW_MINUTES,
            Math.max(MIN_BREW_MINUTES, Math.round(plannedMin)),
          );
          const start = readClock();
          set({
            active: {
              id: newId(),
              plannedMin: minutes,
              start,
              startedAt: new Date().toISOString(),
            },
            checks: { checkpointMs: start.monoMs, judgedForegroundMs: start.monoMs },
            lastResult: null,
          });
          track({ name: 'session_started', props: { planned_min: minutes } });
        },

        evaluate: () => {
          const { active, checks } = get();
          if (!active || !checks) return null;
          const now = readClock();
          const el = elapsedBetween(active.start, now);
          if (!el.ok) {
            // Rebooted: trust time only up to the last checkpoint.
            return finish('cancelled', checks.checkpointMs - active.start.monoMs);
          }

          const signals = signalsSince(active.start.monoMs);
          let lastFg: FocusSignal | undefined;
          for (const s of signals) if (s.type === 'app_foreground') lastFg = s;
          if (lastFg && lastFg.atMs > checks.judgedForegroundMs) {
            const away = classifyAway(signals, lastFg.atMs);
            set({ checks: { ...checks, judgedForegroundMs: lastFg.atMs } });
            track({ name: 'lock_classification', props: { result: away.classification } });
            if (away.bitter) {
              const leftAt = lastFg.atMs - away.awayMs;
              return finish('bitter', leftAt - active.start.monoMs, away);
            }
          }

          if (el.elapsedMs >= active.plannedMin * 60_000) {
            return finish('completed', el.elapsedMs);
          }
          set({ checks: { ...(get().checks ?? checks), checkpointMs: now.monoMs } });
          return null;
        },

        cancel: () => {
          const { active } = get();
          if (!active) return null;
          const el = elapsedBetween(active.start, readClock());
          return finish('cancelled', el.ok ? el.elapsedMs : 0);
        },

        dismissResult: () => set({ lastResult: null }),

        remainingMs: () => {
          const { active } = get();
          if (!active) return 0;
          const el = elapsedBetween(active.start, readClock());
          if (!el.ok) return 0;
          return Math.max(0, active.plannedMin * 60_000 - el.elapsedMs);
        },
      };
    },
    {
      name: 'brew',
      version: 1,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (s) => ({
        active: s.active,
        history: s.history,
        resources: s.resources,
        bag: s.bag,
        journal: s.journal,
        ordersDone: s.ordersDone,
        installSeed: s.installSeed,
        checks: s.checks,
        lastResult: s.lastResult,
      }),
    },
  ),
);
