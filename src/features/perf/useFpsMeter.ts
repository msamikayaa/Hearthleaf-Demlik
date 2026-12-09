import { useCallback, useState } from 'react';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { EMPTY_FPS_STATS, addFrame, averageFps, jankPercent, type FpsStats } from './fpsStats';

export type FpsSnapshot = { fps: number; worstMs: number; jankPct: number; frames: number };

const EMPTY: FpsSnapshot = { fps: 0, worstMs: 0, jankPct: 0, frames: 0 };

/**
 * Measures UI-thread frame times with a Reanimated frame callback and
 * publishes a snapshot to React twice a second.
 */
export function useFpsMeter() {
  const [snapshot, setSnapshot] = useState<FpsSnapshot>(EMPTY);
  const stats = useSharedValue<FpsStats>(EMPTY_FPS_STATS);
  const lastPublish = useSharedValue(0);

  useFrameCallback((info) => {
    'worklet';
    const dt = info.timeSincePreviousFrame;
    if (dt === null) return;
    stats.value = addFrame(stats.value, dt);
    if (info.timestamp - lastPublish.value > 500) {
      lastPublish.value = info.timestamp;
      const s = stats.value;
      scheduleOnRN(setSnapshot, {
        fps: averageFps(s),
        worstMs: s.worstMs,
        jankPct: jankPercent(s),
        frames: s.frames,
      });
    }
  });

  const reset = useCallback(() => {
    stats.set(EMPTY_FPS_STATS);
    setSnapshot(EMPTY);
  }, [stats]);

  return { snapshot, reset };
}
