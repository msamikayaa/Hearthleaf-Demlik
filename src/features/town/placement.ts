import { GRID_SIZE } from './iso';
import { defOf, type BuildingType, type Level } from './catalog';

export type Rotation = 0 | 90 | 180 | 270;

export type PlacedBuilding = {
  id: string;
  type: BuildingType;
  x: number;
  y: number;
  rotation: Rotation;
  level: Level;
};

export type Placement = { type: BuildingType; x: number; y: number; rotation: Rotation };

/** Footprint in tiles; a quarter turn swaps width and depth. */
export function footprint(type: BuildingType, rotation: Rotation): { w: number; h: number } {
  const d = defOf(type);
  return rotation === 90 || rotation === 270 ? { w: d.h, h: d.w } : { w: d.w, h: d.h };
}

export function nextRotation(r: Rotation): Rotation {
  return r === 0 ? 90 : r === 90 ? 180 : r === 180 ? 270 : 0;
}

export function tilesOf(p: Placement): { x: number; y: number }[] {
  const { w, h } = footprint(p.type, p.rotation);
  const out: { x: number; y: number }[] = [];
  for (let dx = 0; dx < w; dx++)
    for (let dy = 0; dy < h; dy++) out.push({ x: p.x + dx, y: p.y + dy });
  return out;
}

export function occupied(buildings: readonly PlacedBuilding[], exceptId?: string): Set<string> {
  const set = new Set<string>();
  for (const b of buildings) {
    if (b.id === exceptId) continue;
    for (const t of tilesOf(b)) set.add(`${t.x},${t.y}`);
  }
  return set;
}

export type PlacementProblem = 'out_of_bounds' | 'overlap';

export function placementProblem(
  buildings: readonly PlacedBuilding[],
  p: Placement,
  exceptId?: string,
  gridSize: number = GRID_SIZE,
): PlacementProblem | null {
  const taken = occupied(buildings, exceptId);
  for (const t of tilesOf(p)) {
    if (t.x < 0 || t.y < 0 || t.x >= gridSize || t.y >= gridSize) return 'out_of_bounds';
  }
  for (const t of tilesOf(p)) if (taken.has(`${t.x},${t.y}`)) return 'overlap';
  return null;
}

/** Keeps a dragged footprint inside the grid. */
export function clampToGrid(p: Placement, gridSize: number = GRID_SIZE): Placement {
  const { w, h } = footprint(p.type, p.rotation);
  return {
    ...p,
    x: Math.min(gridSize - w, Math.max(0, p.x)),
    y: Math.min(gridSize - h, Math.max(0, p.y)),
  };
}

/**
 * Closest free spot to the village centre (ring search), so a new building
 * appears somewhere sensible and the accessible flow never needs dragging.
 */
export function findFreeSpot(
  buildings: readonly PlacedBuilding[],
  type: BuildingType,
  rotation: Rotation = 0,
  gridSize: number = GRID_SIZE,
): Placement | null {
  const c = Math.floor(gridSize / 2) - 1;
  for (let r = 0; r < gridSize; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const p = { type, x: c + dx, y: c + dy, rotation };
        if (placementProblem(buildings, p, undefined, gridSize) === null) return p;
      }
    }
  }
  return null;
}
