import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';

import { Button, Field, FormError, formStyles, Screen } from '@/components/Form';
import { logIn } from '@/db/accounts';
import { loadSampleAccounts, SAMPLE_PASSWORD, sampleAccountsLoaded } from '@/db/sample';
import { friendlyDbError, rootCause } from '@/lib/dbErrors';
import { useSession } from '@/lib/session';
import { checkText } from '@/lib/validation';

export default function LogIn() {
  const { setUser } = useSession();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showSample, setShowSample] = useState(() => __DEV__ && !sampleAccountsLoaded());

  async function loadSample() {
    try {
      await loadSampleAccounts();
      setShowSample(false);
      Alert.alert('Sample accounts loaded', `Log in as maya_k or devon_p with ${SAMPLE_PASSWORD}.`);
    } catch (err) {
      console.warn('Loading sample accounts failed:', rootCause(err));
      setFormError(friendlyDbError(err));
    }
  }

  async function submit() {
    const l = checkText(login, 'Email or username', 254);
    setLoginError(l.ok ? undefined : l.error);
    setFormError(null);
    if (!l.ok) return;
    if (!password) return setFormError('Enter your password.');

    setSaving(true);
    try {
      const user = await logIn(l.value, password);
      if (!user) return setFormError('Wrong email/username or password.');
      setUser(user);
      router.replace('/');
    } catch (err) {
      console.warn('Log in failed:', rootCause(err));
      setFormError(friendlyDbError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <FormError message={formError} />
      <Field label="Email or username" value={login} onChangeText={setLogin} error={loginError} />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
      <Button title={saving ? 'Logging in...' : 'Log in'} onPress={submit} disabled={saving} />
      <Link href="/sign-up" replace style={formStyles.link}>
        New here? Create an account
      </Link>
      {showSample ? (
        <Text style={styles.dev} onPress={loadSample} accessibilityRole="button">
          Load sample accounts (dev only)
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  dev: { color: '#9ca3af', textAlign: 'center', marginTop: 32 },
});
