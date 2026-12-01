import { useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Canvas,
  Circle,
  Path,
  Rect,
  RoundedRect,
  Skia,
} from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  initial,
  intervalFor,
  step,
  turn,
  SIZE,
  type Dir,
  type SnakeState,
} from './logic';

const { width: W } = Dimensions.get('window');
const BOARD = Math.min(W - 32, 400);
const CELL = BOARD / SIZE;

/** Haptic moments: an apple eaten, the snake dying. */
export type SnakeHapticEvent = 'eat' | 'die';

export interface SnakeResult {
  score: number;
  /** Best score after this game. */
  best: number;
}

export interface SnakeProps {
  /** Best score to show, for example loaded from storage. Kept in memory when omitted. */
  bestScore?: number;
  /** Called once when the snake dies. Persist `best` here. */
  onGameOver?: (result: SnakeResult) => void;
  /** Called at haptic moments; wire it to expo-haptics or any other engine. */
  haptics?: (event: SnakeHapticEvent) => void;
}

export function Snake({ bestScore, onGameOver, haptics }: SnakeProps) {
  const [state, setState] = useState<SnakeState>(initial);
  const [paused, setPaused] = useState(false);
  // The snake waits on a "ready" card until the first swipe or arrow, so a new game never starts unattended.
  const [started, setStarted] = useState(false);
  const [localBest, setLocalBest] = useState(0);
  const best = bestScore ?? localBest;
  const stateRef = useRef(state);
  stateRef.current = state;
  // Latest props, read inside the tick so a parent re-render never restarts the timer.
  const propsRef = useRef({ best, onGameOver, haptics });
  propsRef.current = { best, onGameOver, haptics };
  const shake = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!started || paused || !state.alive) {
      return;
    }
    const t = setTimeout(() => {
      const next = step(stateRef.current);
      if (next.score > stateRef.current.score) {
        propsRef.current.haptics?.('eat');
        pulse.value = withSequence(
          withTiming(1.3, { duration: 80 }),
          withSpring(1, { damping: 10, stiffness: 300 })
        );
      }
      if (!next.alive) {
        propsRef.current.haptics?.('die');
        shake.value = withSequence(
          withTiming(-8, { duration: 50 }),
          withTiming(8, { duration: 50 }),
          withTiming(-6, { duration: 50 }),
          withTiming(6, { duration: 50 }),
          withTiming(0, { duration: 50 })
        );
        const out = Math.max(propsRef.current.best, next.score);
        setLocalBest(out);
        propsRef.current.onGameOver?.({ score: next.score, best: out });
      }
      setState(next);
    }, intervalFor(state.score));
    return () => clearTimeout(t);
  }, [state, paused, started, pulse, shake]);

  const setDir = useCallback((dir: Dir) => {
    setStarted(true);
    setState((s) => turn(s, dir));
  }, []);

  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    activeOffsetY: [-12, 12],
    onActivate: (e) => {
      'worklet';
      const horizontal = Math.abs(e.translationX) > Math.abs(e.translationY);
      const dir: Dir = horizontal
        ? e.translationX > 0
          ? 'right'
          : 'left'
        : e.translationY > 0
          ? 'down'
          : 'up';
      runOnJS(setDir)(dir);
    },
  });

  const boardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));
  const scoreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const bodyPath = (() => {
    const b = Skia.PathBuilder.Make();
    state.body.forEach((p, i) => {
      const x = p.x * CELL + CELL / 2;
      const y = p.y * CELL + CELL / 2;
      if (i === 0) {
        b.moveTo(x, y);
      } else {
        b.lineTo(x, y);
      }
    });
    return b.build();
  })();
  const head = state.body[0]!;
  const eyeOffset = {
    up: [-0.2, -0.25],
    down: [-0.2, 0.25],
    left: [-0.25, -0.2],
    right: [0.25, -0.2],
  }[state.dir] as [number, number];
  const eye2 = {
    up: [0.2, -0.25],
    down: [0.2, 0.25],
    left: [-0.25, 0.2],
    right: [0.25, 0.2],
  }[state.dir] as [number, number];

  return (
    <View style={styles.root}>
      <View style={styles.topRow}>
        <Animated.Text style={[styles.score, scoreStyle]}>
          {state.score}
        </Animated.Text>
        <Text style={styles.best}>Best {best}</Text>
        <Pressable onPress={() => setPaused((p) => !p)} style={styles.pause}>
          <Text style={styles.pauseText}>{paused ? 'Resume' : 'Pause'}</Text>
        </Pressable>
      </View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.board, boardStyle]}>
          <Canvas style={{ width: BOARD, height: BOARD }}>
            <Rect x={0} y={0} width={BOARD} height={BOARD} color="#0F1115" />
            {Array.from({ length: SIZE * SIZE }, (_, i) =>
              ((i % SIZE) + Math.floor(i / SIZE)) % 2 === 0 ? (
                <Rect
                  key={i}
                  x={(i % SIZE) * CELL}
                  y={Math.floor(i / SIZE) * CELL}
                  width={CELL}
                  height={CELL}
                  color="#13161C"
                />
              ) : null
            )}
            <RoundedRect
              x={state.apple.x * CELL + 2}
              y={state.apple.y * CELL + 2}
              width={CELL - 4}
              height={CELL - 4}
              r={CELL / 2}
              color="#F43F5E"
            />
            <Path
              path={bodyPath}
              style="stroke"
              strokeWidth={CELL - 3}
              strokeCap="round"
              strokeJoin="round"
              color="#22C55E"
            />
            <Circle
              cx={head.x * CELL + CELL / 2 + eyeOffset[0] * CELL}
              cy={head.y * CELL + CELL / 2 + eyeOffset[1] * CELL}
              r={2.2}
              color="#0B0C10"
            />
            <Circle
              cx={head.x * CELL + CELL / 2 + eye2[0] * CELL}
              cy={head.y * CELL + CELL / 2 + eye2[1] * CELL}
              r={2.2}
              color="#0B0C10"
            />
          </Canvas>
          {state.alive && !started ? (
            <View style={styles.overlay} pointerEvents="none">
              <Text style={styles.overTitle}>Ready</Text>
              <Text style={styles.overSub}>
                Swipe or press an arrow to start
              </Text>
            </View>
          ) : null}
          {!state.alive ? (
            <View style={styles.overlay}>
              <Text style={styles.overTitle}>Game over</Text>
              <Text style={styles.overSub}>{`Score ${state.score}`}</Text>
              <Pressable
                onPress={() => {
                  setStarted(false);
                  setState(initial());
                }}
                style={styles.again}
              >
                <Text style={styles.againText}>Play again</Text>
              </Pressable>
            </View>
          ) : null}
        </Animated.View>
      </GestureDetector>
      <Text style={styles.hint}>Swipe anywhere on the board to turn.</Text>
      <View style={styles.dpad}>
        {(['up', 'left', 'down', 'right'] as Dir[]).map((d) => (
          <Pressable key={d} onPress={() => setDir(d)} style={styles.dkey}>
            <Text style={styles.dkeyText}>
              {{ up: '↑', down: '↓', left: '←', right: '→' }[d]}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: 12 },
  topRow: {
    width: BOARD,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  score: {
    color: '#F3F4F6',
    fontSize: 30,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  best: { color: '#9AA0AB' },
  pause: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#15171D',
  },
  pauseText: { color: '#F3F4F6', fontWeight: '600' },
  board: {
    width: BOARD,
    height: BOARD,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#262A33',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(11,12,16,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  overTitle: { color: '#F3F4F6', fontSize: 26, fontWeight: '800' },
  overSub: { color: '#9AA0AB' },
  again: {
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: '#22C55E',
  },
  againText: { color: '#0B0C10', fontWeight: '800' },
  hint: { color: '#9AA0AB', fontSize: 12 },
  dpad: { flexDirection: 'row', gap: 10 },
  dkey: {
    width: 56,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#15171D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dkeyText: { color: '#F3F4F6', fontSize: 20, fontWeight: '700' },
});
