import type { BrewState } from '@/features/brew/settle';
import { computeStats } from '@/features/brew/stats';
import { CATALOG, MAX_LEVEL } from '@/features/town/catalog';
import { PAGES_PER_GUEST } from '@/features/stories/progress';

export const BADGES = [
  'first_brew',
  'ten_brews',
  'fifty_brews',
  'one_hour',
  'ten_hours',
  'fifty_hours',
  'streak_3',
  'streak_7',
  'streak_30',
  'long_brew',
  'early_bird',
  'night_owl',
  'village_4',
  'village_all',
  'full_grown',
  'story_done',
  'blends_12',
  'orders_10',
  'festival',
  'moonlit',
  'chain_4',
] as const;
export type BadgeId = (typeof BADGES)[number];
export type EarnedBadges = Partial<Record<BadgeId, string>>;

/** Which badges the state qualifies for right now (pure; history-based). */
export function qualifyingBadges(state: BrewState, now: Date): Set<BadgeId> {
  const done = state.history.filter((h) => h.result === 'completed');
  const stats = computeStats(state.history, now);
  const totalMin = state.history.reduce((n, h) => n + h.minutes, 0);
  const hourOf = (h: (typeof done)[number]) => new Date(h.startedAt).getHours();
  const out = new Set<BadgeId>();
  const add = (id: BadgeId, ok: boolean) => ok && out.add(id);
  add('first_brew', done.length >= 1);
  add('ten_brews', done.length >= 10);
  add('fifty_brews', done.length >= 50);
  add('one_hour', totalMin >= 60);
  add('ten_hours', totalMin >= 600);
  add('fifty_hours', totalMin >= 3000);
  add('streak_3', stats.bestStreak >= 3);
  add('streak_7', stats.bestStreak >= 7);
  add('streak_30', stats.bestStreak >= 30);
  add(
    'long_brew',
    done.some((h) => h.minutes >= 90),
  );
  add(
    'early_bird',
    done.some((h) => hourOf(h) >= 4 && hourOf(h) < 7),
  );
  add(
    'night_owl',
    done.some((h) => hourOf(h) >= 22 || hourOf(h) < 4),
  );
  add('village_4', state.buildings.length >= 4);
  add('village_all', state.buildings.length >= CATALOG.length);
  add(
    'full_grown',
    state.buildings.some((b) => b.level >= MAX_LEVEL),
  );
  add(
    'story_done',
    Object.values(state.storyProgress).some((n) => (n ?? 0) >= PAGES_PER_GUEST),
  );
  add('blends_12', Object.keys(state.journal).length >= 12);
  add('orders_10', Object.keys(state.ordersDone).length >= 10);
  add(
    'festival',
    state.history.some((h) => !!h.festival),
  );
  add('moonlit', done.filter((h) => h.night).length >= 5);
  add(
    'chain_4',
    done.some((h) => h.chain?.rounds === 4 && (h.chainBonus ?? 0) > 0),
  );
  return out;
}

/**
 * Adds newly qualifying badges (kept forever, even when old history is
 * trimmed or a building moves) and returns which ones are new.
 */
export function awardBadges(
  state: BrewState,
  now: Date,
  day: string,
): { badges: EarnedBadges; newly: BadgeId[] } {
  const have = state.badges ?? {};
  const newly = BADGES.filter((id) => !have[id] && qualifyingBadges(state, now).has(id));
  if (newly.length === 0) return { badges: have, newly };
  const badges = { ...have };
  for (const id of newly) badges[id] = day;
  return { badges, newly };
}
