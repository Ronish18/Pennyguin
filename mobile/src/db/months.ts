import { and, desc, eq, lt } from 'drizzle-orm';

import { db } from './client';
import { billAmounts, bills, budgetMonths } from './schema';

export type NewBill = { name: string; amount: number };

// Makes sure this month has a budget_months row. A later month copies the
// previous month's income and savings goal; bills carry over on their own
// through effective_month. Returns false when the user has never set up a
// month, so the app has to ask.
export function ensureMonth(userId: number, month: string) {
  const existing = db
    .select({ monthId: budgetMonths.monthId })
    .from(budgetMonths)
    .where(and(eq(budgetMonths.userId, userId), eq(budgetMonths.month, month)))
    .get();
  if (existing) return true;

  const previous = db
    .select()
    .from(budgetMonths)
    .where(and(eq(budgetMonths.userId, userId), lt(budgetMonths.month, month)))
    .orderBy(desc(budgetMonths.month))
    .limit(1) // .get() alone fetches every row and keeps the first
    .get();
  if (!previous) return false;

  db.insert(budgetMonths)
    .values({ userId, month, income: previous.income, savingsGoal: previous.savingsGoal })
    .run();
  return true;
}

// The month, its bills and their amounts are saved together or not at all.
export function createFirstMonth(
  userId: number,
  month: string,
  income: number,
  savingsGoal: number,
  newBills: NewBill[],
) {
  db.transaction((tx) => {
    tx.insert(budgetMonths).values({ userId, month, income, savingsGoal }).run();
    for (const bill of newBills) {
      const { billId } = tx
        .insert(bills)
        .values({ userId, billName: bill.name })
        .returning({ billId: bills.billId })
        .get();
      tx.insert(billAmounts).values({ billId, effectiveMonth: month, amount: bill.amount }).run();
    }
  });
}
