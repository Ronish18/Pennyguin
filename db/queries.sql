-- Pennyguin queries, Check-in 2
-- Run with:  sqlite3 :memory: ".read db/schema.sql" ".read db/seed.sql" ".read db/queries.sql"
-- "Today" is a parameter so results never depend on the real clock.

.parameter set :today "'2026-11-10'"
.headers on
.mode markdown

-- Q1. Month-by-month summary (the answer key)
SELECT u.username, s.month, s.fixed_costs, s.free_budget, s.regular_spent,
       s.emergency_spent, s.health_pct, s.mood
FROM month_summary s
JOIN users u ON u.user_id = s.user_id
ORDER BY s.user_id, s.month;

-- Q2. Penguin screen: current health and mood
SELECT u.username, p.penguin_name, p.color_name, s.health_pct, s.mood
FROM month_summary s
JOIN users u    ON u.user_id = s.user_id
JOIN penguins p ON p.user_id = s.user_id
WHERE s.month = substr(:today, 1, 7)
ORDER BY s.user_id;

-- Q3. Streak view: completed months with result, streak and tokens.
-- A running count of faints splits each user's months into streaks;
-- numbering the months inside a streak gives the streak length.
WITH done AS (
    SELECT user_id, month, fainted, emergency_count
    FROM month_summary
    WHERE month < substr(:today, 1, 7)
),
grouped AS (
    SELECT *, SUM(fainted) OVER (PARTITION BY user_id ORDER BY month) AS faint_run
    FROM done
),
streaks AS (
    SELECT *,
           CASE WHEN fainted THEN 0
                ELSE ROW_NUMBER() OVER (PARTITION BY user_id, faint_run, fainted
                                        ORDER BY month)
           END AS streak
    FROM grouped
)
SELECT u.username, s.month,
       CASE WHEN s.fainted THEN 'Fainted'
            WHEN s.emergency_count > 0 THEN 'Healthy (emergency month)'
            ELSE 'Healthy' END AS result,
       s.streak,
       CASE WHEN s.fainted THEN 0
            ELSE 1 + CASE WHEN s.streak % 3 = 0 THEN 3 ELSE 0 END END AS tokens_earned
FROM streaks s
JOIN users u ON u.user_id = s.user_id
ORDER BY s.user_id, s.month;

-- Q4. Token balance = tokens earned - tokens spent
WITH done AS (
    SELECT user_id, month, fainted,
           SUM(fainted) OVER (PARTITION BY user_id ORDER BY month) AS faint_run
    FROM month_summary
    WHERE month < substr(:today, 1, 7)
),
streaks AS (
    SELECT *,
           CASE WHEN fainted THEN 0
                ELSE ROW_NUMBER() OVER (PARTITION BY user_id, faint_run, fainted
                                        ORDER BY month)
           END AS streak
    FROM done
),
earned AS (
    SELECT user_id,
           SUM(CASE WHEN fainted THEN 0
                    ELSE 1 + CASE WHEN streak % 3 = 0 THEN 3 ELSE 0 END END) AS earned
    FROM streaks GROUP BY user_id
),
spent AS (
    SELECT p.user_id, SUM(i.token_cost) AS spent
    FROM purchases p JOIN shop_items i ON i.item_id = p.item_id
    WHERE date(p.purchased_at) <= :today
    GROUP BY p.user_id
)
SELECT u.username,
       COALESCE(e.earned, 0) AS earned,
       COALESCE(s.spent, 0)  AS spent,
       COALESCE(e.earned, 0) - COALESCE(s.spent, 0) AS balance
FROM users u
LEFT JOIN earned e ON e.user_id = u.user_id
LEFT JOIN spent  s ON s.user_id = u.user_id
ORDER BY u.user_id;

-- Q5. Current streak (the latest completed month's streak)
WITH done AS (
    SELECT user_id, month, fainted,
           SUM(fainted) OVER (PARTITION BY user_id ORDER BY month) AS faint_run
    FROM month_summary
    WHERE month < substr(:today, 1, 7)
),
streaks AS (
    SELECT *,
           CASE WHEN fainted THEN 0
                ELSE ROW_NUMBER() OVER (PARTITION BY user_id, faint_run, fainted
                                        ORDER BY month)
           END AS streak,
           ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY month DESC) AS recency
    FROM done
)
SELECT u.username, s.streak AS current_streak
FROM streaks s JOIN users u ON u.user_id = s.user_id
WHERE s.recency = 1
ORDER BY s.user_id;

-- Q6. Penguin outfit: what each user has equipped
SELECT u.username, e.slot_name, i.item_name
FROM equipped e
JOIN users u      ON u.user_id = e.user_id
JOIN shop_items i ON i.item_id = e.item_id
ORDER BY e.user_id, e.slot_name;

-- Q7. Shop: items Maya can afford and does not own yet (her balance is 1)
SELECT i.item_name, i.slot_name, i.token_cost
FROM shop_items i
WHERE i.token_cost <= 1
  AND i.item_id NOT IN (SELECT item_id FROM purchases WHERE user_id = 1);

-- Q8. Lossless-join check: rebuild the 1NF expense relation from the
-- 3NF tables and compare its row count and totals with the original.
SELECT COUNT(*) AS expense_rows, ROUND(SUM(e.amount), 2) AS total_amount,
       COUNT(DISTINCT u.email || e.month) AS user_months
FROM expenses e
JOIN users u          ON u.user_id = e.user_id
JOIN penguins p       ON p.user_id = e.user_id
JOIN budget_months bm ON bm.user_id = e.user_id AND bm.month = e.month;
