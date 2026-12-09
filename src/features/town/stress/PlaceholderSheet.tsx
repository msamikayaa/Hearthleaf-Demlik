import { Group, Path } from '@shopify/react-native-skia';

import { TILE_HEIGHT, TILE_WIDTH } from '../iso';
import { SHEET } from './layout';

const GROUND_COLORS = ['#9DBB86', '#8FB079', '#A7C292', '#B9C98F'];
const BUILDING_COLORS = ['#C98F5E', '#B5652B', '#D9B26F', '#8E6B4E', '#A7745A', '#C77C5B'];
const WALL_HEIGHTS = [24, 36, 48, 30, 56, 20];

function diamond(ox: number, oy: number, w: number, h: number) {
  return `M ${ox + w / 2} ${oy} L ${ox + w} ${oy + h / 2} L ${ox + w / 2} ${oy + h} L ${ox} ${oy + h / 2} Z`;
}

/**
 * Geometric placeholder sprite sheet: one row of ground diamonds and one row
 * of simple isometric boxes. Replaced by illustrated PNGs via assets/manifest.json later.
 */
export function PlaceholderSheet() {
  const w = TILE_WIDTH;
  const h = TILE_HEIGHT;
  return (
    <Group>
      {GROUND_COLORS.map((c, i) => (
        <Path key={`g${i}`} path={diamond(i * w, SHEET.groundY, w, h)} color={c} />
      ))}
      {BUILDING_COLORS.map((c, i) => {
        const ox = i * w + 16;
        const baseTop = SHEET.buildingY + SHEET.buildingHeight - h + 8; // base diamond top
        const bw = w - 32;
        const bh = h - 16;
        const H = WALL_HEIGHTS[i] ?? 30;
        const roofTop = baseTop - H;
        const left = `M ${ox} ${roofTop + bh / 2} L ${ox + bw / 2} ${roofTop + bh} L ${ox + bw / 2} ${baseTop + bh} L ${ox} ${baseTop + bh / 2} Z`;
        const right = `M ${ox + bw / 2} ${roofTop + bh} L ${ox + bw} ${roofTop + bh / 2} L ${ox + bw} ${baseTop + bh / 2} L ${ox + bw / 2} ${baseTop + bh} Z`;
        return (
          <Group key={`b${i}`}>
            <Path path={left} color={c} opacity={0.85} />
            <Path path={right} color={c} opacity={0.65} />
            <Path path={diamond(ox, roofTop, bw, bh)} color={c} />
          </Group>
        );
      })}
    </Group>
  );
}
