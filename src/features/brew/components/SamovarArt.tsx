import { Canvas, Group, Path, RoundedRect, Skia, useClock } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { useDerivedValue, useReducedMotion } from 'react-native-reanimated';

import { useTheme } from '@/theme';

type Props = {
  /** 0..1 brewing progress: fills the glass and darkens the tea. */
  progress: number;
  teaColor: string;
  steaming: boolean;
  size?: number;
};

const W = 240;
const H = 280;

function path(svg: string) {
  return Skia.Path.MakeFromSVGString(svg) ?? Skia.Path.Make();
}

/**
 * Hand-drawn style samovar with a teapot on top and a tulip glass under the
 * tap. Vector only, so illustrators can later swap it via the asset manifest.
 */
export function SamovarArt({ progress, teaColor, steaming, size = 240 }: Props) {
  const { colors, scheme } = useTheme();
  const brass = scheme === 'dark' ? '#D9B26F' : '#B98A45';
  const brassShade = scheme === 'dark' ? '#A9813F' : '#8E6633';
  const glassStroke = scheme === 'dark' ? '#F3E9DC' : '#6B5A4D';

  const shapes = useMemo(
    () => ({
      teapotBody: path('M84 54 C84 34 156 34 156 54 L152 78 C150 86 90 86 88 78 Z'),
      teapotLid: path('M104 36 C104 26 136 26 136 36 Z'),
      teapotSpout: path('M154 58 C170 52 176 46 182 40 L184 44 C178 54 170 64 152 70 Z'),
      teapotHandle: path('M86 50 C70 50 70 74 88 74 L88 69 C77 69 77 55 86 55 Z'),
      crown: path('M78 88 L162 88 L156 100 L84 100 Z'),
      body: path('M70 100 L170 100 C186 140 186 190 166 214 L74 214 C54 190 54 140 70 100 Z'),
      band: path('M62 150 L178 150 L177 160 L63 160 Z'),
      tap: path('M168 176 L196 176 L198 184 L188 184 L188 194 L182 194 L182 184 L168 184 Z'),
      neck: path('M92 214 L148 214 L142 228 L98 228 Z'),
      base: path('M76 228 L164 228 L172 246 L68 246 Z'),
      glass: path(
        'M176 212 C172 230 178 246 186 254 L184 266 L206 266 L204 254 C212 246 218 230 214 212 Z',
      ),
    }),
    [],
  );

  // Glass fill: clip to the glass and draw a rect whose top rises with progress.
  const fillTop = 266 - Math.min(1, Math.max(0, progress)) * 50;
  const tea = useMemo(() => {
    const c = Skia.Color(teaColor);
    // Lighter at the start, full colour at the end.
    const k = 0.45 + 0.55 * Math.min(1, progress);
    return Skia.Color(
      `rgba(${Math.round((c[0] ?? 0) * 255)}, ${Math.round((c[1] ?? 0) * 255)}, ${Math.round((c[2] ?? 0) * 255)}, ${k.toFixed(2)})`,
    );
  }, [teaColor, progress]);

  // Respect "remove animations": no continuous redraw (also keeps UI tests idle).
  const reduceMotion = useReducedMotion();
  const liveClock = useClock();
  const clock = reduceMotion ? { value: 0 } : liveClock;
  const steam = [0, 1, 2].map((i) => i);
  const steamPaths = useDerivedValue(() => {
    const t = clock.value / 1000;
    return steam.map((i) => {
      const x = 112 + i * 9;
      const phase = t * 1.4 + i * 1.7;
      const p = Skia.PathBuilder.Make();
      p.moveTo(x, 26);
      for (let k = 1; k <= 6; k++) {
        const y = 26 - k * 4;
        p.lineTo(x + Math.sin(phase + k * 0.9) * 4, y);
      }
      return p.build();
    });
  });
  const steam0 = useDerivedValue(() => steamPaths.value[0] ?? Skia.Path.Make());
  const steam1 = useDerivedValue(() => steamPaths.value[1] ?? Skia.Path.Make());
  const steam2 = useDerivedValue(() => steamPaths.value[2] ?? Skia.Path.Make());
  const steamOpacity = useDerivedValue(() =>
    steaming ? (reduceMotion ? 0.45 : 0.35 + 0.25 * Math.sin(clock.value / 600)) : 0,
  );

  const scale = size / W;
  return (
    <Canvas style={{ width: size, height: (H * size) / W }} accessibilityRole="image" accessible>
      <Group transform={[{ scale }]}>
        <Group opacity={steamOpacity}>
          {[steam0, steam1, steam2].map((p, i) => (
            <Path
              key={i}
              path={p}
              style="stroke"
              strokeWidth={3}
              strokeCap="round"
              color={colors.textMuted}
            />
          ))}
        </Group>
        <Path path={shapes.teapotHandle} color={brassShade} />
        <Path path={shapes.teapotSpout} color={brassShade} />
        <Path path={shapes.teapotBody} color={colors.tea} />
        <Path path={shapes.teapotLid} color={brassShade} />
        <Path path={shapes.crown} color={brassShade} />
        <Path path={shapes.body} color={brass} />
        <Path path={shapes.band} color={brassShade} />
        <RoundedRect x={92} y={118} width={14} height={70} r={7} color="rgba(255,255,255,0.25)" />
        <Path path={shapes.tap} color={brassShade} />
        <Path path={shapes.neck} color={brassShade} />
        <Path path={shapes.base} color={brass} />
        <Group clip={shapes.glass}>
          <RoundedRect x={170} y={fillTop} width={50} height={60} r={0} color={tea} />
        </Group>
        <Path path={shapes.glass} style="stroke" strokeWidth={2} color={glassStroke} />
      </Group>
    </Canvas>
  );
}
