import {
  Atlas,
  Canvas,
  Circle,
  Group,
  Path,
  Skia,
  rect,
  useTexture,
} from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { seasonOf, type Season } from '@/features/brew/calendar';
import { useTheme } from '@/theme';
import { boxFor, sortedBoxes, type Pt } from './boxes';
import { GRID_SIZE, TILE_HEIGHT, TILE_WIDTH } from './iso';
import { footprint, type PlacedBuilding, type Placement } from './placement';
import { PlaceholderSheet } from './stress/PlaceholderSheet';
import { SHEET, buildStressSprites } from './stress/layout';

/** Light wash over the grass so the village follows the real season. */
const SEASON_WASH: Record<Season, string | null> = {
  spring: null,
  summer: 'rgba(240,200,90,0.12)',
  autumn: 'rgba(200,110,40,0.20)',
  winter: 'rgba(245,248,255,0.45)',
};

const MIN_SCALE = 0.3;
const MAX_SCALE = 3;

export type Ghost = { placement: Placement; valid: boolean };

type Props = {
  width: number;
  height: number;
  buildings: readonly PlacedBuilding[];
  selectedId: string | null;
  ghost: Ghost | null;
  /** Grid tile that was tapped (never called for taps outside the grid). */
  onTapTile: (x: number, y: number) => void;
  /** New top corner for the dragged ghost footprint. */
  onGhostDrag: (x: number, y: number) => void;
  accessibilityLabel: string;
};

function poly(points: readonly Pt[]) {
  const b = Skia.PathBuilder.Make();
  points.forEach(([x, y], i) => (i === 0 ? b.moveTo(x, y) : b.lineTo(x, y)));
  b.close();
  return b.build();
}

/**
 * The village: a flat Atlas ground layer and placeholder building boxes,
 * static (no clock) so it costs nothing while idle. One finger pans the view
 * or drags the placement outline; pinch zooms; tap selects / places.
 */
