import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import migrations from '../../drizzle/migrations';
import { db } from '@/db/client';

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
    <>
      <Stack />
      <StatusBar style="auto" />
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
