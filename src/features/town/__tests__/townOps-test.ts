import { EMPTY_RESOURCES } from '@/features/brew/economy';
import { build, goalMaterial, move, starterBuildings, upgrade, type Town } from '../townOps';

const rich = { leaves: 500, brick: 9, wood: 9, seed: 9, fabric: 9 };
const base = (resources = rich): Town => ({ resources, buildings: starterBuildings() });

describe('town operations', () => {
  it('builds the next building and spends its cost', () => {
    const r = build(base(), { type: 'flower_bed', x: 0, y: 0, rotation: 0 }, 'f1');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.town.buildings).toHaveLength(2);
    expect(r.town.resources).toMatchObject({ leaves: 485, seed: 8 });
  });

  it('refuses locked, overlapping and unaffordable builds', () => {
    expect(build(base(), { type: 'bakery', x: 0, y: 0, rotation: 0 }, 'b')).toEqual({
      ok: false,
      error: 'locked',
    });
    expect(build(base(), { type: 'flower_bed', x: 5, y: 5, rotation: 0 }, 'f')).toEqual({
      ok: false,
      error: 'overlap',
    });
    expect(
      build(
        base({ ...EMPTY_RESOURCES, leaves: 100 }),
        { type: 'flower_bed', x: 0, y: 0, rotation: 0 },
        'f',
      ),
    ).toEqual({ ok: false, error: 'cannot_afford' });
  });

  it('moves and rotates without cost, but not onto others', () => {
    const t = build(base(), { type: 'flower_bed', x: 0, y: 0, rotation: 0 }, 'f1');
    if (!t.ok) throw new Error('setup');
    const moved = move(t.town, 'tea_stove-1', { x: 8, y: 8, rotation: 90 });
    expect(moved.ok && moved.town.buildings[0]).toMatchObject({ x: 8, y: 8, rotation: 90 });
    expect(moved.ok && moved.town.resources).toEqual(t.town.resources);
    expect(move(t.town, 'tea_stove-1', { x: 0, y: 0, rotation: 0 })).toEqual({
      ok: false,
      error: 'overlap',
    });
    expect(move(t.town, 'nope', { x: 0, y: 0, rotation: 0 })).toEqual({
      ok: false,
      error: 'not_found',
    });
  });

  it('upgrades to level 3 and then stops', () => {
    let t = base();
    for (const lvl of [2, 3]) {
      const r = upgrade(t, 'tea_stove-1');
      if (!r.ok) throw new Error(r.error);
      t = r.town;
      expect(t.buildings[0]!.level).toBe(lvl);
    }
    // 15x2 + 15x3 leaves, 2 + 4 bricks
    expect(t.resources).toMatchObject({ leaves: 425, brick: 3 });
    expect(upgrade(t, 'tea_stove-1')).toEqual({ ok: false, error: 'max_level' });
    expect(upgrade(base(EMPTY_RESOURCES), 'tea_stove-1')).toEqual({
      ok: false,
      error: 'cannot_afford',
    });
  });

  it('goal material follows the next building', () => {
    expect(goalMaterial(['tea_stove'])).toBe('seed');
    expect(goalMaterial(['tea_stove', 'flower_bed'])).toBe('brick');
  });
});
