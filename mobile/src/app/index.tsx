import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useReducer } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Screen } from '@/components/Form';
import { HealthBar } from '@/components/HealthBar';
import { ensureMonth } from '@/db/months';
import { getPenguin } from '@/db/penguins';
import { getOutfit } from '@/db/shop';
import { getMonthSummary } from '@/db/summary';
import { currentMonth } from '@/lib/month';
import { swatch } from '@/lib/penguinColors';
import { useSession } from '@/lib/session';

const money = (n: number) => `$${n.toFixed(2)}`;

export default function Home() {
  const { user, setUser } = useSession();
  // Re-read the summary whenever home comes back into view, e.g. after
  // logging an expense.
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  useFocusEffect(useCallback(() => refresh(), []));

  if (!user) return <Redirect href="/log-in" />;
  const penguin = getPenguin(user.userId);
  if (!penguin) return <Redirect href="/penguin-setup" />;
  const month = currentMonth();
  if (!ensureMonth(user.userId, month)) return <Redirect href="/month-setup" />;
  const summary = getMonthSummary(user.userId, month);
  if (!summary) return null;

  const outfit = getOutfit(user.userId);
  const left = summary.freeBudget - summary.regularSpent - summary.emergencySpent;

  return (
    <Screen>
      <Text style={styles.greeting}>Hi {user.username}</Text>
      <View style={styles.penguin}>
        <View style={[styles.body, { backgroundColor: swatch(penguin.colorName) }]}>
          <Text style={styles.face}>{summary.fainted ? 'x_x' : '•ᴗ•'}</Text>
        </View>
        <Text style={styles.name}>{penguin.penguinName}</Text>
        {outfit.length ? (
          <Text style={styles.outfit}>Wearing: {outfit.map((o) => o.itemName).join(', ')}</Text>
        ) : null}
        {summary.fainted ? <Text style={styles.fainted}>{penguin.penguinName} fainted this month.</Text> : null}
      </View>

      <HealthBar healthPct={summary.healthPct} mood={summary.mood} />

      <View style={styles.stats}>
        <Stat label="Left to spend" value={money(Math.max(0, left))} />
        <Stat label="Free budget" value={money(summary.freeBudget)} />
        <Stat label="Spent" value={money(summary.regularSpent)} />
        <Stat label="Emergencies" value={`${money(summary.emergencySpent)} (${summary.emergencyCount})`} />
      </View>

      <Button title="Log expense" onPress={() => router.push('/log-spending?kind=expense')} />
      <Button title="Log emergency" onPress={() => router.push('/log-spending?kind=emergency')} />
      <Text style={styles.link} onPress={() => router.push('/history')} accessibilityRole="button">
        History and tokens
      </Text>
      <Text style={styles.link} onPress={() => router.push('/shop')} accessibilityRole="button">
        Shop
      </Text>
      <Text style={styles.logOut} onPress={() => setUser(null)} accessibilityRole="button">
        Log out
      </Text>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  greeting: { color: '#6b7280', textAlign: 'center' },
  penguin: { alignItems: 'center', marginVertical: 20 },
  body: { width: 120, height: 140, borderRadius: 60, alignItems: 'center', justifyContent: 'center' },
  face: { fontSize: 28, color: '#111' },
  name: { fontSize: 22, fontWeight: '700', marginTop: 8 },
  fainted: { color: '#6b7280', marginTop: 4 },
  outfit: { color: '#4b5563', marginTop: 4 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', marginVertical: 20, rowGap: 12 },
  stat: { width: '50%' },
  statLabel: { color: '#6b7280' },
  statValue: { fontSize: 18, fontWeight: '600' },
  link: { color: '#2563eb', textAlign: 'center', marginTop: 20, fontSize: 16 },
  logOut: { color: '#6b7280', textAlign: 'center', marginTop: 20 },
});
