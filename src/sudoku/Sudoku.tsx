import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Confetti } from './Confetti';
import {
  conflicts,
  formatTime,
  generate,
  isComplete,
  peers,
  type Difficulty,
  type Grid,
} from './logic';

const { width: W } = Dimensions.get('window');
const BOARD = Math.min(W - 32, 400);
const CELL = BOARD / 9;
const DIFFS: Difficulty[] = ['Easy', 'Medium', 'Hard'];

interface Move {
  index: number;
  before: number;
  beforeNotes: number[];
}

/** Haptic moments: a digit or erase lands, a wrong digit, a solved grid. */
export type SudokuHapticEvent = 'select' | 'error' | 'success';

export interface SudokuResult {
  difficulty: Difficulty;
  /** Time taken in seconds. */
  seconds: number;
  mistakes: number;
  /** Best time for this difficulty after this game, in seconds. Unchanged when the last cell came from Hint. */
  best: number | undefined;
  /** True when Hint filled the last cell. Such a game does not set a best time. */
  solvedByHint: boolean;
}

export interface SudokuProps {
  /** Difficulty of the first puzzle. Default 'Easy'. */
  initialDifficulty?: Difficulty;
  /** Best times in seconds per difficulty, for example loaded from storage. Kept in memory when omitted. */
  bestTimes?: Partial<Record<Difficulty, number>>;
  /** Called once when the grid is solved. Persist `best` here. */
  onComplete?: (result: SudokuResult) => void;
  /** Called at haptic moments; wire it to expo-haptics or any other engine. */
  haptics?: (event: SudokuHapticEvent) => void;
}

