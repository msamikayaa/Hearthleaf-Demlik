/**
 * Rolling frame statistics. Pure and worklet-safe so it can run on the UI
 * thread inside a frame callback.
 */
export type FpsStats = {
  frames: number;
  totalMs: number;
  worstMs: number;
  /** Frames slower than 1.5x the 60 Hz budget (dropped / janky). */
  jankFrames: number;
};

export const EMPTY_FPS_STATS: FpsStats = { frames: 0, totalMs: 0, worstMs: 0, jankFrames: 0 };

const JANK_THRESHOLD_MS = (1000 / 60) * 1.5;

export function addFrame(stats: FpsStats, frameMs: number): FpsStats {
  'worklet';
  return {
    frames: stats.frames + 1,
    totalMs: stats.totalMs + frameMs,
    worstMs: Math.max(stats.worstMs, frameMs),
    jankFrames: stats.jankFrames + (frameMs > JANK_THRESHOLD_MS ? 1 : 0),
  };
}

export function averageFps(stats: FpsStats): number {
  'worklet';
  if (stats.frames === 0 || stats.totalMs <= 0) return 0;
  return (stats.frames * 1000) / stats.totalMs;
}

export function jankPercent(stats: FpsStats): number {
  'worklet';
  return stats.frames === 0 ? 0 : (stats.jankFrames / stats.frames) * 100;
}
