import catalogJson from '../../../../content/buildings.json';
import en from '@/lib/i18n/locales/en.json';
import tr from '@/lib/i18n/locales/tr.json';
import { EMPTY_RESOURCES } from '@/features/brew/economy';
import {
  CATALOG,
  arrivedGuests,
  buildCost,
  canAfford,
  catalogSchema,
  nextToBuild,
  spend,
  upgradeCost,
} from '../catalog';

describe('building catalog', () => {
  it('content file passes the schema and types are unique', () => {
    expect(catalogSchema.safeParse(catalogJson).success).toBe(true);
    const types = CATALOG.map((d) => d.type);
    expect(new Set(types).size).toBe(types.length);
  });

  it('rejects a broken entry', () => {
    const broken = { version: 1, buildings: [{ ...CATALOG[0], w: 0 }] };
    expect(catalogSchema.safeParse(broken).success).toBe(false);
  });

  it('every building has EN and TR copy', () => {
    for (const d of CATALOG) {
      expect(en.buildings[d.type].name).toBeTruthy();
      expect(tr.buildings[d.type].name).toBeTruthy();
      expect(en.buildings[d.type].desc).toBeTruthy();
      expect(tr.buildings[d.type].desc).toBeTruthy();
    }
  });

  it('matches the PLAN section 8 costs', () => {
    expect(buildCost('tea_stove')).toEqual({ leaves: 0, material: 'brick', materialCount: 0 });
    expect(buildCost('flower_bed')).toEqual({ leaves: 15, material: 'seed', materialCount: 1 });
    expect(buildCost('garden_bench')).toEqual({ leaves: 25, material: 'fabric', materialCount: 1 });
    expect(upgradeCost('bakery', 2)).toEqual({ leaves: 40, material: 'wood', materialCount: 2 });
    expect(upgradeCost('bakery', 3)).toEqual({ leaves: 60, material: 'wood', materialCount: 4 });
  });

  it('afford + spend', () => {
    const r = { ...EMPTY_RESOURCES, leaves: 20, seed: 1 };
    const c = buildCost('flower_bed');
    expect(canAfford(r, c)).toBe(true);
    expect(spend(r, c)).toEqual({ ...EMPTY_RESOURCES, leaves: 5, seed: 0 });
    expect(canAfford({ ...r, seed: 0 }, c)).toBe(false);
    expect(canAfford({ ...r, leaves: 14 }, c)).toBe(false);
  });

  it('unlocks in catalog order and brings guests with their buildings', () => {
    expect(nextToBuild([])?.type).toBe('tea_stove');
    expect(nextToBuild(['tea_stove'])?.type).toBe('flower_bed');
    expect(nextToBuild(CATALOG.map((d) => d.type))).toBeNull();
    expect(arrivedGuests(['tea_stove'])).toEqual(['mira']);
    expect(arrivedGuests(['tea_stove', 'bakery', 'library'])).toEqual(['mira', 'tomas', 'ines']);
  });
});
