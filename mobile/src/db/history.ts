import { sql } from 'drizzle-orm';

import { db } from './client';

// Streaks and tokens use window functions (Q3–Q5 in db/queries.sql), which
// Drizzle's query builder can't express, so these are raw SQL through the
// sql tag. Values in ${} are still bound as parameters, not pasted in.
//
// A running count of faints splits the months into streaks; numbering the
// months inside a streak gives its length. Only completed months count.
const streaks = (userId: number, currentMonth: string) => sql`
  WITH done AS (
    SELECT month, fainted, emergency_count, health_pct,
           SUM(fainted) OVER (ORDER BY month) AS faint_run
    FROM month_summary
    WHERE user_id = ${userId} AND month < ${currentMonth}
  ),
  streaks AS (
    SELECT *,
           CASE WHEN fainted THEN 0
                ELSE ROW_NUMBER() OVER (PARTITION BY faint_run, fainted ORDER BY month)
           END AS streak
    FROM done
  ),
  scored AS (
    SELECT *,
           CASE WHEN fainted THEN 0
                ELSE 1 + CASE WHEN streak % 3 = 0 THEN 3 ELSE 0 END
           END AS tokens_earned
    FROM streaks
  )`;

export type HistoryRow = {
  month: string;
  result: 'Healthy' | 'Emergency month' | 'Fainted';
  healthPct: number;
  streak: number;
  tokensEarned: number;
};

export function getHistory(userId: number, currentMonth: string) {
  return db.all<HistoryRow>(sql`
    ${streaks(userId, currentMonth)}
    SELECT month,
           CASE WHEN fainted THEN 'Fainted'
                WHEN emergency_count > 0 THEN 'Emergency month'
                ELSE 'Healthy' END AS result,
           health_pct    AS healthPct,
           streak,
           tokens_earned AS tokensEarned
    FROM scored
    ORDER BY month DESC
  `);
}

export type TokenSummary = { currentStreak: number; earned: number; spent: number; balance: number };

export function getTokens(userId: number, currentMonth: string) {
  return db.get<TokenSummary>(sql`
    ${streaks(userId, currentMonth)},
    spent AS (
      SELECT COALESCE(SUM(i.token_cost), 0) AS spent
      FROM purchases p JOIN shop_items i ON i.item_id = p.item_id
      WHERE p.user_id = ${userId}
    )
    SELECT COALESCE((SELECT streak FROM scored ORDER BY month DESC LIMIT 1), 0) AS currentStreak,
           COALESCE((SELECT SUM(tokens_earned) FROM scored), 0)               AS earned,
           spent.spent                                                         AS spent,
           COALESCE((SELECT SUM(tokens_earned) FROM scored), 0) - spent.spent  AS balance
    FROM spent
  `);
}
