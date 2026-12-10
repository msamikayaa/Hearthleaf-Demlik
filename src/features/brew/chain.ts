import type { ClockReading } from '@/features/session/clock';
import type { BrewResult } from './economy';
import type { IntentId } from './intents';

/** Demlik chain: 25-minute rounds with 5-minute breaks in between. */
export const CHAIN_ROUND_MIN = 25;
export const CHAIN_BREAK_MIN = 5;
export const CHAIN_ROUNDS = [2, 3, 4] as const;
export const CHAIN_BONUS_LEAVES = 10;

export type ChainState = {
  rounds: number;
  /** Rounds completed so far. */
  done: number;
  intent: IntentId | null;
  /** Set while a break runs: the moment the last round ended (monotonic). */
  breakStart: ClockReading | null;
};

export function newChain(rounds: number, intent: IntentId | null): ChainState {
  const r = Math.min(4, Math.max(2, Math.round(rounds)));
  return { rounds: r, done: 0, intent, breakStart: null };
}

/**
 * What a finished round does to the chain: a completed round starts a break
 * (or ends the chain with a bonus after the last round); anything else ends it.
 */
export function stepChain(
  chain: ChainState | null,
  round: { start: ClockReading; plannedMin: number } | null,
  result: BrewResult,
): { chain: ChainState | null; bonus: number; finished: boolean } {
  if (!chain || !round) return { chain: null, bonus: 0, finished: false };
  if (result !== 'completed') return { chain: null, bonus: 0, finished: false };
  const done = chain.done + 1;
  if (done >= chain.rounds) return { chain: null, bonus: CHAIN_BONUS_LEAVES, finished: true };
  const endedAt = { ...round.start, monoMs: round.start.monoMs + round.plannedMin * 60_000 };
  return { chain: { ...chain, done, breakStart: endedAt }, bonus: 0, finished: false };
}

/** Start reading of the next round when the break ends on time. */
export function breakEndReading(breakStart: ClockReading): ClockReading {
  return { ...breakStart, monoMs: breakStart.monoMs + CHAIN_BREAK_MIN * 60_000 };
}

/**
 * Offsets (seconds from now) of the notifications for the rest of a chain:
 * each round's end, and each break's end. `firstRoundLeftSec` is the time
 * left in the running round.
 */
export function chainPlan(
  firstRoundLeftSec: number,
  roundsLeftAfterThis: number,
): { readyAt: number[]; breakOverAt: number[] } {
  const readyAt = [firstRoundLeftSec];
  const breakOverAt: number[] = [];
  let t = firstRoundLeftSec;
  for (let i = 0; i < roundsLeftAfterThis; i++) {
    t += CHAIN_BREAK_MIN * 60;
    breakOverAt.push(t);
    t += CHAIN_ROUND_MIN * 60;
    readyAt.push(t);
  }
  return { readyAt, breakOverAt };
}
