import { z } from 'zod';

import catalogJson from '../../../content/buildings.json';
import type { Material, Resources } from '@/features/brew/economy';
import type { GuestId } from '@/features/brew/orders';

/**
 * Building catalog. Lives in content/buildings.json so balance can change
 * without code; validated with zod when the module loads (and in tests).
 * Order in the file is the unlock order.
 */
const materialSchema = z.enum(['brick', 'wood', 'seed', 'fabric']);
const buildingSchema = z.object({
  type: z.enum([
    'tea_stove',
    'flower_bed',
    'fountain',
    'bakery',
    'cat_house',
    'library',
    'veg_patch',
    'garden_bench',
  ]),
  w: z.number().int().min(1).max(3),
  h: z.number().int().min(1).max(3),
  leaves: z.number().int().min(0),
  material: materialSchema,
  /** Free to build (placed automatically on first launch). */
  free: z.boolean(),
  guest: z.enum(['mira', 'tomas', 'ines']).nullable(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  /** Placeholder box height in world pixels at level 1. */
  height: z.number().min(4).max(120),
});
export const catalogSchema = z.object({
  version: z.literal(1),
  buildings: z.array(buildingSchema).min(1),
});

export type BuildingDef = z.infer<typeof buildingSchema>;
export type BuildingType = BuildingDef['type'];
export type Level = 1 | 2 | 3;
export const MAX_LEVEL: Level = 3;

export const CATALOG: readonly BuildingDef[] = catalogSchema.parse(catalogJson).buildings;

const byType = new Map(CATALOG.map((d) => [d.type, d]));

export function defOf(type: BuildingType): BuildingDef {
  const d = byType.get(type);
  if (!d) throw new Error(`Unknown building ${type}`);
  return d;
}

export type Cost = { leaves: number; material: Material; materialCount: number };

/** Cost to build level 1. Free buildings cost nothing. */
export function buildCost(type: BuildingType): Cost {
  const d = defOf(type);
  return d.free
    ? { leaves: 0, material: d.material, materialCount: 0 }
    : { leaves: d.leaves, material: d.material, materialCount: 1 };
}

/** Level 2 = base leaves x2 + 2 materials; level 3 = x3 + 4 (PLAN section 8). */
export function upgradeCost(type: BuildingType, toLevel: 2 | 3): Cost {
  const d = defOf(type);
  return {
    leaves: d.leaves * toLevel,
    material: d.material,
    materialCount: toLevel === 2 ? 2 : 4,
  };
}

export function canAfford(r: Resources, c: Cost): boolean {
  return r.leaves >= c.leaves && r[c.material] >= c.materialCount;
}

export function spend(r: Resources, c: Cost): Resources {
  return { ...r, leaves: r.leaves - c.leaves, [c.material]: r[c.material] - c.materialCount };
}

/** Guests who live in the village because their building stands. */
export function arrivedGuests(types: readonly BuildingType[]): GuestId[] {
  const set = new Set(types);
  const out: GuestId[] = [];
  for (const d of CATALOG) if (d.guest && set.has(d.type)) out.push(d.guest);
  return out;
}

/** The next building to unlock, in catalog order (null when all are built). */
export function nextToBuild(types: readonly BuildingType[]): BuildingDef | null {
  const set = new Set(types);
  return CATALOG.find((d) => !set.has(d.type)) ?? null;
}
