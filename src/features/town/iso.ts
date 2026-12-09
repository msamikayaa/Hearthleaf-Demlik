/**
 * Isometric (2:1 diamond) projection helpers. Grid origin (0,0) is the top
 * corner of the diamond; x grows down-right, y grows down-left.
 */

export const TILE_WIDTH = 128;
export const TILE_HEIGHT = 64;
export const GRID_SIZE = 12;

export type GridPoint = { x: number; y: number };
export type ScreenPoint = { sx: number; sy: number };

/** Top corner of tile (x, y) in world pixels. */
export function gridToScreen(
  { x, y }: GridPoint,
  tileW: number = TILE_WIDTH,
  tileH: number = TILE_HEIGHT,
): ScreenPoint {
  return { sx: ((x - y) * tileW) / 2, sy: ((x + y) * tileH) / 2 };
}

/** Continuous (fractional) grid coordinates under a world-pixel point. */
export function screenToGrid(
  { sx, sy }: ScreenPoint,
  tileW: number = TILE_WIDTH,
  tileH: number = TILE_HEIGHT,
): GridPoint {
  const a = sx / (tileW / 2);
  const b = sy / (tileH / 2);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

/** Integer tile under a world point, or null if outside the grid. */
export function tileAt(
  p: ScreenPoint,
  gridSize: number = GRID_SIZE,
  tileW: number = TILE_WIDTH,
  tileH: number = TILE_HEIGHT,
): GridPoint | null {
  const g = screenToGrid(p, tileW, tileH);
  const x = Math.floor(g.x);
  const y = Math.floor(g.y);
  if (x < 0 || y < 0 || x >= gridSize || y >= gridSize) return null;
  return { x, y };
}

/**
 * Painter's-algorithm depth for an object whose footprint ends at
 * (x + w - 1, y + h - 1). Higher depth draws later (in front).
 */
export function depthOf({ x, y }: GridPoint, footprint: { w: number; h: number } = { w: 1, h: 1 }) {
  const fx = x + footprint.w - 1;
  const fy = y + footprint.h - 1;
  return (fx + fy) * 1000 + fx;
}

/** World-pixel bounds of the whole diamond grid. */
export function gridBounds(
  gridSize: number = GRID_SIZE,
  tileW: number = TILE_WIDTH,
  tileH: number = TILE_HEIGHT,
) {
  return {
    minX: (-gridSize * tileW) / 2,
    maxX: (gridSize * tileW) / 2,
    minY: 0,
    maxY: gridSize * tileH,
  };
}
