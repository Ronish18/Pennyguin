import { Link, router } from 'expo-router';
import { useState } from 'react';

import { Button, Field, FormError, formStyles, Screen } from '@/components/Form';
import { logIn } from '@/db/accounts';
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
    </Screen>
  );
}
