import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/Form';
import { getHistory, getTokens, HistoryRow } from '@/db/history';
import { currentMonth } from '@/lib/month';
import { useSession } from '@/lib/session';

const RESULT_COLORS: Record<HistoryRow['result'], string> = {
  Healthy: '#16a34a',
  'Emergency month': '#d97706',
  Fainted: '#6b7280',
};

export default function History() {
  const { user } = useSession();
  if (!user) return null;

  const month = currentMonth();
  const rows = getHistory(user.userId, month);
  const tokens = getTokens(user.userId, month);

  return (
    <Screen>
      <View style={styles.totals}>
        <Total label="Current streak" value={`${tokens.currentStreak}`} />
        <Total label="Tokens" value={`${tokens.balance}`} />
      </View>
      <Text style={styles.note}>
        Earned {tokens.earned}, spent {tokens.spent}. Each healthy month earns 1 token, plus 3 more every third month in a
        row. This month counts once it ends.
      </Text>

      {rows.length === 0 ? <Text style={styles.empty}>No finished months yet.</Text> : null}
      {rows.map((row) => (
        <View
          key={row.month}
          style={styles.row}
          accessible
          accessibilityLabel={`${row.month}: ${row.result}, streak ${row.streak}, ${row.tokensEarned} ${row.tokensEarned === 1 ? 'token' : 'tokens'}`}
        >
          <View>
            <Text style={styles.month}>{row.month}</Text>
            <Text style={{ color: RESULT_COLORS[row.result] }}>
              {row.result} · {row.healthPct.toFixed(1)}%
            </Text>
          </View>
          <View style={styles.right}>
            <Text>Streak {row.streak}</Text>
            <Text style={styles.earned}>+{row.tokensEarned}</Text>
          </View>
        </View>
      ))}
    </Screen>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.total} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.totalValue}>{value}</Text>
      <Text style={styles.totalLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  totals: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 12 },
  total: { alignItems: 'center' },
  totalValue: { fontSize: 32, fontWeight: '700' },
  totalLabel: { color: '#6b7280' },
  note: { color: '#6b7280', marginBottom: 16 },
  empty: { color: '#6b7280', textAlign: 'center', marginTop: 24 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  month: { fontWeight: '600', fontSize: 16 },
  right: { alignItems: 'flex-end' },
  earned: { fontWeight: '600' },
});
