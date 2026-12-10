import type { Resources } from '@/features/brew/economy';
import {
  MAX_LEVEL,
  buildCost,
  canAfford,
  defOf,
  nextToBuild,
  spend,
  upgradeCost,
  type BuildingType,
} from './catalog';
import {
  placementProblem,
  type PlacedBuilding,
  type Placement,
  type PlacementProblem,
} from './placement';

export type Town = { resources: Resources; buildings: PlacedBuilding[] };

export type OpError = PlacementProblem | 'locked' | 'cannot_afford' | 'max_level' | 'not_found';
export type OpResult = { ok: true; town: Town } | { ok: false; error: OpError };

/** Initial village: the free tea stove in the middle, so Mira is home on day 0. */
export function starterBuildings(): PlacedBuilding[] {
  return [{ id: 'tea_stove-1', type: 'tea_stove', x: 5, y: 5, rotation: 0, level: 1 }];
}

export function build(town: Town, p: Placement, id: string): OpResult {
  const next = nextToBuild(town.buildings.map((b) => b.type));
  if (!next || next.type !== p.type) return { ok: false, error: 'locked' };
  const problem = placementProblem(town.buildings, p);
  if (problem) return { ok: false, error: problem };
  const cost = buildCost(p.type);
  if (!canAfford(town.resources, cost)) return { ok: false, error: 'cannot_afford' };
  return {
    ok: true,
    town: {
      resources: spend(town.resources, cost),
      buildings: [...town.buildings, { id, ...p, level: 1 }],
    },
  };
}

export function move(town: Town, id: string, p: Omit<Placement, 'type'>): OpResult {
  const b = town.buildings.find((x) => x.id === id);
  if (!b) return { ok: false, error: 'not_found' };
  const target = { ...p, type: b.type };
  const problem = placementProblem(town.buildings, target, id);
  if (problem) return { ok: false, error: problem };
  return {
    ok: true,
    town: { ...town, buildings: town.buildings.map((x) => (x.id === id ? { ...x, ...p } : x)) },
  };
}

export function upgrade(town: Town, id: string): OpResult {
  const b = town.buildings.find((x) => x.id === id);
  if (!b) return { ok: false, error: 'not_found' };
  if (b.level >= MAX_LEVEL) return { ok: false, error: 'max_level' };
  const to = (b.level + 1) as 2 | 3;
  const cost = upgradeCost(b.type, to);
  if (!canAfford(town.resources, cost)) return { ok: false, error: 'cannot_afford' };
  return {
    ok: true,
    town: {
      resources: spend(town.resources, cost),
      buildings: town.buildings.map((x) => (x.id === id ? { ...x, level: to } : x)),
    },
  };
}

/**
 * The material a player is working towards: the next building's material, or
 * null when everything is built. Used for the daily "goal" material.
 */
export function goalMaterial(types: readonly BuildingType[]) {
  const next = nextToBuild(types);
  return next ? defOf(next.type).material : null;
}
