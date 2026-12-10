import { boxFor, shade, sortedBoxes } from '../boxes';
import type { PlacedBuilding } from '../placement';

describe('placeholder boxes', () => {
  it('shades colours and clamps', () => {
    expect(shade('#808080', 0.5)).toBe('#404040');
    expect(shade('#F0F0F0', 2)).toBe('#ffffff');
  });

  it('builds three faces over the footprint and grows with level', () => {
    const l1 = boxFor({ type: 'bakery', x: 0, y: 0, rotation: 0 });
    const l3 = boxFor({ type: 'bakery', x: 0, y: 0, rotation: 0, level: 3 });
    expect(l1.faces).toHaveLength(3);
    // footprint: top corner (0,0), right (2,0) -> (128, 64)
    expect(l1.footprint[0]).toEqual([0, 0]);
    expect(l1.footprint[1]).toEqual([128, 64]);
    const topY = (s: typeof l1) => s.faces[2]!.points[0]![1];
    expect(topY(l3)).toBeLessThan(topY(l1));
    expect(l3.pips).toHaveLength(2);
  });

  it('sorts back to front', () => {
    const bs: PlacedBuilding[] = [
      { id: 'front', type: 'fountain', x: 8, y: 8, rotation: 0, level: 1 },
      { id: 'back', type: 'fountain', x: 1, y: 1, rotation: 0, level: 1 },
    ];
    expect(sortedBoxes(bs).map((b) => b.id)).toEqual(['back', 'front']);
  });
});
