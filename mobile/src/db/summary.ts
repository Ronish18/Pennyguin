import { and, eq } from 'drizzle-orm';

import { db } from './client';
import { monthSummary } from './schema';

// Health, mood and fainted all come from the month_summary view. The app
// never recomputes them.
export function getMonthSummary(userId: number, month: string) {
  return db
    .select()
    .from(monthSummary)
    .where(and(eq(monthSummary.userId, userId), eq(monthSummary.month, month)))
    .limit(1)
    .get();
}
