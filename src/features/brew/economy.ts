/**
 * Rewards. Leaves accrue per minute so short brews still count; one material
 * per full 25 minutes; a gentle bonus for the first brew of the day.
 * Bitter / cancelled brews keep half of what they earned (never zero).
 */

export const LEAVES_PER_MINUTE = 0.4;
export const MINUTES_PER_MATERIAL = 25;
export const DAILY_FIRST_BONUS_LEAVES = 10;
export const NEW_BLEND_BONUS_LEAVES = 5;
export const ORDER_BONUS_LEAVES = 15;
export const MIN_RECORDED_MINUTES = 1;

export type Material = 'brick' | 'wood' | 'seed' | 'fabric';
export const MATERIALS: readonly Material[] = ['brick', 'wood', 'seed', 'fabric'];

export type Resources = { leaves: number } & Record<Material, number>;
export const EMPTY_RESOURCES: Resources = { leaves: 0, brick: 0, wood: 0, seed: 0, fabric: 0 };

export type BrewResult = 'completed' | 'bitter' | 'cancelled';

export type RewardInput = {
  minutes: number;
  result: BrewResult;
  firstOfDay: boolean;
  newBlend: boolean;
  orderFulfilled: boolean;
};

export type Reward = {
  leaves: number;
  materialCount: number;
  breakdown: { base: number; daily: number; blend: number; order: number };
};

export function computeReward(input: RewardInput): Reward {
  const minutes = Math.max(0, Math.floor(input.minutes));
  const full = input.result === 'completed';
  const base = Math.floor(minutes * LEAVES_PER_MINUTE);
  const mats = Math.floor(minutes / MINUTES_PER_MATERIAL);
  const baseLeaves = full ? base : Math.floor(base / 2);
  const materialCount = full ? mats : Math.floor(mats / 2);
  const daily = full && input.firstOfDay ? DAILY_FIRST_BONUS_LEAVES : 0;
  const blend = full && input.newBlend ? NEW_BLEND_BONUS_LEAVES : 0;
  const order = full && input.orderFulfilled ? ORDER_BONUS_LEAVES : 0;
  return {
    leaves: baseLeaves + daily + blend + order,
    materialCount,
    breakdown: { base: baseLeaves, daily, blend, order },
  };
}

/**
 * Fair randomness: a shuffled bag of the four materials. Every four draws
 * contain each material once. `rand` is injectable for tests.
 */
export function drawMaterials(
  bag: readonly Material[],
  count: number,
  rand: () => number = Math.random,
): { drawn: Material[]; bag: Material[] } {
  let current = [...bag];
  const drawn: Material[] = [];
  for (let i = 0; i < count; i++) {
    if (current.length === 0) current = shuffle([...MATERIALS], rand);
    const next = current.shift();
    if (next) drawn.push(next);
  }
  return { drawn, bag: current };
}

export function shuffle<T>(items: T[], rand: () => number = Math.random): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const a = items[i] as T;
    items[i] = items[j] as T;
    items[j] = a;
  }
  return items;
}

export function addResources(
  r: Resources,
  leaves: number,
  materials: readonly Material[],
): Resources {
  const next = { ...r, leaves: r.leaves + leaves };
  for (const m of materials) next[m] += 1;
  return next;
}