export function Sudoku({
  initialDifficulty = 'Easy',
  bestTimes,
  onComplete,
  haptics,
}: SudokuProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty);
  const [{ puzzle, solution }, setGame] = useState(() =>
    generate(initialDifficulty)
  );
  const [grid, setGrid] = useState<Grid>(puzzle);
  const [notes, setNotes] = useState<number[][]>(() =>
    Array.from({ length: 81 }, () => [])
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [done, setDone] = useState(false);
  const [localBest, setLocalBest] = useState<
    Partial<Record<Difficulty, number>>
  >({});
  const best = bestTimes ?? localBest;
  const history = useRef<Move[]>([]);

  useEffect(() => {
    if (done) {
      return;
    }
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [done]);

  const newGame = useCallback((d: Difficulty) => {
    const g = generate(d);
    setDifficulty(d);
    setGame(g);
    setGrid(g.puzzle);
    setNotes(Array.from({ length: 81 }, () => []));
    setSelected(null);
    setMistakes(0);
    setSeconds(0);
    setDone(false);
    history.current = [];
  }, []);

  const bad = useMemo(() => conflicts(grid), [grid]);
  const given = useMemo(
    () => new Set(puzzle.map((v, i) => (v ? i : -1)).filter((i) => i >= 0)),
    [puzzle]
  );
  const selectedValue = selected !== null ? grid[selected] : 0;
  const highlight = useMemo(
    () => (selected !== null ? peers(selected) : new Set<number>()),
    [selected]
  );

  const enter = useCallback(
    (value: number) => {
      if (selected === null || given.has(selected) || done) {
        return;
      }
      history.current.push({
        index: selected,
        before: grid[selected]!,
        beforeNotes: notes[selected]!,
      });
      if (notesMode && value !== 0) {
        setNotes((prev) =>
          prev.map((n, i) =>
            i === selected
              ? n.includes(value)
                ? n.filter((v) => v !== value)
                : [...n, value].sort()
              : n
          )
        );
        return;
      }
      const next = grid.slice();
      next[selected] = value;
      setGrid(next);
      setNotes((prev) => prev.map((n, i) => (i === selected ? [] : n)));
      if (value !== 0 && value !== solution[selected]) {
        setMistakes((m) => m + 1);
        haptics?.('error');
      } else {
        haptics?.('select');
      }
      if (isComplete(next, solution)) {
        setDone(true);
        haptics?.('success');
        const current = best[difficulty];
        const out =
          current === undefined ? seconds : Math.min(current, seconds);
        setLocalBest((prev) => ({ ...prev, [difficulty]: out }));
        onComplete?.({
          difficulty,
          seconds,
          mistakes,
          best: out,
          solvedByHint: false,
        });
      }
    },
    [
      selected,
      given,
      done,
      grid,
      notes,
      notesMode,
      solution,
      difficulty,
      seconds,
      mistakes,
      best,
      haptics,
      onComplete,
    ]
  );

  const undo = useCallback(() => {
    const move = history.current.pop();
    if (!move) {
      return;
    }
    setGrid((g) => g.map((v, i) => (i === move.index ? move.before : v)));
    setNotes((n) => n.map((v, i) => (i === move.index ? move.beforeNotes : v)));
    setSelected(move.index);
  }, []);

  const hint = useCallback(() => {
    const empties = grid
      .map((v, i) => (v === 0 || v !== solution[i] ? i : -1))
      .filter((i) => i >= 0 && !given.has(i));
    const pick = empties[Math.floor(Math.random() * empties.length)];
    if (pick === undefined) {
      return;
    }
    setSelected(pick);
    const next = grid.slice();
    next[pick] = solution[pick]!;
    setGrid(next);
    if (isComplete(next, solution)) {
      setDone(true);
      onComplete?.({
        difficulty,
        seconds,
        mistakes,
        best: best[difficulty],
        solvedByHint: true,
      });
    }
  }, [grid, solution, given, difficulty, seconds, mistakes, best, onComplete]);

  return (
    <View style={styles.root}>
      <View style={styles.topRow}>
        <View style={styles.diffs}>
          {DIFFS.map((d) => (
            <Pressable
              key={d}
              onPress={() => newGame(d)}
              style={[styles.chip, d === difficulty && styles.chipActive]}
            >
              <Text
                style={[
                  styles.chipText,
                  d === difficulty && styles.chipTextActive,
                ]}
              >
                {d}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text
          style={styles.meta}
        >{`${formatTime(seconds)} · ✕ ${mistakes}`}</Text>
      </View>
      <View style={styles.board}>
        {grid.map((value, i) => (
          <Cell
            key={i}
            index={i}
            value={value}
            notes={notes[i] ?? []}
            given={given.has(i)}
            selected={selected === i}
            peer={highlight.has(i)}
            same={value !== 0 && value === selectedValue}
            bad={bad.has(i)}
            onPress={() => setSelected(i)}
          />
        ))}
        {done ? <Confetti width={BOARD} height={BOARD} /> : null}
      </View>
      <View style={styles.pad}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <Pressable key={n} onPress={() => enter(n)} style={styles.key}>
            <Text style={styles.keyText}>{n}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.tools}>
        <Tool label="Undo" onPress={undo} />
        <Tool label="Erase" onPress={() => enter(0)} />
        <Tool
          label={notesMode ? 'Notes on' : 'Notes'}
          onPress={() => setNotesMode((v) => !v)}
          active={notesMode}
        />
        <Tool label="Hint" onPress={hint} />
      </View>
      {done ? (
        <View style={styles.doneCard}>
          <Text style={styles.doneTitle}>Solved in {formatTime(seconds)}</Text>
          <Text style={styles.doneSub}>
            {best[difficulty] !== undefined
              ? `Best ${difficulty}: ${formatTime(best[difficulty]!)}`
              : ''}
          </Text>
          <Pressable onPress={() => newGame(difficulty)} style={styles.again}>
            <Text style={styles.againText}>New puzzle</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function Cell({
  index,
  value,
  notes,
  given,
  selected,
  peer,
  same,
  bad,
  onPress,
}: {
  index: number;
  value: number;
  notes: number[];
  given: boolean;
  selected: boolean;
  peer: boolean;
  same: boolean;
  bad: boolean;
  onPress: () => void;
}) {
  const pop = useSharedValue(1);
  const prev = useRef(value);
  useEffect(() => {
    if (value !== 0 && value !== prev.current) {
      pop.value = withSequence(
        withTiming(1.25, { duration: 90 }),
        withSpring(1, { damping: 12, stiffness: 320 })
      );
    }
    prev.current = value;
  }, [value, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const r = Math.floor(index / 9);
  const c = index % 9;
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.cell,
        {
          borderRightWidth: c % 3 === 2 ? 2 : StyleSheet.hairlineWidth,
          borderBottomWidth: r % 3 === 2 ? 2 : StyleSheet.hairlineWidth,
        },
        peer && styles.cellPeer,
        same && styles.cellSame,
        selected && styles.cellSelected,
      ]}
      accessibilityLabel={`Row ${r + 1} column ${c + 1}${value ? `, ${value}` : ''}`}
    >
      {value ? (
        <Animated.Text
          style={[
            styles.digit,
            given && styles.given,
            bad && styles.bad,
            style,
          ]}
        >
          {value}
        </Animated.Text>
      ) : (
        <View style={styles.notes}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <Text key={n} style={styles.note}>
              {notes.includes(n) ? n : ' '}
            </Text>
          ))}
        </View>
      )}
    </Pressable>
  );
}

function Tool({
  label,
  onPress,
  active,
}: {
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.tool, active && styles.toolActive]}
    >
      <Text style={[styles.toolText, active && styles.toolTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: 12 },
  topRow: {
    width: BOARD,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  diffs: { flexDirection: 'row', gap: 6 },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#15171D',
  },
  chipActive: { backgroundColor: '#6C8CFF' },
  chipText: { color: '#9AA0AB', fontWeight: '600', fontSize: 12 },
  chipTextActive: { color: '#fff' },
  meta: { color: '#9AA0AB', fontVariant: ['tabular-nums'] },
  board: {
    width: BOARD,
    height: BOARD,
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 2,
    borderColor: '#4B5563',
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#0F1115',
  },
  cell: {
    width: CELL - 0.5,
    height: CELL - 0.5,
    borderColor: '#4B5563',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellPeer: { backgroundColor: '#15171D' },
  cellSame: { backgroundColor: '#1F2A4D' },
  cellSelected: { backgroundColor: '#2A3658' },
  digit: { color: '#A5B4FC', fontSize: 20, fontWeight: '600' },
  given: { color: '#F3F4F6', fontWeight: '700' },
  bad: { color: '#F87171' },
  notes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: CELL - 6,
    height: CELL - 6,
  },
  note: {
    width: (CELL - 6) / 3,
    height: (CELL - 6) / 3,
    fontSize: 8,
    color: '#9AA0AB',
    textAlign: 'center',
  },
  pad: { width: BOARD, flexDirection: 'row', gap: 6 },
  key: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#15171D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { color: '#F3F4F6', fontSize: 20, fontWeight: '700' },
  tools: { width: BOARD, flexDirection: 'row', gap: 6 },
  tool: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#15171D',
    alignItems: 'center',
  },
  toolActive: { backgroundColor: '#6C8CFF' },
  toolText: { color: '#9AA0AB', fontWeight: '600' },
  toolTextActive: { color: '#fff' },
  doneCard: {
    width: BOARD,
    backgroundColor: '#15171D',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  doneTitle: { color: '#F3F4F6', fontSize: 20, fontWeight: '800' },
  doneSub: { color: '#9AA0AB' },
  again: {
    marginTop: 6,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: '#6C8CFF',
  },
  againText: { color: '#fff', fontWeight: '700' },
});
