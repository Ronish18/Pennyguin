import { and, asc, eq } from 'drizzle-orm';

import { db } from './client';
import { getTokens } from './history';
import { equipped, purchases, shopItems } from './schema';

export function listShop(userId: number) {
  return db
    .select({
      itemId: shopItems.itemId,
      itemName: shopItems.itemName,
      slotName: shopItems.slotName,
      tokenCost: shopItems.tokenCost,
      owned: purchases.itemId,
      worn: equipped.itemId,
    })
    .from(shopItems)
    .leftJoin(purchases, and(eq(purchases.itemId, shopItems.itemId), eq(purchases.userId, userId)))
    .leftJoin(equipped, and(eq(equipped.itemId, shopItems.itemId), eq(equipped.userId, userId)))
    .orderBy(asc(shopItems.slotName), asc(shopItems.tokenCost))
    .all()
    .map((row) => ({ ...row, owned: row.owned !== null, worn: row.worn !== null }));
}

export type ShopItem = ReturnType<typeof listShop>[number];

export function getOutfit(userId: number) {
  return db
    .select({ slotName: equipped.slotName, itemName: shopItems.itemName })
    .from(equipped)
    .innerJoin(shopItems, eq(shopItems.itemId, equipped.itemId))
    .where(eq(equipped.userId, userId))
    .orderBy(asc(equipped.slotName))
    .all();
}

export class CantAfford extends Error {}

// The database can't check the balance (it's computed from streaks), so the
// balance check and the insert share a transaction.
export function buyItem(userId: number, item: ShopItem, currentMonth: string) {
  db.transaction((tx) => {
    const { balance } = getTokens(userId, currentMonth);
    if (balance < item.tokenCost) {
      throw new CantAfford(`You need ${item.tokenCost} tokens but have ${balance}.`);
    }
    tx.insert(purchases).values({ userId, itemId: item.itemId }).run();
  });
}

// One item per slot: the primary key is (user_id, slot_name), so wearing an
// item replaces whatever was in that slot. The composite foreign keys reject
// items the user doesn't own or that don't belong in the slot.
export function wearItem(userId: number, item: ShopItem) {
  db.insert(equipped)
    .values({ userId, slotName: item.slotName, itemId: item.itemId })
    .onConflictDoUpdate({ target: [equipped.userId, equipped.slotName], set: { itemId: item.itemId } })
    .run();
}

export function takeOff(userId: number, item: ShopItem) {
  db.delete(equipped)
    .where(and(eq(equipped.userId, userId), eq(equipped.slotName, item.slotName)))
    .run();
}
