import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Field, FormError, MoneyField, Screen } from '@/components/Form';
import { createFirstMonth, NewBill } from '@/db/months';
import { friendlyDbError, rootCause } from '@/lib/dbErrors';
import { currentMonth } from '@/lib/month';
import { useSession } from '@/lib/session';
import { checkMoney, checkText } from '@/lib/validation';

type BillRow = { key: number; name: string; amount: string };
type Errors = Record<string, string | undefined>;

const money = (n: number) => `$${n.toFixed(2)}`;

export default function MonthSetup() {
  const { user } = useSession();
  const [income, setIncome] = useState('');
  const [savings, setSavings] = useState('');
  const [rows, setRows] = useState<BillRow[]>([{ key: 0, name: '', amount: '' }]);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const updateRow = (key: number, change: Partial<BillRow>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...change } : r)));
  const addRow = () => setRows((rs) => [...rs, { key: Date.now(), name: '', amount: '' }]);
  const removeRow = (key: number) => setRows((rs) => rs.filter((r) => r.key !== key));

  function submit() {
    const next: Errors = {};
    const i = checkMoney(income, 'Income');
    const s = checkMoney(savings, 'Savings goal', { allowZero: true });
    if (!i.ok) next.income = i.error;
    if (!s.ok) next.savings = s.error;

    const bills: NewBill[] = [];
    const seen = new Set<string>();
    rows.forEach((row, index) => {
      const label = `Bill ${index + 1}`;
      if (!row.name.trim() && !row.amount.trim()) return;
      const n = checkText(row.name, `${label} name`);
      const a = checkMoney(row.amount, `${label} amount`);
      if (!n.ok) next[`name${row.key}`] = n.error;
      else if (seen.has(n.value.toLowerCase())) next[`name${row.key}`] = `You already have a bill called ${n.value}.`;
      if (!a.ok) next[`amount${row.key}`] = a.error;
      if (n.ok && a.ok) {
        seen.add(n.value.toLowerCase());
        bills.push({ name: n.value, amount: a.value });
      }
    });

    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length || !i.ok || !s.ok || !user) return;

    // Free budget spans three tables, so no CHECK constraint can enforce it,
    // and month_summary divides by it.
    const billTotal = bills.reduce((sum, b) => sum + b.amount, 0);
    const freeBudget = i.value - billTotal - s.value;
    if (freeBudget <= 0) {
      return setFormError(
        `Bills (${money(billTotal)}) and savings (${money(s.value)}) use up all of your income. Free budget has to be more than $0.`,
      );
    }

    try {
      createFirstMonth(user.userId, currentMonth(), i.value, s.value, bills);
      router.replace('/');
    } catch (err) {
      console.warn('Month setup failed:', rootCause(err));
      setFormError(friendlyDbError(err));
    }
  }

  return (
    <Screen>
      <Text style={styles.intro}>
        Your free budget is what's left after bills and savings. It's your penguin's health for the month.
      </Text>
      <FormError message={formError} />
      <MoneyField label="Monthly income" value={income} onChangeText={setIncome} error={errors.income} />
      <MoneyField label="Savings goal" value={savings} onChangeText={setSavings} error={errors.savings} />

      <Text style={styles.heading}>Bills</Text>
      {rows.map((row, index) => (
        <View key={row.key} style={styles.bill}>
          <Field
            label={`Bill ${index + 1} name`}
            value={row.name}
            onChangeText={(name) => updateRow(row.key, { name })}
            error={errors[`name${row.key}`]}
            autoCapitalize="words"
          />
          <MoneyField
            label={`Bill ${index + 1} amount`}
            value={row.amount}
            onChangeText={(amount) => updateRow(row.key, { amount })}
            error={errors[`amount${row.key}`]}
          />
          {rows.length > 1 ? (
            <Text style={styles.remove} onPress={() => removeRow(row.key)} accessibilityRole="button">
              Remove bill {index + 1}
            </Text>
          ) : null}
        </View>
      ))}
      <Text style={styles.add} onPress={addRow} accessibilityRole="button">
        + Add another bill
      </Text>

      <Button title="Start the month" onPress={submit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { color: '#4b5563', marginBottom: 16 },
  heading: { fontWeight: '700', fontSize: 18, marginTop: 8, marginBottom: 8 },
  bill: { borderLeftWidth: 3, borderLeftColor: '#e5e7eb', paddingLeft: 12, marginBottom: 8 },
  remove: { color: '#dc2626', marginBottom: 8 },
  add: { color: '#2563eb', marginBottom: 16 },
});
