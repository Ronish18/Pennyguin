import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';

import { Button, Field, FormError, MoneyField, Screen } from '@/components/Form';
import { addEmergency, addExpense } from '@/db/spending';
import { friendlyDbError, rootCause } from '@/lib/dbErrors';
import { useSession } from '@/lib/session';
import { checkMoney, checkText } from '@/lib/validation';

const COPY = {
  expense: {
    title: 'Log expense',
    button: 'Save expense',
    textLabel: 'Merchant',
    hint: 'Regular spending. If it uses up your free budget, your penguin faints.',
  },
  emergency: {
    title: 'Log emergency',
    button: 'Save emergency',
    textLabel: 'What happened',
    hint: "Unplanned costs like a flat tire or a vet visit. They lower health but never make your penguin faint.",
  },
};

export default function LogSpending() {
  const { kind: kindParam } = useLocalSearchParams<{ kind?: string }>();
  const kind = kindParam === 'emergency' ? 'emergency' : 'expense';
  const copy = COPY[kind];
  const { user } = useSession();
  const [amount, setAmount] = useState('');
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<{ amount?: string; text?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  function save(value: number, label: string) {
    if (!user) return;
    try {
      if (kind === 'expense') addExpense(user.userId, value, label);
      else addEmergency(user.userId, label, value);
      router.back();
    } catch (err) {
      console.warn(`Saving ${kind} failed:`, rootCause(err));
      setFormError(friendlyDbError(err));
    }
  }

  function submit() {
    const a = checkMoney(amount, 'Amount');
    const t = checkText(text, copy.textLabel);
    setErrors({ amount: a.ok ? undefined : a.error, text: t.ok ? undefined : t.error });
    setFormError(null);
    if (!a.ok || !t.ok) return;

    // Saved spending can never be edited or deleted (the triggers), so the
    // user confirms first.
    const what = kind === 'expense' ? `$${a.value.toFixed(2)} at ${t.value}` : `$${a.value.toFixed(2)} for ${t.value}`;
    Alert.alert('Are you sure?', `Log ${what}? This can't be edited or deleted later.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log it', onPress: () => save(a.value, t.value) },
    ]);
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: copy.title }} />
      <Text style={styles.hint}>{copy.hint}</Text>
      <FormError message={formError} />
      <MoneyField label="Amount" value={amount} onChangeText={setAmount} error={errors.amount} />
      <Field
        label={copy.textLabel}
        value={text}
        onChangeText={setText}
        error={errors.text}
        autoCapitalize="words"
        returnKeyType="done"
      />
      <Button title={copy.button} onPress={submit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { color: '#4b5563', marginBottom: 16 },
});
