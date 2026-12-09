import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';

export type TabIconName = 'brew' | 'village' | 'journal' | 'settings';

const ICONS: Record<TabIconName, string> = {
  // 24x24 line icons
  brew: 'M6 9 H18 L17 18 C17 20 15 21 12 21 C9 21 7 20 7 18 Z M18 11 C21 11 21 16 17.5 16 M10 3 C9 5 11 5 10 7 M14 3 C13 5 15 5 14 7',
  village: 'M3 11 L12 4 L21 11 M5 10 V20 H19 V10 M10 20 V14 H14 V20',
  journal: 'M5 4 H17 C18 4 19 5 19 6 V20 H7 C6 20 5 19 5 18 Z M5 17 C5 16 6 16 7 16 H19 M9 8 H15',
  settings:
    'M12 9 A3 3 0 1 0 12.01 9 M12 2 V5 M12 19 V22 M2 12 H5 M19 12 H22 M4.9 4.9 L7 7 M17 17 L19.1 19.1 M4.9 19.1 L7 17 M17 7 L19.1 4.9',
};

export function TabIcon({
  name,
  color,
  size = 24,
}: {
  name: TabIconName;
  color: string;
  size?: number;
}) {
  const p = useMemo(() => Skia.Path.MakeFromSVGString(ICONS[name]) ?? Skia.Path.Make(), [name]);
  return (
    <Canvas style={{ width: size, height: size }}>
      <Path
        path={p}
        style="stroke"
        strokeWidth={1.8}
        strokeCap="round"
        strokeJoin="round"
        color={color}
        transform={[{ scale: size / 24 }]}
      />
    </Canvas>
  );
}
