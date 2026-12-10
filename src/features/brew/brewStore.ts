import { SteepFocus, type FocusSignal } from 'steep-focus';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { classifyAway, type AwayOutcome } from '@/features/session/away';
import { elapsedBetween, readClock } from '@/features/session/clock';
import { track, minutesBucket } from '@/lib/analytics';
import { zustandStorage } from '@/lib/storage/mmkv';
import {
  build as buildOp,
  move as moveOp,
  upgrade as upgradeOp,
  starterBuildings,
  type OpResult,
  type Town,
} from '@/features/town/townOps';
import type { Placement, Rotation } from '@/features/town/placement';
import type { GuestId } from './orders';
import type { IntentId } from './intents';
import { gameDayKey } from './calendar';
import { canRescue } from './rescue';
import { awardBadges } from '@/features/insights/badges';
import {
  INITIAL_BREW_STATE,
  settleBrew,
  type ActiveBrew,
  type BrewRecord,
  type BrewState,
} from './settle';
import type { ClockReading } from '@/features/session/clock';
import { CHAIN_BREAK_MIN, CHAIN_ROUND_MIN, breakEndReading, newChain } from './chain';

export const MIN_BREW_MINUTES = 10;
export const MAX_BREW_MINUTES = 180;

type Checks = {
  /** Last monotonic reading saved while brewing (for reboot recovery). */
  checkpointMs: number;
  /** Foreground signal already judged, so a return is evaluated once. */
  judgedForegroundMs: number;
};

/** State just before a brew turned bitter, so a phone call can be undone. */
type BeforeBitter = { state: BrewState; checks: Checks };

type BrewStore = BrewState & {
  checks: Checks | null;
  lastResult: BrewRecord | null;
  beforeBitter: BeforeBitter | null;
  lastRescueDay: string | null;
  /** Undo a bitter result caused by a call; the brew continues. */
  rescueCall: () => boolean;
  /** Erase every saved brew, building and story (Settings > Delete my data). */
  resetAll: () => void;
  start: (plannedMin: number, intent?: IntentId | null) => void;
  /** Gece demi: a quiet wind-down brew before sleep. */
  startNight: (plannedMin: number) => void;
  /** Demlik chain: `rounds` × 25 min with 5-minute breaks. */
  startChain: (rounds: number, intent?: IntentId | null) => void;
  /** Start the next chain round now instead of waiting for the break to end. */
  skipBreak: () => void;
  /** Stop the chain during a break (finished rounds are kept). */
  endChain: () => void;
  /** Remaining ms of a running chain break (0 when none). */
  breakRemainingMs: () => number;
  /** Call on every tick and when the app returns to the foreground. */
  evaluate: () => BrewRecord | null;
  cancel: () => BrewRecord | null;
  dismissResult: () => void;
  /** Remaining ms of the active brew (0 when none). */
  remainingMs: () => number;
  build: (p: Placement) => OpResult;
  moveBuilding: (id: string, p: { x: number; y: number; rotation: Rotation }) => OpResult;
  upgradeBuilding: (id: string) => OpResult;
  chooseGuest: (g: GuestId | null) => void;
  markRead: (g: GuestId, index: number) => void;
};

