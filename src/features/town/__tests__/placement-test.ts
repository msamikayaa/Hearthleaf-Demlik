import {
  clampToGrid,
  findFreeSpot,
  footprint,
  nextRotation,
  occupied,
  placementProblem,
  type PlacedBuilding,
} from '../placement';

const stove: PlacedBuilding = { id: 's', type: 'tea_stove', x: 5, y: 5, rotation: 0, level: 1 };

describe('placement', () => {
  it('rotating a quarter turn swaps the footprint', () => {
    expect(footprint('veg_patch', 0)).toEqual({ w: 2, h: 1 });
    expect(footprint('veg_patch', 90)).toEqual({ w: 1, h: 2 });
    expect(footprint('veg_patch', 180)).toEqual({ w: 2, h: 1 });
    expect(nextRotation(270)).toBe(0);
  });

  it('marks every footprint tile as occupied', () => {
    const set = occupied([stove]);
    expect([...set].sort()).toEqual(['5,5', '5,6', '6,5', '6,6']);
    expect(occupied([stove], 's').size).toBe(0);
  });

  it('detects overlap and out-of-bounds', () => {
    expect(placementProblem([stove], { type: 'fountain', x: 6, y: 6, rotation: 0 })).toBe(
      'overlap',
    );
    expect(placementProblem([stove], { type: 'fountain', x: 7, y: 6, rotation: 0 })).toBeNull();
    expect(placementProblem([], { type: 'bakery', x: 11, y: 0, rotation: 0 })).toBe(
      'out_of_bounds',
    );
    expect(placementProblem([], { type: 'fountain', x: -1, y: 0, rotation: 0 })).toBe(
      'out_of_bounds',
    );
    // Moving a building onto its own old tiles is fine.
    expect(
      placementProblem([stove], { type: 'tea_stove', x: 5, y: 6, rotation: 0 }, 's'),
    ).toBeNull();
  });

  it('clamps a dragged footprint inside the grid', () => {
    expect(clampToGrid({ type: 'bakery', x: 11, y: -3, rotation: 0 })).toMatchObject({
      x: 10,
      y: 0,
    });
  });

  it('finds the free spot closest to the centre', () => {
    const p = findFreeSpot([stove], 'fountain')!;
    expect(placementProblem([stove], p)).toBeNull();
    expect(Math.abs(p.x - 5) + Math.abs(p.y - 5)).toBeLessThanOrEqual(2);
    expect(findFreeSpot([], 'bakery', 0, 1)).toBeNull();
  });
});
