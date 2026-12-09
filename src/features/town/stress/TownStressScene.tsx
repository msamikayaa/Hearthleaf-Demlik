import {
  Atlas,
  Canvas,
  Group,
  Skia,
  rect,
  useClock,
  useRSXformBuffer,
  useTexture,
} from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';

import { GRID_SIZE, TILE_HEIGHT } from '../iso';
import { PlaceholderSheet } from './PlaceholderSheet';
import { SHEET, buildStressSprites } from './layout';

const MIN_SCALE = 0.3;
const MAX_SCALE = 3;

type Props = { animate: boolean; height: number; withBuildings?: boolean };

/** Full 12x12 town drawn with a single Skia Atlas call, with pan + pinch. */
export function TownStressScene({ animate, height, withBuildings = true }: Props) {
  const { width } = useWindowDimensions();
  const sprites = useMemo(() => {
    const all = buildStressSprites();
    return withBuildings ? all : all.slice(0, GRID_SIZE * GRID_SIZE);
  }, [withBuildings]);
  const texture = useTexture(<PlaceholderSheet />, { width: SHEET.width, height: SHEET.height });

  const srcRects = useMemo(
    () => sprites.map((s) => rect(s.src.x, s.src.y, s.src.width, s.src.height)),
    [sprites],
  );
  const staticTransforms = useMemo(
    () => sprites.map((s) => Skia.RSXform(1, 0, s.dx, s.dy)),
    [sprites],
  );
  const baseX = useMemo(() => sprites.map((s) => s.dx), [sprites]);
  const baseY = useMemo(() => sprites.map((s) => s.dy), [sprites]);
  const groundCount = GRID_SIZE * GRID_SIZE;

  const clock = useClock();
  const animated = useRSXformBuffer(sprites.length, (val, i) => {
    'worklet';
    const bob = i >= groundCount ? Math.sin(clock.value / 300 + i) * 4 : 0;
    val.set(1, 0, baseX[i] ?? 0, (baseY[i] ?? 0) + bob);
  });

  const initialScale = Math.min(1, width / (GRID_SIZE * 128 + 64));
  const tx = useSharedValue(width / 2);
  const ty = useSharedValue(height / 2 - (GRID_SIZE * TILE_HEIGHT * initialScale) / 2);
  const scale = useSharedValue(initialScale);

  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      tx.value += e.changeX;
      ty.value += e.changeY;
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
  const gesture = useSimultaneousGestures(pan, pinch);

  const transform = useDerivedValue(() => [
    { translateX: tx.value },
    { translateY: ty.value },
    { scale: scale.value },
  ]);

  return (
    <GestureDetector gesture={gesture}>
      <Canvas style={{ width, height }}>
        <Group transform={transform}>
          <Atlas
            image={texture}
            sprites={srcRects}
            transforms={animate ? animated : staticTransforms}
          />
        </Group>
      </Canvas>
    </GestureDetector>
  );
}
