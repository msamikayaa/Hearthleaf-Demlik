import { GRID_SIZE, TILE_HEIGHT, TILE_WIDTH, depthOf, gridToScreen } from '../iso';

/** Sprite sheet layout used by the placeholder texture. */
export const SHEET = {
  groundVariants: 4,
  buildingVariants: 6,
  groundY: 0,
  buildingY: TILE_HEIGHT,
  buildingHeight: 128,
  width: TILE_WIDTH * 6,
  height: TILE_HEIGHT + 128,
} as const;

export type StressSprite = {
  /** Source rect in the sprite sheet. */
  src: { x: number; y: number; width: number; height: number };
  /** Top-left destination in world pixels. */
  dx: number;
  dy: number;
  depth: number;
};

/** Small deterministic PRNG so the scene is identical on every run/device. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Worst-case town: every one of the 144 tiles has ground plus a building or
 * decoration on top, sorted back-to-front.
 */
export function buildStressSprites(gridSize: number = GRID_SIZE, seed = 42): StressSprite[] {
  const rand = mulberry32(seed);
  const ground: StressSprite[] = [];
  const objects: StressSprite[] = [];
  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      const { sx, sy } = gridToScreen({ x, y });
      const depth = depthOf({ x, y });
      const g = Math.floor(rand() * SHEET.groundVariants);
      ground.push({
        src: { x: g * TILE_WIDTH, y: SHEET.groundY, width: TILE_WIDTH, height: TILE_HEIGHT },
        dx: sx - TILE_WIDTH / 2,
        dy: sy,
        depth,
      });
      const b = Math.floor(rand() * SHEET.buildingVariants);
      objects.push({
        src: {
          x: b * TILE_WIDTH,
          y: SHEET.buildingY,
          width: TILE_WIDTH,
          height: SHEET.buildingHeight,
        },
        // Anchor the building's base diamond on the tile.
        dx: sx - TILE_WIDTH / 2,
        dy: sy + TILE_HEIGHT - SHEET.buildingHeight,
        depth,
      });
    }
  }
  objects.sort((p, q) => p.depth - q.depth);
  // Ground is a flat layer, always behind every object.
  return [...ground, ...objects];
}
