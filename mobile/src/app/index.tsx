import { count } from 'drizzle-orm';
import { StyleSheet, Text, View } from 'react-native';

import { db } from '@/db/client';
import { shopItems } from '@/db/schema';

export default function Home() {
  const [row] = db.select({ n: count() }).from(shopItems).all();

  return (
    <View style={styles.center}>
      <Text>Database ready: {row.n} shop items</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
