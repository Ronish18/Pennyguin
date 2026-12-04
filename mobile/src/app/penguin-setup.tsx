import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Field, FormError, Screen } from '@/components/Form';
import { createPenguin, listColors } from '@/db/penguins';
import { friendlyDbError, rootCause } from '@/lib/dbErrors';
import { swatch } from '@/lib/penguinColors';
import { useSession } from '@/lib/session';
import { checkText } from '@/lib/validation';

export default function PenguinSetup() {
  const { user } = useSession();
  const [colorNames] = useState(listColors);
  const [name, setName] = useState('');
  const [color, setColor] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);

  function submit() {
    const n = checkText(name, 'Penguin name', 20);
    setNameError(n.ok ? undefined : n.error);
    setFormError(color ? null : 'Pick a color.');
    if (!n.ok || !color || !user) return;

    try {
      createPenguin(user.userId, n.value, color);
      router.replace('/');
    } catch (err) {
      console.warn('Penguin setup failed:', rootCause(err));
      setFormError(friendlyDbError(err));
    }
  }

  return (
    <Screen>
      <FormError message={formError} />
      <Field label="Penguin name" value={name} onChangeText={setName} error={nameError} autoCapitalize="words" />
      <Text style={styles.label}>Color</Text>
      <View style={styles.swatches}>
        {colorNames.map((c) => (
          <Pressable
            key={c}
            onPress={() => setColor(c)}
            style={[styles.swatch, { backgroundColor: swatch(c) }, color === c && styles.selected]}
            accessibilityRole="radio"
            accessibilityLabel={c}
            accessibilityState={{ selected: color === c }}
          />
        ))}
      </View>
      <Button title="Save penguin" onPress={submit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontWeight: '600', marginBottom: 8 },
  swatches: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  swatch: { width: 44, height: 44, borderRadius: 22 },
  selected: { borderWidth: 4, borderColor: '#111' },
});