function pickState(s: BrewState): BrewState {
  const out = {} as Record<string, unknown>;
  for (const k of Object.keys(INITIAL_BREW_STATE)) out[k] = s[k as keyof BrewState];
  return out as BrewState;
}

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
        const before = get();
        const out = settleBrew(before, { result, elapsedMs, now: new Date(), away });
        set({
          ...out.state,
          checks: null,
          lastResult: out.record,
          beforeBitter:
            result === 'bitter' && before.checks
              ? { state: pickState(before), checks: before.checks }
              : null,
        });
        if (out.record) {
          track({
            name: 'session_result',
            props: { result, minutes_bucket: minutesBucket(out.record.minutes) },
          });
        }
        return out.record;
      };

      const applyTown = (r: OpResult): OpResult => {
        if (!r.ok) return r;
        set({ resources: r.town.resources, buildings: r.town.buildings });
        const now = new Date();
        const award = awardBadges(pickState(get()), now, gameDayKey(now));
        if (award.newly.length > 0) set({ badges: award.badges });
        return r;
      };
      const town = (): Town => ({ resources: get().resources, buildings: get().buildings });

      const begin = (
        plannedMin: number,
        fields: Pick<ActiveBrew, 'intent' | 'mode' | 'chainRound'>,
        start: ClockReading = readClock(),
        startedAt: Date = new Date(),
      ) => {
        const minutes = Math.min(
          MAX_BREW_MINUTES,
          Math.max(MIN_BREW_MINUTES, Math.round(plannedMin)),
        );
        set({
          active: {
            id: newId(),
            plannedMin: minutes,
            ...fields,
            start,
            startedAt: startedAt.toISOString(),
          },
          checks: { checkpointMs: start.monoMs, judgedForegroundMs: start.monoMs },
        });
        track({ name: 'session_started', props: { planned_min: minutes } });
      };

      /** Starts the next chain round; `late` ms after the break should have ended. */
      const nextRound = (start: ClockReading, late: number) => {
        const chain = get().chain;
        if (!chain) return;
        set({ chain: { ...chain, breakStart: null } });
        begin(
          CHAIN_ROUND_MIN,
          { intent: chain.intent, mode: 'focus', chainRound: chain.done + 1 },
          start,
          new Date(Date.now() - late),
        );
      };

      return {
        ...INITIAL_BREW_STATE,
        installSeed: Math.floor(Math.random() * 2 ** 31),
        checks: null,
        lastResult: null,
        beforeBitter: null,
        lastRescueDay: null,

        rescueCall: () => {
          const { lastResult, beforeBitter, lastRescueDay } = get();
          const today = gameDayKey(new Date());
          if (!beforeBitter || !canRescue(lastResult, lastRescueDay, today)) return false;
          set({
            ...beforeBitter.state,
            checks: beforeBitter.checks,
            lastResult: null,
            beforeBitter: null,
            lastRescueDay: today,
          });
          return true;
        },

        resetAll: () =>
          set({
            ...INITIAL_BREW_STATE,
            buildings: starterBuildings(),
            installSeed: Math.floor(Math.random() * 2 ** 31),
            checks: null,
            lastResult: null,
            beforeBitter: null,
            lastRescueDay: null,
          }),

        start: (plannedMin, intent = null) => {
          set({ chain: null, lastResult: null });
          begin(plannedMin, { intent, mode: 'focus', chainRound: null });
        },

        startNight: (plannedMin) => {
          set({ chain: null, lastResult: null });
          begin(plannedMin, { intent: null, mode: 'night', chainRound: null });
        },

        startChain: (rounds, intent = null) => {
          set({ chain: newChain(rounds, intent), lastResult: null });
          begin(CHAIN_ROUND_MIN, { intent, mode: 'focus', chainRound: 1 });
        },

        skipBreak: () => {
          if (get().active || !get().chain?.breakStart) return;
          nextRound(readClock(), 0);
        },

        endChain: () => {
          if (!get().active) set({ chain: null });
        },

        breakRemainingMs: () => {
          const { active, chain } = get();
          if (active || !chain?.breakStart) return 0;
          const el = elapsedBetween(chain.breakStart, readClock());
          if (!el.ok) return 0;
          return Math.max(0, CHAIN_BREAK_MIN * 60_000 - el.elapsedMs);
        },

        evaluate: () => {
          const { chain } = get();
          if (!get().active && chain?.breakStart) {
            const el = elapsedBetween(chain.breakStart, readClock());
            if (!el.ok) {
              set({ chain: null });
              return null;
            }
            const breakMs = CHAIN_BREAK_MIN * 60_000;
            if (el.elapsedMs < breakMs) return null;
            // The next round began when the break ended, even if the app was asleep.
            nextRound(breakEndReading(chain.breakStart), el.elapsedMs - breakMs);
          }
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

        build: (p) => {
          const r = applyTown(buildOp(town(), p, `${p.type}-${newId()}`));
          if (r.ok) track({ name: 'building_built', props: { type: p.type } });
          return r;
        },
        moveBuilding: (id, p) => applyTown(moveOp(town(), id, p)),
        upgradeBuilding: (id) => applyTown(upgradeOp(town(), id)),
        chooseGuest: (g) => set({ chosenGuest: g }),
        markRead: (g, index) => {
          const read = get().storyRead;
          const unlocked = get().storyProgress[g] ?? 0;
          const next = Math.min(unlocked, Math.max(read[g] ?? 0, index + 1));
          if (next !== (read[g] ?? 0)) set({ storyRead: { ...read, [g]: next } });
        },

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
      version: 5,
      // v1 (0.2.x) had no village; v2 (0.3.x) had no stories.
      migrate: (persisted, version) => {
        let p = (persisted ?? {}) as Partial<BrewState>;
        if (version < 2 && !p.buildings) p = { ...p, buildings: starterBuildings() };
        if (version < 3) p = { storyProgress: {}, storyRead: {}, chosenGuest: null, ...p };
        if (version < 4) p = { badges: {}, ...p };
        if (version < 5) p = { chain: null, ...p };
        return p;
      },
      storage: createJSONStorage(() => zustandStorage),
      partialize: (s) => ({
        active: s.active,
        history: s.history,
        resources: s.resources,
        bag: s.bag,
        journal: s.journal,
        ordersDone: s.ordersDone,
        installSeed: s.installSeed,
        buildings: s.buildings,
        storyProgress: s.storyProgress,
        storyRead: s.storyRead,
        chosenGuest: s.chosenGuest,
        badges: s.badges,
        chain: s.chain,
        checks: s.checks,
        lastResult: s.lastResult,
        beforeBitter: s.beforeBitter,
        lastRescueDay: s.lastRescueDay,
      }),
    },
  ),
);
