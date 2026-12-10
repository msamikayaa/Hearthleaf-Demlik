import { CATALOG } from '../catalog';
import { PROFILES, simulate } from '../simulate';

describe('economy simulation (PLAN section 8)', () => {
  it('a light player (1 x 25 min a day) opens a new building every day for the first week', () => {
    const light = PROFILES.find((p) => p.name === 'light')!;
    const log = simulate(light, 7);
    for (const day of log) expect(day.built.length).toBeGreaterThanOrEqual(1);
    expect(log[6]!.buildings).toBe(CATALOG.length);
  });

  it('heavier players finish the catalog no later and keep spare leaves', () => {
    const light = simulate(PROFILES[0]!, 30);
    for (const p of PROFILES.slice(1)) {
      const log = simulate(p, 30);
      const doneDay = log.find((d) => d.buildings === CATALOG.length)!.day;
      expect(doneDay).toBeLessThanOrEqual(7);
      expect(log[29]!.leaves).toBeGreaterThan(light[29]!.leaves);
    }
  });
});
