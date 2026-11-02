-- Pennyguin schema, Check-in 2 (3NF)
-- Money is REAL to match Check-in 1; every query rounds to 2 decimals.

PRAGMA foreign_keys = ON;

-- Lookup tables -------------------------------------------------------

CREATE TABLE colors (
    color_name  TEXT PRIMARY KEY
);

CREATE TABLE slots (
    slot_name   TEXT PRIMARY KEY
);

-- A band covers health from min_health up to the next band's min_health.
-- Only the lower bound is stored, so bands can never overlap or leave gaps.
CREATE TABLE mood_bands (
    mood_name   TEXT PRIMARY KEY,
    min_health  REAL NOT NULL UNIQUE CHECK (min_health BETWEEN 0 AND 100)
);

-- Accounts --------------------------------------------------------------

CREATE TABLE users (
    user_id        INTEGER PRIMARY KEY,
    email          TEXT NOT NULL UNIQUE COLLATE NOCASE,
    username       TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash  TEXT NOT NULL
);

CREATE TABLE penguins (
    penguin_id    INTEGER PRIMARY KEY,
    user_id       INTEGER NOT NULL UNIQUE,
    penguin_name  TEXT    NOT NULL,
    color_name    TEXT    NOT NULL,
    FOREIGN KEY (user_id)    REFERENCES users(user_id),
    FOREIGN KEY (color_name) REFERENCES colors(color_name)
);

-- Budget ----------------------------------------------------------------

