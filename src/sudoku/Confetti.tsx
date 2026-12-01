import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { Canvas, Rect } from '@shopify/react-native-skia';
import {
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
} from 'react-native-reanimated';

const COLORS = [
  '#F97316',
  '#22C55E',
  '#3B82F6',
  '#EC4899',
  '#EAB308',
  '#A855F7',
];
const COUNT = 80;

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  color: string;
  w: number;
  h: number;
}

/** A burst of coloured rectangles that fall under gravity and fade. */
export function Confetti({ width, height }: { width: number; height: number }) {
  const start = useMemo<Piece[]>(
    () =>
      Array.from({ length: COUNT }, () => ({
        x: width / 2,
        y: height / 2,
        vx: (Math.random() - 0.5) * 14,
        vy: -6 - Math.random() * 9,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
      })),
    [width, height]
  );
  const pieces = useSharedValue(start);
  const age = useSharedValue(0);
  useFrameCallback((frame) => {
    const dt = (frame.timeSincePreviousFrame ?? 16) / 16;
    age.value += dt;
    if (age.value > 240) {
      return;
    }
    pieces.value = pieces.value.map((p) => ({
      ...p,
      x: p.x + p.vx * dt,
      y: p.y + p.vy * dt,
      vy: p.vy + 0.35 * dt,
      vx: p.vx * 0.99,
      rot: p.rot + p.vr * dt,
    }));
  });
  const list = useDerivedValue(() => pieces.value);
  const opacity = useDerivedValue(() => Math.max(0, 1 - age.value / 220));
  return (
    <Canvas
      style={[StyleSheet.absoluteFill, { width, height }]}
      pointerEvents="none"
    >
      {start.map((p, i) => (
        <PieceRect
          key={i}
          index={i}
          list={list}
          color={p.color}
          w={p.w}
          h={p.h}
          opacity={opacity}
        />
      ))}
    </Canvas>
  );
}

function PieceRect({
  index,
  list,
  color,
  w,
  h,
  opacity,
}: {
  index: number;
  list: { value: Piece[] };
  color: string;
  w: number;
  h: number;
  opacity: { value: number };
}) {
  const x = useDerivedValue(() => (list.value[index]?.x ?? 0) - w / 2);
  const y = useDerivedValue(() => (list.value[index]?.y ?? 0) - h / 2);
  const transform = useDerivedValue(() => [
    { rotate: list.value[index]?.rot ?? 0 },
  ]);
  const origin = useDerivedValue(() => ({
    x: list.value[index]?.x ?? 0,
    y: list.value[index]?.y ?? 0,
  }));
  return (
    <Rect
      x={x}
      y={y}
      width={w}
      height={h}
      color={color}
      opacity={opacity}
      transform={transform}
      origin={origin}
    />
  );
}
