import type { AwayOutcome } from '@/features/session/away';
import type { ClockReading } from '@/features/session/clock';
import { durationBand, resolveBlend, type BlendId } from './blends';
import { dayPartOf, gameDayKey, seasonOf } from './calendar';
import {
  EMPTY_RESOURCES,
  MIN_RECORDED_MINUTES,
  addResources,
  computeReward,
  drawMaterials,
  type BrewResult,
  type Material,
  type Resources,
  type Reward,
} from './economy';
import { orderForDay, orderMatches } from './orders';
import { arrivedGuests } from '@/features/town/catalog';
import type { PlacedBuilding } from '@/features/town/placement';
import { goalMaterial, starterBuildings } from '@/features/town/townOps';
import { unlockForBrew, type StoryProgress } from '@/features/stories/progress';
import type { GuestId } from './orders';
import type { IntentId } from './intents';
import { awardBadges, type BadgeId, type EarnedBadges } from '@/features/insights/badges';
import { festivalOn, type FestivalId } from '@/features/seasons/festivals';
import { stepChain, type ChainState } from './chain';

export type BrewMode = 'focus' | 'night';
/** Night brews: short wind-down lengths before sleep. */
export const NIGHT_MINUTES = [15, 30, 45] as const;

export type ActiveBrew = {
  id: string;
  plannedMin: number;
  intent?: IntentId | null;
  /** 'night' = gece demi (dim screen, quiet, morning gift). Default focus. */
  mode?: BrewMode;
  /** 1-based round number when this brew is part of a chain. */
  chainRound?: number | null;
  start: ClockReading;
  startedAt: string;
};

export type BrewRecord = {
  id: string;
  startedAt: string;
  endedAt: string;
  day: string;
  plannedMin: number;
  minutes: number;
  result: BrewResult;
  blend: BlendId | null;
  newBlend: boolean;
  reward: Reward;
  materials: Material[];
  /** Extra material for the next building (first completed brew of the day). */
  goal?: Material | null;
  /** Story page opened by this brew. */
  page?: { guest: GuestId; index: number } | null;
  /** True when every story was finished and a material was given instead. */
  storyBonus?: boolean;
  /** Festival whose gift (one extra material) this brew received. */
  festival?: FestivalId | null;
  intent?: IntentId | null;
  /** Badges this brew unlocked. */
  badges?: BadgeId[];
  /** Night brew (gece demi); a completed one brings one extra material. */
  night?: boolean;
  /** Chain round this brew was, e.g. 2 of 4. */
  chain?: { round: number; rounds: number } | null;
  /** Leaves for finishing every round of a chain (included in reward.leaves). */
  chainBonus?: number;
  orderFulfilled: boolean;
  away?: AwayOutcome;
};

export type JournalEntry = { count: number; firstDay: string };

export type BrewState = {
  active: ActiveBrew | null;
  history: BrewRecord[];
  resources: Resources;
  bag: Material[];
  journal: Partial<Record<BlendId, JournalEntry>>;
  ordersDone: Record<string, true>;
  installSeed: number;
  buildings: PlacedBuilding[];
  /** Pages unlocked per guest. */
  storyProgress: StoryProgress;
  /** Pages opened in the reader per guest. */
  storyRead: StoryProgress;
  /** Guest the player picked to follow (null = automatic). */
  chosenGuest: GuestId | null;
  /** Badges earned, with the game day they were earned. */
  badges: EarnedBadges;
  /** Running demlik chain (between or during rounds). */
  chain: ChainState | null;
};

export const INITIAL_BREW_STATE: BrewState = {
  active: null,
  history: [],
  resources: EMPTY_RESOURCES,
  bag: [],
  journal: {},
  ordersDone: {},
  installSeed: 0,
  buildings: starterBuildings(),
  storyProgress: {},
  storyRead: {},
  chosenGuest: null,
  badges: {},
  chain: null,
};

export const HISTORY_LIMIT = 500;

/**
 * Ends the active brew and applies every consequence (blend, rewards, order,
 * journal). Pure: time, randomness and the away outcome are passed in.
 */
