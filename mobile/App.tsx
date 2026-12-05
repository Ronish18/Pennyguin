import { count } from 'drizzle-orm';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import migrations from './drizzle/migrations';
import { db } from './src/db/client';
import { shopItems } from './src/db/schema';

export default function App() {
  const { success, error } = useMigrations(db, migrations);
  const [itemCount, setItemCount] = useState<number | null>(null);

  useEffect(() => {
    if (!success) return;
    const [row] = db.select({ n: count() }).from(shopItems).all();
    setItemCount(row.n);
  }, [success]);

  let message = 'Setting up database...';
  if (error) message = `Migration failed: ${error.message}`;
  else if (itemCount !== null) message = `Database ready: ${itemCount} shop items`;

  return (
    <View style={styles.container}>
      <Text>{message}</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
