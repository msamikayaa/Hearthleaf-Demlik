import { useBrewStore } from './brewStore';
import { CHAIN_ROUND_MIN } from './chain';
import { cancelReady, scheduleChain, scheduleReady } from './notifications';

/**
 * Brings pending "ready" notifications in line with the brew that is running
 * now: one for a single brew, a full plan for a chain, none for a night brew
 * (it must not wake anyone up). Call after starting, rescuing or skipping.
 */
export async function replanReadyNotifications() {
  const s = useBrewStore.getState();
  const { active, chain } = s;
  if (active) {
    const left = Math.ceil(s.remainingMs() / 1000);
    if (left <= 0 || active.mode === 'night') return cancelReady();
    if (chain && active.chainRound) {
      return scheduleChain(left, chain.rounds - active.chainRound);
    }
    return scheduleReady(left, active.plannedMin);
  }
  if (chain?.breakStart) {
    // During a break: the next round's end comes after the break.
    const breakLeft = Math.ceil(s.breakRemainingMs() / 1000);
    const roundsLeft = chain.rounds - chain.done;
    if (roundsLeft <= 0) return cancelReady();
    return scheduleChain(breakLeft + CHAIN_ROUND_MIN * 60, roundsLeft - 1);
  }
  return cancelReady();
}
