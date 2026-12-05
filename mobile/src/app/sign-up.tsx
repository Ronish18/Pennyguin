import { Link, router } from 'expo-router';
import { useState } from 'react';

import { Button, Field, FormError, formStyles, Screen } from '@/components/Form';
import { createUser } from '@/db/accounts';
import { friendlyDbError, rootCause } from '@/lib/dbErrors';
import { useSession } from '@/lib/session';
import { checkEmail, checkPassword, checkUsername } from '@/lib/validation';

type Errors = { email?: string; username?: string; password?: string };

export default function SignUp() {
  const { setUser } = useSession();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    const e = checkEmail(email);
    const u = checkUsername(username);
    const p = checkPassword(password);
    setErrors({
      email: e.ok ? undefined : e.error,
      username: u.ok ? undefined : u.error,
      password: p.ok ? undefined : p.error,
    });
    setFormError(null);
    if (!e.ok || !u.ok || !p.ok) return;

    setSaving(true);
    try {
      setUser(await createUser(e.value, u.value, p.value));
      router.replace('/');
    } catch (err) {
      console.warn('Sign up failed:', rootCause(err));
      setFormError(friendlyDbError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <FormError message={formError} />
      <Field label="Email" value={email} onChangeText={setEmail} error={errors.email} keyboardType="email-address" />
      <Field label="Username" value={username} onChangeText={setUsername} error={errors.username} />
      <Field label="Password" value={password} onChangeText={setPassword} error={errors.password} secureTextEntry />
      <Button title={saving ? 'Creating account...' : 'Sign up'} onPress={submit} disabled={saving} />
      <Link href="/log-in" replace style={formStyles.link}>
        Already have an account? Log in
      </Link>
    </Screen>
  );
}
