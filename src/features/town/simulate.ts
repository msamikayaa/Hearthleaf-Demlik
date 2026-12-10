import { mulberry32 } from './stress/layout';
import { INITIAL_BREW_STATE, settleBrew, type BrewState } from '@/features/brew/settle';
import { nextToBuild } from './catalog';
import { findFreeSpot } from './placement';
import { build } from './townOps';

/** A player profile: completed brews per day as [hour, minutes]. */
export type Profile = { name: string; brews: readonly (readonly [number, number])[] };

export const PROFILES: readonly Profile[] = [
  { name: 'light', brews: [[9, 25]] },
  {
    name: 'regular',
    brews: [
      [9, 25],
      [15, 25],
    ],
  },
  {
    name: 'heavy',
    brews: [
      [9, 90],
      [20, 25],
    ],
  },
];

export type DayLog = { day: number; built: string[]; leaves: number; buildings: number };

/**
 * Plays `days` days with the real reward and build rules and builds the next
 * building whenever it is affordable. Backs the PLAN section 8 table.
 */
export function simulate(profile: Profile, days: number, start = new Date(2026, 0, 5)): DayLog[] {
  const rand = mulberry32(7);
  let state: BrewState = { ...INITIAL_BREW_STATE, installSeed: 1 };
  const logs: DayLog[] = [];
  for (let d = 1; d <= days; d++) {
    for (const [hour, minutes] of profile.brews) {
      const at = new Date(start.getFullYear(), start.getMonth(), start.getDate() + d, hour, 0);
      state = {
        ...state,
        active: {
          id: `sim-${d}-${hour}`,
          plannedMin: minutes,
          start: { monoMs: 0, bootId: 1, trusted: true },
          startedAt: at.toISOString(),
        },
      };
      state = settleBrew(state, {
        result: 'completed',
        elapsedMs: minutes * 60_000,
        now: new Date(at.getTime() + minutes * 60_000),
        rand,
      }).state;
    }
    const built: string[] = [];
    for (;;) {
      const next = nextToBuild(state.buildings.map((b) => b.type));
      if (!next) break;
      const spot = findFreeSpot(state.buildings, next.type);
      if (!spot) break;
      const r = build(state, spot, `${next.type}-sim`);
      if (!r.ok) break;
      state = { ...state, ...r.town };
      built.push(next.type);
    }
    logs.push({ day: d, built, leaves: state.resources.leaves, buildings: state.buildings.length });
  }
  return logs;
}
