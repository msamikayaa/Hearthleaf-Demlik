import { GRID_SIZE } from '../iso';
import { buildStressSprites, mulberry32 } from '../stress/layout';

describe('stress scene layout', () => {
  it('fills all 144 tiles with ground and an object', () => {
    expect(buildStressSprites()).toHaveLength(GRID_SIZE * GRID_SIZE * 2);
  });

  it('draws objects back to front', () => {
    const objects = buildStressSprites().slice(GRID_SIZE * GRID_SIZE);
    for (let i = 1; i < objects.length; i++) {
      expect(objects[i]!.depth).toBeGreaterThanOrEqual(objects[i - 1]!.depth);
    }
  });

  it('is deterministic for a seed', () => {
    expect(buildStressSprites(12, 1)).toEqual(buildStressSprites(12, 1));
    const a = mulberry32(5);
    const b = mulberry32(5);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
