import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Snake } from './src/snake/Snake';
import { Sudoku } from './src/sudoku/Sudoku';

function Root() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'Sudoku' | 'Snake'>('Sudoku');
  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.title}>Games</Text>
        <View style={styles.tabs}>
          {(['Sudoku', 'Snake'] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, t === tab && styles.tabActive]}>
              <Text style={[styles.tabText, t === tab && styles.tabTextActive]}>{t}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24, paddingTop: 8 }} scrollEnabled={tab === 'Sudoku'}>
        {tab === 'Sudoku' ? <Sudoku /> : <Snake />}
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
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 6 },
  title: { color: '#F3F4F6', fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  tabs: { flexDirection: 'row', gap: 6 },
  tab: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#15171D' },
  tabActive: { backgroundColor: '#6C8CFF' },
  tabText: { color: '#9AA0AB', fontWeight: '600' },
  tabTextActive: { color: '#fff' },
});