export function settleBrew(
  state: BrewState,
  args: {
    result: BrewResult;
    elapsedMs: number;
    now: Date;
    rand?: () => number;
    away?: AwayOutcome;
  },
): { state: BrewState; record: BrewRecord | null } {
  const active = state.active;
  if (!active) return { state, record: null };

  const startedAt = new Date(active.startedAt);
  const elapsedMin = Math.floor(Math.max(0, args.elapsedMs) / 60_000);
  const minutes = Math.min(elapsedMin, active.plannedMin);

  if (args.result === 'cancelled' && minutes < MIN_RECORDED_MINUTES) {
    return { state: { ...state, active: null, chain: null }, record: null };
  }

  const day = gameDayKey(startedAt);
  const completed = args.result === 'completed';
  const firstOfDay =
    completed && !state.history.some((h) => h.day === day && h.result === 'completed');
  const isFirstEver = completed && !state.history.some((h) => h.result === 'completed');

  const blend = resolveBlend({
    minutes,
    result: args.result,
    dayPart: dayPartOf(startedAt),
    season: seasonOf(startedAt),
    isFirstEver,
  });
  const newBlend = blend !== null && state.journal[blend] === undefined;

  const arrived = arrivedGuests(state.buildings.map((b) => b.type));
  const order = orderForDay(day, state.installSeed, arrived);
  const orderFulfilled =
    !state.ordersDone[day] &&
    orderMatches(order, {
      day,
      band: durationBand(minutes),
      dayPart: dayPartOf(startedAt),
      completed,
    });

  const baseReward = computeReward({
    minutes,
    result: args.result,
    firstOfDay,
    newBlend,
    orderFulfilled,
  });
  const night = active.mode === 'night';
  const nightGift = night && completed ? 1 : 0;
  const chainStep = stepChain(
    state.chain,
    active.chainRound ? { start: active.start, plannedMin: active.plannedMin } : null,
    args.result,
  );
  const reward = { ...baseReward, leaves: baseReward.leaves + chainStep.bonus };
  const unlock = unlockForBrew(completed, arrived, state.chosenGuest, state.storyProgress);
  const storyBonus = unlock.kind === 'bonus';
  const festival = firstOfDay ? festivalOn(day) : null;
  const bagDraw = drawMaterials(
    state.bag,
    reward.materialCount + (storyBonus ? 1 : 0) + (festival ? 1 : 0) + nightGift,
    args.rand,
  );
  // One targeted material a day keeps the next building within reach even
  // for a single 25-minute brew (PLAN section 8: "1 bag + 1 goal").
  const goal = firstOfDay ? goalMaterial(state.buildings.map((b) => b.type)) : null;
  const drawn = goal ? [...bagDraw.drawn, goal] : bagDraw.drawn;
  const bag = bagDraw.bag;

  const record: BrewRecord = {
    id: active.id,
    startedAt: active.startedAt,
    endedAt: args.now.toISOString(),
    day,
    plannedMin: active.plannedMin,
    minutes,
    result: args.result,
    blend,
    newBlend,
    reward,
    materials: drawn,
    goal,
    page: unlock.kind === 'page' ? { guest: unlock.guest, index: unlock.index } : null,
    storyBonus,
    festival,
    intent: active.intent ?? null,
    night,
    chain:
      active.chainRound && state.chain
        ? { round: active.chainRound, rounds: state.chain.rounds }
        : null,
    chainBonus: chainStep.bonus,
    orderFulfilled,
    away: args.away,
  };

  const journal = { ...state.journal };
  if (blend) {
    const prev = journal[blend];
    journal[blend] = prev ? { ...prev, count: prev.count + 1 } : { count: 1, firstDay: day };
  }

  const next: BrewState = {
    ...state,
    active: null,
    chain: chainStep.chain,
    history: [record, ...state.history].slice(0, HISTORY_LIMIT),
    resources: addResources(state.resources, reward.leaves, drawn),
    bag,
    journal,
    ordersDone: orderFulfilled ? { ...state.ordersDone, [day]: true } : state.ordersDone,
    storyProgress:
      unlock.kind === 'page'
        ? { ...state.storyProgress, [unlock.guest]: unlock.index + 1 }
        : state.storyProgress,
  };
  const award = awardBadges(next, args.now, day);
  record.badges = award.newly;
  return { record, state: { ...next, badges: award.badges } };
}