-- Each month keeps its own income and savings goal, so later changes
-- never rewrite history.
CREATE TABLE budget_months (
    month_id      INTEGER PRIMARY KEY,
    user_id       INTEGER NOT NULL,
    month         TEXT    NOT NULL CHECK (month GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
    income        REAL    NOT NULL CHECK (income > 0),
    savings_goal  REAL    NOT NULL CHECK (savings_goal >= 0),
    UNIQUE (user_id, month),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE bills (
    bill_id    INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL,
    bill_name  TEXT    NOT NULL COLLATE NOCASE,
    UNIQUE (user_id, bill_name),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- An amount applies from effective_month until the bill's next row.
-- Cancelling a bill is a new row with amount 0.
CREATE TABLE bill_amounts (
    bill_id          INTEGER NOT NULL,
    effective_month  TEXT    NOT NULL CHECK (effective_month GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
    amount           REAL    NOT NULL CHECK (amount >= 0),
    PRIMARY KEY (bill_id, effective_month),
    FOREIGN KEY (bill_id) REFERENCES bills(bill_id)
);

-- Spending --------------------------------------------------------------

-- month is computed from logged_at, never typed, and the foreign key
-- guarantees the user has set up that month.
CREATE TABLE expenses (
    expense_id  INTEGER PRIMARY KEY,
    user_id     INTEGER NOT NULL,
    amount      REAL    NOT NULL CHECK (amount > 0),
    merchant    TEXT    NOT NULL CHECK (length(trim(merchant)) > 0),
    logged_at   TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
    month       TEXT    GENERATED ALWAYS AS (substr(logged_at, 1, 7)) VIRTUAL,
    FOREIGN KEY (user_id, month) REFERENCES budget_months(user_id, month)
);

CREATE TABLE emergencies (
    emergency_id  INTEGER PRIMARY KEY,
    user_id       INTEGER NOT NULL,
    description   TEXT    NOT NULL CHECK (length(trim(description)) > 0),
    amount        REAL    NOT NULL CHECK (amount > 0),
    logged_at     TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
    month         TEXT    GENERATED ALWAYS AS (substr(logged_at, 1, 7)) VIRTUAL,
    FOREIGN KEY (user_id, month) REFERENCES budget_months(user_id, month)
);

-- Saved spending can never change once the user confirms it.
CREATE TRIGGER expenses_no_update BEFORE UPDATE ON expenses
BEGIN SELECT RAISE(ABORT, 'expenses cannot be edited'); END;

CREATE TRIGGER expenses_no_delete BEFORE DELETE ON expenses
BEGIN SELECT RAISE(ABORT, 'expenses cannot be deleted'); END;

CREATE TRIGGER emergencies_no_update BEFORE UPDATE ON emergencies
BEGIN SELECT RAISE(ABORT, 'emergencies cannot be edited'); END;

CREATE TRIGGER emergencies_no_delete BEFORE DELETE ON emergencies
BEGIN SELECT RAISE(ABORT, 'emergencies cannot be deleted'); END;

-- Shop ------------------------------------------------------------------

CREATE TABLE shop_items (
    item_id     INTEGER PRIMARY KEY,
    item_name   TEXT    NOT NULL UNIQUE,
    slot_name   TEXT    NOT NULL,
    token_cost  INTEGER NOT NULL CHECK (token_cost > 0),
    UNIQUE (item_id, slot_name),          -- target for equipped's slot check
    FOREIGN KEY (slot_name) REFERENCES slots(slot_name)
);

-- Each item can be bought once per user.
CREATE TABLE purchases (
    user_id       INTEGER NOT NULL,
    item_id       INTEGER NOT NULL,
    purchased_at  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
    PRIMARY KEY (user_id, item_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (item_id) REFERENCES shop_items(item_id)
);

-- One item per slot (primary key), only items the user owns, and only in
-- the item's own slot (the two composite foreign keys).
CREATE TABLE equipped (
    user_id    INTEGER NOT NULL,
    slot_name  TEXT    NOT NULL,
    item_id    INTEGER NOT NULL,
    PRIMARY KEY (user_id, slot_name),
    FOREIGN KEY (user_id, item_id)   REFERENCES purchases(user_id, item_id),
    FOREIGN KEY (item_id, slot_name) REFERENCES shop_items(item_id, slot_name)
);

-- Computed values (never stored) ---------------------------------------

-- Fixed costs per month: each bill's latest amount that started on or
-- before the month.
CREATE VIEW month_fixed_costs AS
SELECT bm.month_id,
       COALESCE(SUM(ba.amount), 0) AS fixed_costs
FROM budget_months bm
LEFT JOIN bills b ON b.user_id = bm.user_id
LEFT JOIN bill_amounts ba
       ON ba.bill_id = b.bill_id
      AND ba.effective_month = (SELECT MAX(x.effective_month)
                                FROM bill_amounts x
                                WHERE x.bill_id = b.bill_id
                                  AND x.effective_month <= bm.month)
GROUP BY bm.month_id;

CREATE VIEW month_summary AS
WITH totals AS (
    SELECT bm.month_id, bm.user_id, bm.month, bm.income, bm.savings_goal,
           fc.fixed_costs,
           bm.income - fc.fixed_costs - bm.savings_goal AS free_budget,
           (SELECT COALESCE(SUM(e.amount), 0) FROM expenses e
             WHERE e.user_id = bm.user_id AND e.month = bm.month) AS regular_spent,
           (SELECT COALESCE(SUM(m.amount), 0) FROM emergencies m
             WHERE m.user_id = bm.user_id AND m.month = bm.month) AS emergency_spent,
           (SELECT COUNT(*) FROM emergencies m
             WHERE m.user_id = bm.user_id AND m.month = bm.month) AS emergency_count
    FROM budget_months bm
    JOIN month_fixed_costs fc ON fc.month_id = bm.month_id
),
health AS (
    SELECT t.*,
           ROUND(MAX(0, 100.0 * (free_budget - regular_spent - emergency_spent)
                        / free_budget), 2) AS health_pct,
           regular_spent >= free_budget AS fainted
    FROM totals t
)
SELECT h.month_id, h.user_id, h.month, h.income, h.savings_goal,
       ROUND(h.fixed_costs, 2)     AS fixed_costs,
       ROUND(h.free_budget, 2)     AS free_budget,
       ROUND(h.regular_spent, 2)   AS regular_spent,
       ROUND(h.emergency_spent, 2) AS emergency_spent,
       h.emergency_count,
       h.health_pct,
       h.fainted,
       CASE WHEN h.fainted THEN 'Fainted'
            ELSE (SELECT mb.mood_name FROM mood_bands mb
                  WHERE mb.min_health <= h.health_pct
                  ORDER BY mb.min_health DESC LIMIT 1)
       END AS mood
FROM health h;
