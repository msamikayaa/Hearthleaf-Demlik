import { EMPTY_FPS_STATS, addFrame, averageFps, jankPercent } from '../fpsStats';

describe('fps stats', () => {
  it('reports 0 fps with no frames', () => {
    expect(averageFps(EMPTY_FPS_STATS)).toBe(0);
    expect(jankPercent(EMPTY_FPS_STATS)).toBe(0);
  });

  it('averages a steady 60 Hz stream', () => {
    let s = EMPTY_FPS_STATS;
    for (let i = 0; i < 60; i++) s = addFrame(s, 1000 / 60);
    expect(averageFps(s)).toBeCloseTo(60);
    expect(s.jankFrames).toBe(0);
  });

  it('tracks the worst frame and janky frames', () => {
    let s = EMPTY_FPS_STATS;
    s = addFrame(s, 16);
    s = addFrame(s, 40);
    s = addFrame(s, 16);
    expect(s.worstMs).toBe(40);
    expect(s.jankFrames).toBe(1);
    expect(jankPercent(s)).toBeCloseTo(33.33, 1);
  });
});
