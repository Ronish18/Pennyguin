import { StyleSheet, Text, View } from 'react-native';

const MOOD_COLORS: Record<string, string> = {
  Happy: '#22c55e',
  Content: '#84cc16',
  Tired: '#f59e0b',
  Exhausted: '#ef4444',
  Fainted: '#6b7280',
};

export function HealthBar({ healthPct, mood }: { healthPct: number; mood: string }) {
  return (
    <View>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityLabel="Health"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(healthPct) }}
      >
        <View style={[styles.fill, { width: `${healthPct}%`, backgroundColor: MOOD_COLORS[mood] ?? '#6b7280' }]} />
      </View>
      <Text style={styles.caption}>
        Health {healthPct.toFixed(1)}% · {mood}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 20, borderRadius: 10, backgroundColor: '#e5e7eb', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 10 },
  caption: { marginTop: 6, fontWeight: '600', textAlign: 'center' },
});
