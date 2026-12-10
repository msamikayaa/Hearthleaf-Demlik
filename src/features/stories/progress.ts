import type { GuestId } from '@/features/brew/orders';

export const PAGES_PER_GUEST = 12;

export type StoryProgress = Partial<Record<GuestId, number>>;

/**
 * Whose story moves forward (PLAN V10): the guest the player chose, if they
 * live in the village and still have pages; otherwise the most recently
 * arrived guest with pages left. `arrived` is in arrival order.
 */
export function activeGuest(
  arrived: readonly GuestId[],
  chosen: GuestId | null,
  progress: StoryProgress,
  total: number = PAGES_PER_GUEST,
): GuestId | null {
  const left = (g: GuestId) => (progress[g] ?? 0) < total;
  if (chosen && arrived.includes(chosen) && left(chosen)) return chosen;
  for (let i = arrived.length - 1; i >= 0; i--) {
    const g = arrived[i];
    if (g && left(g)) return g;
  }
  return null;
}

export type PageUnlock =
  | { kind: 'page'; guest: GuestId; index: number }
  /** Every arrived guest's story is finished: a material instead. */
  | { kind: 'bonus' }
  | { kind: 'none' };

/** One page per completed brew. Bitter or poured-out brews open nothing. */
export function unlockForBrew(
  completed: boolean,
  arrived: readonly GuestId[],
  chosen: GuestId | null,
  progress: StoryProgress,
  total: number = PAGES_PER_GUEST,
): PageUnlock {
  if (!completed || arrived.length === 0) return { kind: 'none' };
  const g = activeGuest(arrived, chosen, progress, total);
  if (!g) return { kind: 'bonus' };
  return { kind: 'page', guest: g, index: progress[g] ?? 0 };
}

/** Pages unlocked but not opened yet. */
export function unreadCount(progress: StoryProgress, read: StoryProgress, guest: GuestId): number {
  return Math.max(0, (progress[guest] ?? 0) - (read[guest] ?? 0));
}
