import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

type FieldProps = TextInputProps & { label: string; error?: string };

export function Field({ label, error, ...input }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label} accessible={false}>
        {label}
      </Text>
      <TextInput
        style={[styles.input, error && styles.inputError]}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel={label}
        {...input}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

// The iOS decimal pad has no return key, so money fields use the
// numbers-and-punctuation keyboard, which has one.
export function MoneyField(props: FieldProps) {
  return <Field keyboardType="numbers-and-punctuation" returnKeyType="done" placeholder="0.00" {...props} />;
}

type ButtonProps = { title: string; onPress: () => void; disabled?: boolean };

export function Button({ title, onPress, disabled }: ButtonProps) {
  return (
    <Pressable
      style={[styles.button, disabled && styles.buttonDisabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

export function FormError({ message }: { message: string | null }) {
  return message ? <Text style={[styles.error, styles.formError]}>{message}</Text> : null;
}

// The native header floats over content on iOS, so let the ScrollView inset
// itself below it.
export function Screen({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.screenContent}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {children}
    </ScrollView>
  );
}

export const formStyles = StyleSheet.create({
  link: { color: '#2563eb', textAlign: 'center', marginTop: 16 },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  screenContent: { padding: 24, gap: 4 },
  field: { marginBottom: 12 },
  label: { fontWeight: '600', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, fontSize: 16 },
  inputError: { borderColor: '#dc2626' },
  error: { color: '#dc2626', marginTop: 4 },
  formError: { textAlign: 'center', marginBottom: 8 },
  button: { backgroundColor: '#2563eb', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 8 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
