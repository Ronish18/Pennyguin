import { Redirect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Form';
import { ensureMonth } from '@/db/months';
import { getPenguin } from '@/db/penguins';
import { currentMonth } from '@/lib/month';
import { useSession } from '@/lib/session';

export default function Home() {
  const { user, setUser } = useSession();
  if (!user) return <Redirect href="/log-in" />;
  if (!getPenguin(user.userId)) return <Redirect href="/penguin-setup" />;
  if (!ensureMonth(user.userId, currentMonth())) return <Redirect href="/month-setup" />;

  return (
    <View style={styles.center}>
      <Text>Hi {user.username}</Text>
      <Button title="Log out" onPress={() => setUser(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
});
