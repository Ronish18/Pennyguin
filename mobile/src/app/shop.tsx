import { useReducer, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { FormError, Screen } from '@/components/Form';
import { getTokens } from '@/db/history';
import { buyItem, CantAfford, listShop, ShopItem, takeOff, wearItem } from '@/db/shop';
import { friendlyDbError, rootCause } from '@/lib/dbErrors';
import { currentMonth } from '@/lib/month';
import { useSession } from '@/lib/session';

const tokens = (n: number) => `${n} ${n === 1 ? 'token' : 'tokens'}`;

export default function Shop() {
  const { user } = useSession();
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [error, setError] = useState<string | null>(null);
  if (!user) return null;

  const month = currentMonth();
  const { balance } = getTokens(user.userId, month);
  const items = listShop(user.userId);

  function attempt(action: () => void) {
    setError(null);
    try {
      action();
    } catch (err) {
      if (err instanceof CantAfford) setError(err.message);
      else {
        console.warn('Shop action failed:', rootCause(err));
        setError(friendlyDbError(err));
      }
    }
    refresh();
  }

  function buy(item: ShopItem) {
    // Checked here for a quick message; buyItem checks again in its
    // transaction.
    if (balance < item.tokenCost) {
      return setError(`You need ${item.tokenCost} tokens but have ${balance}.`);
    }
    Alert.alert('Buy this item?', `Spend ${tokens(item.tokenCost)} on ${item.itemName}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Buy', onPress: () => attempt(() => buyItem(user!.userId, item, month)) },
    ]);
  }

  return (
    <Screen>
      <Text style={styles.balance} accessibilityLabel={`Tokens: ${balance}`}>
        {tokens(balance)}
      </Text>
      <FormError message={error} />
      {items.map((item) => (
        <View key={item.itemId} style={styles.row}>
          <View>
            <Text style={styles.name}>{item.itemName}</Text>
            <Text style={styles.meta}>
              {item.slotName} · {tokens(item.tokenCost)}
              {item.worn ? ' · wearing' : item.owned ? ' · owned' : ''}
            </Text>
          </View>
          {!item.owned ? (
            <Action label={`Buy ${item.itemName}`} text="Buy" onPress={() => buy(item)} />
          ) : item.worn ? (
            <Action label={`Take off ${item.itemName}`} text="Take off" onPress={() => attempt(() => takeOff(user.userId, item))} />
          ) : (
            <Action label={`Wear ${item.itemName}`} text="Wear" onPress={() => attempt(() => wearItem(user.userId, item))} />
          )}
        </View>
      ))}
    </Screen>
  );
}

function Action({ label, text, onPress }: { label: string; text: string; onPress: () => void }) {
  return (
    <Pressable style={styles.action} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Text style={styles.actionText}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  balance: { fontSize: 28, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  name: { fontWeight: '600', fontSize: 16 },
  meta: { color: '#6b7280' },
  action: { borderWidth: 1, borderColor: '#2563eb', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12 },
  actionText: { color: '#2563eb', fontWeight: '600' },
});
