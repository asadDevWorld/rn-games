import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  Snake,
  Sudoku,
  type SnakeHapticEvent,
  type SudokuDifficulty,
  type SudokuHapticEvent,
} from '@asaddevworld/games';

function sudokuHaptics(event: SudokuHapticEvent) {
  if (event === 'error') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
      () => undefined
    );
  } else if (event === 'success') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined
    );
  } else {
    Haptics.selectionAsync().catch(() => undefined);
  }
}

function snakeHaptics(event: SnakeHapticEvent) {
  if (event === 'eat') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
      () => undefined
    );
  } else {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
      () => undefined
    );
  }
}

function Root() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'Sudoku' | 'Snake'>('Sudoku');
  const [bestTimes, setBestTimes] = useState<
    Partial<Record<SudokuDifficulty, number>>
  >({});
  const [bestScore, setBestScore] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem('sudoku.best')
      .then((raw) => {
        if (raw) {
          setBestTimes(JSON.parse(raw));
        }
      })
      .catch(() => undefined);
    AsyncStorage.getItem('snake.best')
      .then((v) => {
        if (v) {
          setBestScore(Number(v));
        }
      })
      .catch(() => undefined);
  }, []);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.title}>Games</Text>
        <View style={styles.tabs}>
          {(['Sudoku', 'Snake'] as const).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tab, t === tab && styles.tabActive]}
            >
              <Text style={[styles.tabText, t === tab && styles.tabTextActive]}>
                {t}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <ScrollView
        contentContainerStyle={{
          paddingBottom: insets.bottom + 24,
          paddingTop: 8,
        }}
        scrollEnabled={tab === 'Sudoku'}
      >
        {tab === 'Sudoku' ? (
          <Sudoku
            bestTimes={bestTimes}
            haptics={sudokuHaptics}
            onComplete={({ difficulty, best, solvedByHint }) => {
              if (solvedByHint || best === undefined) {
                return;
              }
              const out = { ...bestTimes, [difficulty]: best };
              setBestTimes(out);
              AsyncStorage.setItem('sudoku.best', JSON.stringify(out)).catch(
                () => undefined
              );
            }}
          />
        ) : (
          <Snake
            bestScore={bestScore}
            haptics={snakeHaptics}
            onGameOver={({ best }) => {
              setBestScore(best);
              AsyncStorage.setItem('snake.best', String(best)).catch(
                () => undefined
              );
            }}
          />
        )}
      </ScrollView>
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <Root />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screen: { flex: 1, backgroundColor: '#0B0C10' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  title: {
    color: '#F3F4F6',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  tabs: { flexDirection: 'row', gap: 6 },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#15171D',
  },
  tabActive: { backgroundColor: '#6C8CFF' },
  tabText: { color: '#9AA0AB', fontWeight: '600' },
  tabTextActive: { color: '#fff' },
});
