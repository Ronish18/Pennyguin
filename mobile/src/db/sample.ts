import { inArray } from 'drizzle-orm';

import { hashNewPassword } from './accounts';
import { db } from './client';
import data from './sampleData.json';
import {
  billAmounts,
  bills,
  budgetMonths,
  emergencies,
  equipped,
  expenses,
  penguins,
  purchases,
  shopItems,
  users,
} from './schema';

// Dev-only: recreates Maya and Devon from db/seed.sql (generated into
// sampleData.json) so the history and shop screens have past months to show.
// Both log in with SAMPLE_PASSWORD.
export const SAMPLE_PASSWORD = 'penguin123';

export function sampleAccountsLoaded() {
  const usernames = data.map((u) => u.username);
  return db.select().from(users).where(inArray(users.username, usernames)).all().length > 0;
}

export async function loadSampleAccounts() {
  const hashes = await Promise.all(data.map(() => hashNewPassword(SAMPLE_PASSWORD)));
  const itemIds = new Map(db.select().from(shopItems).all().map((i) => [i.itemName, i]));

  db.transaction((tx) => {
    data.forEach((u, index) => {
      const { userId } = tx
        .insert(users)
        .values({ email: u.email, username: u.username, passwordHash: hashes[index] })
        .returning({ userId: users.userId })
        .get();

      tx.insert(penguins).values({ userId, penguinName: u.penguin.name, colorName: u.penguin.color }).run();
      tx.insert(budgetMonths)
        .values(u.months.map((m) => ({ userId, month: m.month, income: m.income, savingsGoal: m.savingsGoal })))
        .run();

      for (const bill of u.bills) {
        const { billId } = tx
          .insert(bills)
          .values({ userId, billName: bill.name })
          .returning({ billId: bills.billId })
          .get();
        tx.insert(billAmounts)
          .values(bill.amounts.map((a) => ({ billId, effectiveMonth: a.month, amount: a.amount })))
          .run();
      }

      tx.insert(expenses).values(u.expenses.map((e) => ({ userId, ...e }))).run();
      if (u.emergencies.length) {
        tx.insert(emergencies).values(u.emergencies.map((e) => ({ userId, ...e }))).run();
      }
      for (const p of u.purchases) {
        tx.insert(purchases).values({ userId, itemId: itemIds.get(p.item)!.itemId, purchasedAt: p.purchasedAt }).run();
      }
      for (const name of u.equipped) {
        const item = itemIds.get(name)!;
        tx.insert(equipped).values({ userId, slotName: item.slotName, itemId: item.itemId }).run();
      }
    });
  });
}

