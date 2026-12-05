import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import migrations from '../../drizzle/migrations';
import { db } from '@/db/client';
import { SessionProvider } from '@/lib/session';

export default function RootLayout() {
  const { success, error } = useMigrations(db, migrations);

  if (error || !success) {
    return (
      <View style={styles.center}>
        <Text>{error ? `Migration failed: ${error.message}` : 'Setting up database...'}</Text>
      </View>
    );
  }

  return (
    <SessionProvider>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Pennyguin' }} />
        <Stack.Screen name="log-in" options={{ title: 'Welcome back' }} />
        <Stack.Screen name="sign-up" options={{ title: 'Create account' }} />
        <Stack.Screen name="penguin-setup" options={{ title: 'Meet your penguin' }} />
        <Stack.Screen name="month-setup" options={{ title: 'Set up this month' }} />
        <Stack.Screen name="log-spending" options={{ presentation: 'modal' }} />
        <Stack.Screen name="history" options={{ title: 'History' }} />
        <Stack.Screen name="shop" options={{ title: 'Shop' }} />
      </Stack>
      <StatusBar style="auto" />
    </SessionProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
