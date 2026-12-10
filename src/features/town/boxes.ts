import { defOf } from './catalog';
import { depthOf, gridToScreen } from './iso';
import { footprint, type PlacedBuilding, type Placement } from './placement';

export type Pt = readonly [number, number];
export type Face = { points: Pt[]; color: string };
export type BoxShape = { depth: number; footprint: Pt[]; faces: Face[]; pips: Pt[] };

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Multiplies a colour (k < 1 darker, k > 1 lighter, clamped). */
export function shade(hex: string, k: number): string {
  const c = hexToRgb(hex).map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Placeholder isometric box for a building (PLAN section 9: geometric
 * stand-in until illustrated sprites exist). Height grows with level.
 */
export function boxFor(b: Placement & { level?: number }): BoxShape {
  const d = defOf(b.type);
  const { w, h } = footprint(b.type, b.rotation);
  const level = b.level ?? 1;
  const H = d.height * (1 + 0.25 * (level - 1));
  const p = (x: number, y: number): Pt => {
    const s = gridToScreen({ x, y });
    return [s.sx, s.sy];
  };
  const T = p(b.x, b.y);
  const R = p(b.x + w, b.y);
  const B = p(b.x + w, b.y + h);
  const L = p(b.x, b.y + h);
  const up = (q: Pt): Pt => [q[0], q[1] - H];
  const top = [up(T), up(R), up(B), up(L)];
  const cx = (T[0] + B[0]) / 2;
  const cy = (T[1] + B[1]) / 2 - H;
  const pips: Pt[] = [];
  for (let i = 1; i < level; i++) pips.push([cx + (i - level / 2 - 0.5) * 14 + 7, cy]);
  return {
    depth: depthOf({ x: b.x, y: b.y }, { w, h }),
    footprint: [T, R, B, L],
    faces: [
      { points: [L, B, up(B), up(L)], color: shade(d.color, 0.72) },
      { points: [B, R, up(R), up(B)], color: shade(d.color, 0.88) },
      { points: top, color: shade(d.color, 1.12) },
    ],
    pips,
  };
}

/** Back-to-front order so nearer buildings cover farther ones. */
export function sortedBoxes(buildings: readonly PlacedBuilding[]) {
  return buildings
    .map((b) => ({ id: b.id, shape: boxFor(b) }))
    .sort((a, b) => a.shape.depth - b.shape.depth);
}
