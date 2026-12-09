import { MATERIALS, computeReward, drawMaterials, type Material } from '../economy';
import { mulberry32 } from '@/features/town/stress/layout';

const r = (o: Partial<Parameters<typeof computeReward>[0]>) =>
  computeReward({
    minutes: 25,
    result: 'completed',
    firstOfDay: false,
    newBlend: false,
    orderFulfilled: false,
    ...o,
  });

describe('computeReward', () => {
  it('pays 0.4 leaves per minute and 1 material per full 25 minutes', () => {
    expect(r({ minutes: 25 })).toMatchObject({ leaves: 10, materialCount: 1 });
    expect(r({ minutes: 90 })).toMatchObject({ leaves: 36, materialCount: 3 });
    expect(r({ minutes: 15 })).toMatchObject({ leaves: 6, materialCount: 0 });
  });

  it('adds daily, new blend and order bonuses only for completed brews', () => {
    expect(r({ firstOfDay: true, newBlend: true, orderFulfilled: true }).leaves).toBe(
      10 + 10 + 5 + 15,
    );
    expect(
      r({ result: 'bitter', firstOfDay: true, newBlend: true, orderFulfilled: true }).leaves,
    ).toBe(5);
  });

  it('halves (never zeroes) bitter and cancelled earnings', () => {
    expect(r({ minutes: 50, result: 'bitter' })).toMatchObject({ leaves: 10, materialCount: 1 });
    expect(r({ minutes: 20, result: 'cancelled' })).toMatchObject({ leaves: 4, materialCount: 0 });
  });

  it('ignores negative or fractional minutes safely', () => {
    expect(r({ minutes: -5 }).leaves).toBe(0);
    expect(r({ minutes: 25.9 }).leaves).toBe(10);
  });
});

describe('drawMaterials', () => {
  it('gives each material exactly once per four draws', () => {
    const rand = mulberry32(3);
    let bag: Material[] = [];
    for (let round = 0; round < 5; round++) {
      const res = drawMaterials(bag, 4, rand);
      expect([...res.drawn].sort()).toEqual([...MATERIALS].sort());
      bag = res.bag;
    }
  });

  it('continues an existing bag before refilling', () => {
    const res = drawMaterials(['wood'], 2, mulberry32(1));
    expect(res.drawn[0]).toBe('wood');
    expect(res.bag).toHaveLength(3);
  });
});