export function TownScene({
  width,
  height,
  buildings,
  selectedId,
  ghost,
  onTapTile,
  onGhostDrag,
  accessibilityLabel,
}: Props) {
  const { colors } = useTheme();
  const ground = useMemo(() => buildStressSprites().slice(0, GRID_SIZE * GRID_SIZE), []);
  const texture = useTexture(<PlaceholderSheet />, { width: SHEET.width, height: SHEET.height });
  const srcRects = useMemo(
    () => ground.map((s) => rect(s.src.x, s.src.y, s.src.width, s.src.height)),
    [ground],
  );
  const transforms = useMemo(() => ground.map((s) => Skia.RSXform(1, 0, s.dx, s.dy)), [ground]);

  const wash = SEASON_WASH[seasonOf(new Date())];
  const land = useMemo(
    () =>
      poly([
        [0, 0],
        [(GRID_SIZE * TILE_WIDTH) / 2, (GRID_SIZE * TILE_HEIGHT) / 2],
        [0, GRID_SIZE * TILE_HEIGHT],
        [-(GRID_SIZE * TILE_WIDTH) / 2, (GRID_SIZE * TILE_HEIGHT) / 2],
      ]),
    [],
  );
  const drawn = useMemo(
    () =>
      sortedBoxes(buildings).map(({ id, shape }) => ({
        id,
        faces: shape.faces.map((f) => ({ path: poly(f.points), color: f.color })),
        base: poly(shape.footprint),
        pips: shape.pips,
      })),
    [buildings],
  );
  const selected = drawn.find((d) => d.id === selectedId) ?? null;
  const ghostShape = useMemo(() => {
    if (!ghost) return null;
    const s = boxFor(ghost.placement);
    return {
      base: poly(s.footprint),
      faces: s.faces.map((f) => ({ path: poly(f.points), color: f.color })),
    };
  }, [ghost]);

  // Start zoomed in on the village centre (about 7 tiles across) so the
  // buildings are readable; pinch out to see the whole land.
  const initialScale = Math.min(1, width / (7 * TILE_WIDTH));
  const tx = useSharedValue(width / 2);
  const ty = useSharedValue(height / 2 - (GRID_SIZE / 2) * TILE_HEIGHT * initialScale);
  const scale = useSharedValue(initialScale);

  // Ghost mirrored on the UI thread so a drag can start without a JS hop.
  const gx = useSharedValue(-1);
  const gy = useSharedValue(-1);
  const gw = useSharedValue(0);
  const gh = useSharedValue(0);
  const dragging = useSharedValue(false);
  const grabX = useSharedValue(0);
  const grabY = useSharedValue(0);
  useEffect(() => {
    if (ghost) {
      const f = footprint(ghost.placement.type, ghost.placement.rotation);
      gx.set(ghost.placement.x);
      gy.set(ghost.placement.y);
      gw.set(f.w);
      gh.set(f.h);
    } else {
      gw.set(0);
    }
  }, [ghost, gx, gy, gw, gh]);

  const pan = usePanGesture({
    onBegin: (e) => {
      'worklet';
      const wx = (e.x - tx.value) / scale.value;
      const wy = (e.y - ty.value) / scale.value;
      const a = wx / (TILE_WIDTH / 2);
      const b = wy / (TILE_HEIGHT / 2);
      const x = Math.floor((a + b) / 2);
      const y = Math.floor((b - a) / 2);
      const inside =
        gw.value > 0 &&
        x >= gx.value &&
        x < gx.value + gw.value &&
        y >= gy.value &&
        y < gy.value + gh.value;
      dragging.value = inside;
      grabX.value = x - gx.value;
      grabY.value = y - gy.value;
    },
    onUpdate: (e) => {
      'worklet';
      if (dragging.value) {
        const wx = (e.x - tx.value) / scale.value;
        const wy = (e.y - ty.value) / scale.value;
        const a = wx / (TILE_WIDTH / 2);
        const b = wy / (TILE_HEIGHT / 2);
        const nx = Math.floor((a + b) / 2) - grabX.value;
        const ny = Math.floor((b - a) / 2) - grabY.value;
        if (nx !== gx.value || ny !== gy.value) {
          gx.set(nx);
          gy.set(ny);
          scheduleOnRN(onGhostDrag, nx, ny);
        }
        return;
      }
      tx.value += e.changeX;
      ty.value += e.changeY;
    },
    onFinalize: () => {
      'worklet';
      dragging.value = false;
    },
  });
  const pinch = usePinchGesture({
    onUpdate: (e) => {
      'worklet';
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale.value * e.scaleChange));
      const k = next / scale.value;
      tx.value = e.focalX - (e.focalX - tx.value) * k;
      ty.value = e.focalY - (e.focalY - ty.value) * k;
      scale.value = next;
    },
  });
  const tap = useTapGesture({
    onActivate: (e) => {
      'worklet';
      const wx = (e.x - tx.value) / scale.value;
      const wy = (e.y - ty.value) / scale.value;
      const a = wx / (TILE_WIDTH / 2);
      const b = wy / (TILE_HEIGHT / 2);
      const x = Math.floor((a + b) / 2);
      const y = Math.floor((b - a) / 2);
      if (x >= 0 && y >= 0 && x < GRID_SIZE && y < GRID_SIZE) scheduleOnRN(onTapTile, x, y);
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch, tap);

  const transform = useDerivedValue(() => [
    { translateX: tx.value },
    { translateY: ty.value },
    { scale: scale.value },
  ]);

  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={{ width, height }}>
      <GestureDetector gesture={gesture}>
        <Canvas style={{ width, height }}>
          <Group transform={transform}>
            <Atlas image={texture} sprites={srcRects} transforms={transforms} />
            {wash && <Path path={land} color={wash} />}
            {drawn.map((d) => (
              <Group key={d.id}>
                <Path path={d.base} color="rgba(0,0,0,0.12)" />
                {d.faces.map((f, i) => (
                  <Path key={i} path={f.path} color={f.color} />
                ))}
                {d.pips.map(([x, y], i) => (
                  <Circle key={i} cx={x} cy={y} r={4} color="#FFF6E6" />
                ))}
              </Group>
            ))}
            {selected && (
              <Path path={selected.base} color={colors.accent} style="stroke" strokeWidth={4} />
            )}
            {ghostShape && ghost && (
              <Group>
                <Path
                  path={ghostShape.base}
                  color={ghost.valid ? 'rgba(79,140,65,0.55)' : 'rgba(190,60,40,0.55)'}
                />
                <Group opacity={0.55}>
                  {ghostShape.faces.map((f, i) => (
                    <Path key={i} path={f.path} color={f.color} />
                  ))}
                </Group>
                <Path
                  path={ghostShape.base}
                  color={ghost.valid ? '#3E7A33' : '#B03A26'}
                  style="stroke"
                  strokeWidth={3}
                />
              </Group>
            )}
          </Group>
        </Canvas>
      </GestureDetector>
    </View>
  );
}
