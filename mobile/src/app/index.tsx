import { Redirect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Form';
import { useSession } from '@/lib/session';

export default function Home() {
  const { user, setUser } = useSession();
  if (!user) return <Redirect href="/log-in" />;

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
