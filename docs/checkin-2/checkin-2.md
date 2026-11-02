# Check-in 2: Normalization and Architectural Evolution

**Pennyguin**: a penguin whose health is your free spending money for the month.

| File | What it holds |
| --- | --- |
| This document | Schema evolution, ER diagram, functional dependencies, UNF → 1NF → 2NF → 3NF, anomalies, reflection |
| [sample-data.md](sample-data.md) | Every sample fact and the hand-calculated answer key |
| [db/schema.sql](../../db/schema.sql) | Final 3NF schema with constraints, triggers and views |
| [db/seed.sql](../../db/seed.sql) | The sample data as SQL |
| [db/queries.sql](../../db/queries.sql) | The app's queries (health, streak, tokens, shop, outfit, lossless check) |
| [db/integrity_tests.sql](../../db/integrity_tests.sql) | Statements the database must reject |

To run everything:

```bash
sqlite3 :memory: ".read db/schema.sql" ".read db/seed.sql" ".read db/queries.sql"
sqlite3 :memory: ".read db/schema.sql" ".read db/seed.sql" ".read db/integrity_tests.sql"
```

All outputs in this document were produced by these commands on SQLite 3.51.

---

## 1. Where the design started

Check-in 1 had two tables:

```
budget_months(month_id, month_label, income, fixed_costs, free_budget)
expenses(expense_id, month_id, amount, category, merchant, expense_date, source)
```

It worked for the first screens, but it had five weaknesses that this check-in fixes:

| # | Weakness in Check-in 1 | Why it matters |
| --- | --- | --- |
| W1 | `free_budget` is stored, but it equals `income − fixed_costs` | Changing one without the other leaves a wrong budget (shown in SQL in section 7) |
| W2 | `fixed_costs` is one number | No way to see which bill changed, or to raise rent from a given month on |
| W3 | `expense_date` and `month_id` both say which month an expense is in | They can disagree: an expense dated 2026-09-02 could point at August |
| W4 | `category` and `merchant` are repeated text | I flagged this in Check-in 1 as the thing to normalize |
| W5 | No users, savings goal, rewards or emergencies | The app now needs all of them |

## 2. How the scope evolved

| Area | Check-in 1 | Check-in 2 |
| --- | --- | --- |
| Accounts | Single user, no login | Several accounts per device, email + password (stored as a hash) |
| Budget | Income − fixed costs | Monthly income − itemized bills − monthly savings goal |
| Bills | One total per month | Itemized bills with history: a rent increase in October leaves June unchanged |
| Expense entry | Amount, category, merchant, date | **Amount and merchant only.** Timestamp is set automatically, and the user confirms on an "Are you sure?" prompt. Saved expenses can never be edited or deleted. |
| Categories | Text on each expense | Removed, to keep entry fast |
| Emergencies | none | Separate records (flat tire, vet visit). They lower health but never make the penguin faint. |
| Rewards | none | Streaks, tokens, shop items in five body slots, one item worn per slot |
| Penguin | Health bar only | Named, colored, mood changes with health |
| Bank email import | Planned for later (`source` column) | Still out of scope, so `source` is removed |
| Account deletion | n/a | Out of scope this semester |

### Business rules

These rules are where the functional dependencies come from.

1. Email and username are each unique per device. Passwords are stored only as hashes.
2. Each user has one penguin, with a name and a color from a fixed palette.
3. Budget periods are calendar months. Each month records its own income and savings goal, so history never changes.
4. A bill's amount applies from the month it starts until a newer amount for that bill starts. Cancelling a bill means a new amount of 0.
5. **Free budget** = income − bills in effect that month − savings goal.
6. **Health %** = (free budget − regular spending − emergency spending) / free budget, never below 0.
7. **Fainted** = regular spending alone ≥ free budget. Emergencies never cause a faint.
8. A healthy month with at least one emergency is shown as an *emergency month* and still counts as healthy.
9. **Streak**: each completed healthy month adds 1, and a fainted month resets it to 0. The current month doesn't count until it ends.
10. **Tokens**: +1 per completed healthy month, plus 3 bonus tokens whenever the streak reaches a multiple of 3.
11. **Shop**: every item has one slot (hat, face, hand, feet, torso) and a fixed token cost. Each item can be bought once per user, and a user wears at most one item per slot.
12. Mood comes from health %: Happy 75+, Content 50+, Tired 25+, Exhausted below 25. A fainted month shows Fainted.

## 3. Sample data

All facts are listed in [sample-data.md](sample-data.md):
- 2 users: Maya with 6 months, Devon with 2
- 35 expenses, 2 emergencies, 9 bills with 10 amounts, 10 shop items, 4 purchases

"Today" is fixed at **2026-11-10** so results never change. Each normalization step below keeps every one of these facts. Section 5.5 counts the rows at each step to prove it.

To keep the tables readable, each step shows the same **tracer rows**:

| Tracer | Why it was picked |
| --- | --- |
| Maya, 2026-06 | An ordinary healthy month |
| Maya, 2026-08 | Two emergencies plus a purchase |
| Maya, 2026-10 | The month rent went up |
| Devon, 2026-11 | Second user, month in progress, Bow Tie bought by both users |

---

## 4. Functional dependencies

Every dependency was checked against the sample data. Data can't prove a dependency, but one counterexample disproves it, so the "does not hold" list matters as much as the main one.

| # | Functional dependency | Meaning |
| --- | --- | --- |
| FD1 | email → username, password_hash | Account details |
| FD2 | username → email | Username is also a candidate key |
| FD3 | email → penguin_name, penguin_color | One penguin per user |
| FD4 | (email, month) → income, savings_goal | Each month keeps its own numbers |
| FD5 | (email, month) → fixed_total, free_budget, health_pct, mood | Stored on the monthly report in UNF, but all computable |
| FD6 | income, fixed_total, savings_goal → free_budget | Rule 5 |
| FD7 | health_pct, free_budget, regular_spent → mood | Rule 12: the mood band for health_pct, unless regular_spent ≥ free_budget (fainted). Health alone is not enough (see below). |
| FD8 | (email, bill_name, since) → bill_amount | An amount that starts in a given month |
| FD9 | (email, month, bill_name) → since | Which version of a bill applies to a month (the latest start ≤ month) |
| FD10 | (email, month, line) → logged_at, amount, merchant | Expense line *n* of a monthly report |
| FD11 | (email, month, line) → logged_at, description, amount | Emergency line *n* of a monthly report |
| FD12 | logged_at → month | The first 7 characters of the timestamp |
| FD13 | item_name → slot, token_cost | Shop prices never change |
| FD14 | (email, item_name) → purchased_at, equipped | One purchase per item per user |
| FD15 | purchased_at → purchase month | The first 7 characters of the timestamp |

**Dependencies that do not hold**, each disproved by the data:

| Proposed FD | Counterexample |
| --- | --- |
| bill_name → bill_amount | Maya's Rent is 1400 *and* 1450, and Devon's Rent is 1100 |
| (email, bill_name) → bill_amount | Maya's Rent changes in 2026-10 |
| merchant → amount | Target: 142.30, 210.00, 118.45, 79.90 |
| item_name → equipped | Devon wears his Bow Tie, Maya does not wear hers |
| month → income | 2026-10 is 3400 for Maya and 2600 for Devon |
| (email, logged_at) → amount | Unique in this data, but two expenses can be logged in the same minute, so it's not a safe key |
| health_pct → mood | Maya's August and September both have health 0.00, but August is Exhausted and September is Fainted. Fainting depends on regular spending, not health. |

---

## 5. Normalization step by step

### 5.1 UNF: the monthly report

The starting point is what the app shows a user each month: one "report" per user per month, with lists inside it. Check-in 1 stored `free_budget`, so the report also stores the computed numbers.

```
MonthlyReport(email, username, password_hash, penguin_name, penguin_color,
              month, income, savings_goal, fixed_total, free_budget, health_pct, mood,
              Bills{bill_name, bill_amount, since},
              Expenses{line, logged_at, amount, merchant},
              Emergencies{line, logged_at, description, amount},
              Purchases{item_name, slot, token_cost, purchased_at, equipped})
```

All 8 reports. The group columns give each list's length, and the full lists are in sample-data.md.

| email | month | income | savings_goal | fixed_total | free_budget | health_pct | mood | Bills | Expenses | Emergencies | Purchases |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| maya@example.com | 2026-06 | 3200 | 200 | 1741 | 1259 | 77.14 | Happy | 5 | 4 | 0 | none |
| maya@example.com | 2026-07 | 3200 | 200 | 1741 | 1259 | 46.92 | Tired | 5 | 5 | 0 | none |
| maya@example.com | 2026-08 | 3200 | 200 | 1753 | 1247 | 0.00 | Exhausted | 6 | 6 | 2 | Beanie |
| maya@example.com | 2026-09 | 3200 | 300 | 1753 | 1147 | 0.00 | Fainted | 6 | 7 | 0 | Sunglasses |
| maya@example.com | 2026-10 | 3400 | 300 | 1803 | 1297 | 69.68 | Content | 6 | 6 | 0 | none |
| maya@example.com | 2026-11 | 3400 | 300 | 1803 | 1297 | 89.41 | Happy | 6 | 3 | 0 | Bow Tie |
| devon@example.com | 2026-10 | 2600 | 150 | 1180 | 1270 | 90.43 | Happy | 3 | 3 | 0 | none |
| devon@example.com | 2026-11 | 2600 | 150 | 1180 | 1270 | 95.36 | Happy | 3 | 1 | 0 | Bow Tie |
| **Total** | | | | | | | | **40** | **35** | **2** | **4** |

Two reports in full:

**Maya, 2026-08**

| Field | Value |
| --- | --- |
| email, username, password_hash | maya@example.com, maya_k, hash_9f2c41 |
| penguin_name, penguin_color | Pebble, Blue |
| month, income, savings_goal | 2026-08, 3200, 200 |
| fixed_total, free_budget, health_pct, mood | 1753, 1247, 0.00, Exhausted |
| Bills | Rent 1400 (since 2026-06); Electric 120 (2026-06); Phone 65 (2026-06); Car Insurance 140 (2026-06); Netflix 16 (2026-06); Spotify 12 (2026-08) |
| Expenses | 1: 2026-08-03 18:05, 62.40, Dillons; 2: 2026-08-05 12:40, 14.25, Chipotle; 3: 2026-08-09 08:18, 48.00, QuikTrip; 4: 2026-08-15 21:30, 120.00, Concert Tickets; 5: 2026-08-21 16:22, 210.00, Target; 6: 2026-08-26 18:47, 92.35, Walmart |
| Emergencies | 1: 2026-08-11 16:40, Flat tire, 180.00; 2: 2026-08-24 10:15, Vet visit, 520.00 |
| Purchases | Beanie, hat, 2 tokens, 2026-08-03 19:10, equipped |

**Devon, 2026-11**

| Field | Value |
| --- | --- |
| email, username, password_hash | devon@example.com, devon_p, hash_b71e08 |
| penguin_name, penguin_color | Waddles, Yellow |
| month, income, savings_goal | 2026-11, 2600, 150 |
| fixed_total, free_budget, health_pct, mood | 1180, 1270, 95.36, Happy |
| Bills | Rent 1100 (since 2026-10); Phone 50 (2026-10); Gym 30 (2026-10) |
| Expenses | 1: 2026-11-06 10:52, 58.90, Aldi |
| Emergencies | none |
| Purchases | Bow Tie, torso, 1 token, 2026-11-03 18:30, equipped |

**Why this is not 1NF:** the Bills, Expenses, Emergencies and Purchases cells each hold a list, so a cell can hold several values.

### 5.2 First Normal Form

**Rule:** every cell holds one value, and every row is identified by a key.

Flattening all four lists into one table creates every combination of a bill, an expense, an emergency and a purchase. Maya's August alone would need 6 × 6 × 2 × 1 = **72 rows** to hold 15 facts, most of them made-up pairings like "Netflix goes with Vet visit." The four lists are independent of each other, so each is flattened into its own relation. Each relation still carries every report column, which keeps the redundancy for 2NF to remove.

| Relation | Key | Rows |
| --- | --- | --- |
| R1 MonthBills(*user cols*, *month cols*, bill_name, bill_amount, since) | (email, month, bill_name) | 40 |
| R2 MonthExpenses(*user cols*, *month cols*, line, logged_at, amount, merchant) | (email, month, line) | 35 |
| R3 MonthEmergencies(*user cols*, *month cols*, line, logged_at, description, amount) | (email, month, line) | 2 |
| R4 Purchases(*user cols*, *month cols*, item_name, slot, token_cost, purchased_at, equipped) | (email, item_name) | 4 |

*User cols* = email, username, password_hash, penguin_name, penguin_color.
*Month cols* = month, income, savings_goal, fixed_total, free_budget, health_pct, mood. In R4, these are for the month the item was bought.

**Choosing the key.** In Check-in 1, `expense_id` was unique on its own, so a single-column key would leave nothing for 2NF to fix: no column could depend on *part* of a one-column key. The monthly report numbers its lines (line 1, 2, 3…), so (email, month, line) is a natural composite key, and it exposes the real partial dependencies.

**R2 MonthExpenses**, tracer rows:

| email | username | password_hash | penguin_name | penguin_color | month | income | savings_goal | fixed_total | free_budget | health_pct | mood | line | logged_at | amount | merchant |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| maya@example.com | maya_k | hash_9f2c41 | Pebble | Blue | 2026-06 | 3200 | 200 | 1741 | 1259 | 77.14 | Happy | 1 | 2026-06-02 17:48 | 85.20 | Dillons |
| maya@example.com | maya_k | hash_9f2c41 | Pebble | Blue | 2026-06 | 3200 | 200 | 1741 | 1259 | 77.14 | Happy | 2 | 2026-06-07 12:15 | 13.75 | Chipotle |
| maya@example.com | maya_k | hash_9f2c41 | Pebble | Blue | 2026-10 | 3400 | 300 | 1803 | 1297 | 69.68 | Content | 6 | 2026-10-27 17:58 | 79.90 | Target |
| devon@example.com | devon_p | hash_b71e08 | Waddles | Yellow | 2026-11 | 2600 | 150 | 1180 | 1270 | 95.36 | Happy | 1 | 2026-11-06 10:52 | 58.90 | Aldi |

**R1 MonthBills**, tracer rows (user columns left out for width; they're the same as in R2):

| email | month | income | savings_goal | fixed_total | free_budget | health_pct | mood | bill_name | bill_amount | since |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| maya@example.com | 2026-06 | 3200 | 200 | 1741 | 1259 | 77.14 | Happy | Rent | 1400 | 2026-06 |
| maya@example.com | 2026-08 | 3200 | 200 | 1753 | 1247 | 0.00 | Exhausted | Spotify | 12 | 2026-08 |
| maya@example.com | 2026-10 | 3400 | 300 | 1803 | 1297 | 69.68 | Content | Rent | 1450 | 2026-10 |
| devon@example.com | 2026-11 | 2600 | 150 | 1180 | 1270 | 95.36 | Happy | Rent | 1100 | 2026-10 |

**R3 MonthEmergencies**, all rows (user columns left out):

| email | month | income | savings_goal | fixed_total | free_budget | health_pct | mood | line | logged_at | description | amount |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| maya@example.com | 2026-08 | 3200 | 200 | 1753 | 1247 | 0.00 | Exhausted | 1 | 2026-08-11 16:40 | Flat tire | 180.00 |
| maya@example.com | 2026-08 | 3200 | 200 | 1753 | 1247 | 0.00 | Exhausted | 2 | 2026-08-24 10:15 | Vet visit | 520.00 |

**R4 Purchases**, all rows (user columns left out):

| email | item_name | slot | token_cost | purchased_at | equipped | month | income | savings_goal | fixed_total | free_budget | health_pct | mood |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| maya@example.com | Beanie | hat | 2 | 2026-08-03 19:10 | yes | 2026-08 | 3200 | 200 | 1753 | 1247 | 0.00 | Exhausted |
| maya@example.com | Sunglasses | face | 3 | 2026-09-05 20:02 | yes | 2026-09 | 3200 | 300 | 1753 | 1147 | 0.00 | Fainted |
| maya@example.com | Bow Tie | torso | 1 | 2026-11-02 21:15 | no | 2026-11 | 3400 | 300 | 1803 | 1297 | 89.41 | Happy |
| devon@example.com | Bow Tie | torso | 1 | 2026-11-03 18:30 | yes | 2026-11 | 2600 | 150 | 1180 | 1270 | 95.36 | Happy |

The tables are now 1NF, but the redundancy is clear. Maya's username appears in **70 rows** (34 bill rows + 31 expense rows + 2 emergency rows + 3 purchase rows), and June's free budget appears in 9.

### 5.3 Second Normal Form

**Rule:** 1NF, and no non-key column depends on only *part* of a composite key.

Partial dependencies found:

| Partial dependency | Where | Fix |
| --- | --- | --- |
| email → user cols (FD1, FD3) | All four relations: email is part of every key | Move to **Users2** |
| (email, month) → month cols (FD4, FD5) | R1, R2, R3: part of (email, month, …) | Move to **Months2** |
| item_name → slot, token_cost (FD13) | R4: part of (email, item_name) | Move to **Items2** |

In R4, the month columns are *not* a partial dependency. The key is (email, item_name), and month is determined by purchased_at, which isn't part of the key. That's a transitive dependency, so it stays until 3NF.

**Users2**(<u>email</u>, username, password_hash, penguin_name, penguin_color): 2 rows

| email | username | password_hash | penguin_name | penguin_color |
| --- | --- | --- | --- | --- |
| maya@example.com | maya_k | hash_9f2c41 | Pebble | Blue |
| devon@example.com | devon_p | hash_b71e08 | Waddles | Yellow |

**Months2**(<u>email, month</u>, income, savings_goal, fixed_total, free_budget, health_pct, mood): 8 rows. Each row holds exactly the values in the first eight columns of the UNF summary table in 5.1, now stored once per month instead of once per bill, expense, emergency and purchase.

**Items2**(<u>item_name</u>, slot, token_cost): 3 rows

| item_name | slot | token_cost |
| --- | --- | --- |
| Beanie | hat | 2 |
| Sunglasses | face | 3 |
| Bow Tie | torso | 1 |

Items2 now exists on its own, so the 7 items nobody has bought yet (Top Hat, Monocle, …) **can finally be stored**. In 1NF they had nowhere to go. That's an insertion anomaly fixed by 2NF.

**MonthBills2**(<u>email, month, bill_name</u>, bill_amount, since): 40 rows. Tracer rows:

| email | month | bill_name | bill_amount | since |
| --- | --- | --- | --- | --- |
| maya@example.com | 2026-06 | Rent | 1400 | 2026-06 |
| maya@example.com | 2026-08 | Rent | 1400 | 2026-06 |
| maya@example.com | 2026-08 | Spotify | 12 | 2026-08 |
| maya@example.com | 2026-10 | Rent | 1450 | 2026-10 |
| devon@example.com | 2026-11 | Rent | 1100 | 2026-10 |

**Expenses2**(<u>email, month, line</u>, logged_at, amount, merchant): 35 rows. Tracer rows:

| email | month | line | logged_at | amount | merchant |
| --- | --- | --- | --- | --- | --- |
| maya@example.com | 2026-06 | 1 | 2026-06-02 17:48 | 85.20 | Dillons |
| maya@example.com | 2026-06 | 2 | 2026-06-07 12:15 | 13.75 | Chipotle |
| maya@example.com | 2026-10 | 6 | 2026-10-27 17:58 | 79.90 | Target |
| devon@example.com | 2026-11 | 1 | 2026-11-06 10:52 | 58.90 | Aldi |

**Emergencies2**(<u>email, month, line</u>, logged_at, description, amount): 2 rows

| email | month | line | logged_at | description | amount |
| --- | --- | --- | --- | --- | --- |
| maya@example.com | 2026-08 | 1 | 2026-08-11 16:40 | Flat tire | 180.00 |
| maya@example.com | 2026-08 | 2 | 2026-08-24 10:15 | Vet visit | 520.00 |

**Purchases2**(<u>email, item_name</u>, purchased_at, equipped, month, income, savings_goal, fixed_total, free_budget, health_pct, mood): 4 rows

| email | item_name | purchased_at | equipped | month | income | savings_goal | fixed_total | free_budget | health_pct | mood |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| maya@example.com | Beanie | 2026-08-03 19:10 | yes | 2026-08 | 3200 | 200 | 1753 | 1247 | 0.00 | Exhausted |
| maya@example.com | Sunglasses | 2026-09-05 20:02 | yes | 2026-09 | 3200 | 300 | 1753 | 1147 | 0.00 | Fainted |
| maya@example.com | Bow Tie | 2026-11-02 21:15 | no | 2026-11 | 3400 | 300 | 1803 | 1297 | 89.41 | Happy |
| devon@example.com | Bow Tie | 2026-11-03 18:30 | yes | 2026-11 | 2600 | 150 | 1180 | 1270 | 95.36 | Happy |

Maya's username is now stored once instead of 70 times.

### 5.4 Third Normal Form

**Rule:** 2NF, and no non-key column depends on another non-key column (no transitive dependencies).

| Relation | Transitive dependency | Fix |
| --- | --- | --- |
| Months2 | (email, month) → income, fixed_total, savings_goal → **free_budget** (FD6) | Drop free_budget and compute it |
| Months2 | (email, month) → health_pct, free_budget → **mood** (FD7, together with regular spending) | Drop mood; store the band rule once as **MoodBands** |
| Months2 | *Derived data, not a transitive FD:* fixed_total and health_pct are totals of rows in *other* relations (MonthBills2, Expenses2, Emergencies2) | Strictly, 3NF doesn't require removing them, since nothing inside Months2 determines them. They're dropped anyway because they're copies of facts stored elsewhere: otherwise every new expense means rewriting the month row (anomaly U3). |
| MonthBills2 | (email, month, bill_name) → **since** → (with email, bill_name) **bill_amount** (FD9, FD8) | Split into **BillAmounts3** and MonthBillVersion |
| Purchases2 | (email, item_name) → **purchased_at** → month → income, savings_goal, … (FD15, FD4) | Drop the month columns; the purchase month comes from purchased_at |

**Months3**(<u>email, month</u>, income, savings_goal): 8 rows

| email | month | income | savings_goal |
| --- | --- | --- | --- |
| maya@example.com | 2026-06 | 3200 | 200 |
| maya@example.com | 2026-07 | 3200 | 200 |
| maya@example.com | 2026-08 | 3200 | 200 |
| maya@example.com | 2026-09 | 3200 | 300 |
| maya@example.com | 2026-10 | 3400 | 300 |
| maya@example.com | 2026-11 | 3400 | 300 |
| devon@example.com | 2026-10 | 2600 | 150 |
| devon@example.com | 2026-11 | 2600 | 150 |

Income repeats (3200 three times in a row), but this is **not** redundancy: by FD4, each row is a separate fact about a separate month. That's why Maya's raise in October doesn't rewrite June.

**MoodBands**(<u>mood</u>, min_health): 4 rows

| mood | min_health |
| --- | --- |
| Happy | 75 |
| Content | 50 |
| Tired | 25 |
| Exhausted | 0 |

Splitting on FD7 first gives a table of observed pairs (77.14 → Happy, 46.92 → Tired…), which is useless for any new health value. It even contradicts itself, because 0.00 appears as both Exhausted and Fainted. The real facts are two *rules*: the faint test (regular spending ≥ free budget, computed in the `month_summary` view) and the bands, stored here. Only the lower bound is stored, because each band ends where the next begins. Storing an upper bound too would be derived data, and it would make overlapping bands possible.

**BillAmounts3**(<u>email, bill_name, since</u>, bill_amount): 10 rows

| email | bill_name | since | bill_amount |
| --- | --- | --- | --- |
| maya@example.com | Rent | 2026-06 | 1400 |
| maya@example.com | Rent | 2026-10 | 1450 |
| maya@example.com | Electric | 2026-06 | 120 |
| maya@example.com | Phone | 2026-06 | 65 |
| maya@example.com | Car Insurance | 2026-06 | 140 |
| maya@example.com | Netflix | 2026-06 | 16 |
| maya@example.com | Spotify | 2026-08 | 12 |
| devon@example.com | Rent | 2026-10 | 1100 |
| devon@example.com | Phone | 2026-10 | 50 |
| devon@example.com | Gym | 2026-10 | 30 |

The other half of the split, **MonthBillVersion**(<u>email, month, bill_name</u>, since), has 40 rows, and every one follows from the rule "the latest start that is ≤ the month" (FD9). Storing it would repeat what BillAmounts3 already says, so the final design keeps it as a calculation (the `month_fixed_costs` view). Going from 40 stored bill rows to 10 is where the rent-history problem is actually solved: a rent increase is now **one new row**.

**Purchases3**(<u>email, item_name</u>, purchased_at, equipped): 4 rows

| email | item_name | purchased_at | equipped |
| --- | --- | --- | --- |
| maya@example.com | Beanie | 2026-08-03 19:10 | yes |
| maya@example.com | Sunglasses | 2026-09-05 20:02 | yes |
| maya@example.com | Bow Tie | 2026-11-02 21:15 | no |
| devon@example.com | Bow Tie | 2026-11-03 18:30 | yes |

**Already in 3NF:**
- **Users2** → Users3: email and username are both candidate keys, and penguin_name and penguin_color depend only on them.
- **Items2** → Items3: item_name is the key.
- **Expenses2** → Expenses3 and **Emergencies2** → Emergencies3: month is part of the key, so FD12 (logged_at → month) points *to* a key column. That doesn't break 3NF, but it is still duplication. Section 5.6 removes it.

### 5.5 Nothing was lost

| Fact | UNF | 1NF | 2NF | 3NF | Final tables |
| --- | --- | --- | --- | --- | --- |
| Users | 2 (inside reports) | in every row | Users2: 2 | Users3: 2 | users 2 + penguins 2 |
| Budget months | 8 reports | in every row | Months2: 8 | Months3: 8 | budget_months 8 |
| Bill amounts | 40 list entries | R1: 40 | MonthBills2: 40 | BillAmounts3: 10 (+ 40 computed) | bill_amounts 10, bills 9 |
| Expenses | 35 list entries | R2: 35 | Expenses2: 35 | Expenses3: 35 | expenses 35 |
| Emergencies | 2 list entries | R3: 2 | Emergencies2: 2 | Emergencies3: 2 | emergencies 2 |
| Purchases | 4 list entries | R4: 4 | Purchases2: 4 | Purchases3: 4 | purchases 4, equipped 3 |
| Shop items | 3 (in purchases) | in R4 | Items2: 3 | Items3: 3 | shop_items 10 (the 7 unbought items added once a table could hold them) |

No fact from the UNF reports was lost at any step. The final schema adds facts that UNF *could not* store: the 7 unbought shop items, the 3 unused colors, the 5 slots and the mood band rule. Those are exactly the insertion anomalies I1–I3 in section 7.

**Lossless-join check 1.** Joining the final tables back together rebuilds R2 MonthExpenses. It returns 35 rows across 8 user-months with the same total spending as the sample data, so the join adds no extra rows and loses none (Q8 in `queries.sql`):

| expense_rows | total_amount | user_months |
| --- | --- | --- |
| 35 | 3389.44 | 8 |

**Lossless-join check 2.** Applying the "latest start ≤ month" rule to the 10 `bill_amounts` rows rebuilds all 40 rows of R1 MonthBills. Their total is the sum of the eight months' fixed costs (2 × 1741 + 2 × 1753 + 2 × 1803 + 2 × 1180 = 12954):

| month_bill_rows | total |
| --- | --- |
| 40 | 12954.0 |

Maya's rent, rebuilt month by month, shows that history is kept:

| month | bill_name | since | amount |
| --- | --- | --- | --- |
| 2026-06 | Rent | 2026-06 | 1400.0 |
| 2026-07 | Rent | 2026-06 | 1400.0 |
| 2026-08 | Rent | 2026-06 | 1400.0 |
| 2026-09 | Rent | 2026-06 | 1400.0 |
| 2026-10 | Rent | 2026-10 | 1450.0 |
| 2026-11 | Rent | 2026-10 | 1450.0 |

**Check 3: the removed computed columns still come back exactly.** `fixed_total`, `free_budget`, `health_pct` and `mood` were dropped in 3NF. The `month_summary` view recomputes them, and they match UNF and the answer key in every row (Q1):

| username | month | fixed_costs | free_budget | regular_spent | emergency_spent | health_pct | mood |
|----------|---------|-------------|-------------|---------------|-----------------|------------|-----------|
| maya_k | 2026-06 | 1741.0 | 1259.0 | 287.75 | 0.0 | 77.14 | Happy |
| maya_k | 2026-07 | 1741.0 | 1259.0 | 668.29 | 0.0 | 46.92 | Tired |
| maya_k | 2026-08 | 1753.0 | 1247.0 | 547.0 | 700.0 | 0.0 | Exhausted |
| maya_k | 2026-09 | 1753.0 | 1147.0 | 1175.35 | 0.0 | 0.0 | Fainted |
| maya_k | 2026-10 | 1803.0 | 1297.0 | 393.3 | 0.0 | 69.68 | Content |
| maya_k | 2026-11 | 1803.0 | 1297.0 | 137.3 | 0.0 | 89.41 | Happy |
| devon_p | 2026-10 | 1180.0 | 1270.0 | 121.55 | 0.0 | 90.43 | Happy |
| devon_p | 2026-11 | 1180.0 | 1270.0 | 58.9 | 0.0 | 95.36 | Happy |

### 5.6 From 3NF relations to the final tables

The 3NF relations above use natural keys like email and item_name so the dependencies are easy to see. The final schema makes these changes, and **none of them adds a new functional dependency**:

| Change | Why |
| --- | --- |
| Surrogate keys (`user_id`, `month_id`, `bill_id`, `item_id`) replace email and names inside foreign keys | A user can change their email without updating every row that refers to them. email and username stay UNIQUE. |
| Users3 split into `users` + `penguins` | Not required by 3NF, since the penguin depends only on the user. The penguin is its own thing in the app, though, with a name, color and mood, and it shows up as a 1:1 relationship in the ER diagram. |
| `bills` (bill name) separate from `bill_amounts` | The bill's name is stored once, so renaming "Netflix" touches one row |
| Expenses and emergencies get a surrogate `expense_id` / `emergency_id`, and `month` becomes a **generated column** computed from `logged_at` | Fixes W3 from Check-in 1. The month is never stored separately from the timestamp, so the two can't disagree. A composite foreign key (user_id, month) → budget_months still ensures the month has been set up. |
| `line` is removed | It only existed to number the report. Order comes from `logged_at`. |
| `colors` and `slots` lookup tables are added | Closes the last insertion anomalies: Pink, Green and Purple exist before anyone picks them. Foreign keys block a typo like "Bleu". |
| `equipped` moves from a yes/no column on purchases to its own table | See below |

**Why `equipped` became its own table.** "One item per slot" can't be enforced with a yes/no column on purchases, because purchases don't know an item's slot. Copying the slot into purchases would bring back item_name → slot, a 3NF violation. So `equipped(user_id, slot_name, item_id)` gets:
- **Primary key (user_id, slot_name):** at most one hat, one face item, and so on.
- **Foreign key (user_id, item_id) → purchases:** you can only wear what you own.
- **Foreign key (item_id, slot_name) → shop_items(item_id, slot_name):** the slot must be the item's real slot.

**Is `equipped` itself 3NF?** It has item_id → slot_name, which looks like the same problem. But the table has two candidate keys, (user_id, slot_name) and (user_id, item_id), so slot_name is a *prime* attribute (part of a candidate key). 3NF allows X → A when A is prime, so the table **is in 3NF**. It is *not* in BCNF, because item_id alone isn't a key. This check-in requires 3NF, and the trade-off is worth it: integrity is enforced by keys rather than by a trigger.

**Final 3NF check.** In every final table, each non-key column depends on the whole key and nothing else. The only computed values (fixed costs, free budget, spending totals, health, mood, streak, tokens) live in views and queries, never in tables.

---

## 6. Entity-Relationship diagram

```mermaid
erDiagram
    users ||--o| penguins : "owns"
    colors ||--o{ penguins : "colors"
    users ||--o{ budget_months : "sets up"
    users ||--o{ bills : "pays"
    bills ||--|{ bill_amounts : "priced by"
    budget_months ||--o{ expenses : "contains"
    budget_months ||--o{ emergencies : "contains"
    users ||--o{ purchases : "makes"
    shop_items ||--o{ purchases : "bought as"
    slots ||--o{ shop_items : "worn in"
    purchases ||--o| equipped : "worn as"
    slots ||--o{ equipped : "filled by"

    users {
        INTEGER user_id PK
        TEXT email UK
        TEXT username UK
        TEXT password_hash
    }
    penguins {
        INTEGER penguin_id PK
        INTEGER user_id FK, UK
        TEXT penguin_name
        TEXT color_name FK
    }
    colors {
        TEXT color_name PK
    }
    budget_months {
        INTEGER month_id PK
        INTEGER user_id FK
        TEXT month "UK with user_id"
        REAL income
        REAL savings_goal
    }
    bills {
        INTEGER bill_id PK
        INTEGER user_id FK
        TEXT bill_name "UK with user_id"
    }
    bill_amounts {
        INTEGER bill_id PK, FK
        TEXT effective_month PK
        REAL amount
    }
    expenses {
        INTEGER expense_id PK
        INTEGER user_id FK
        REAL amount
        TEXT merchant
        TEXT logged_at "set automatically"
        TEXT month FK "computed from logged_at"
    }
    emergencies {
        INTEGER emergency_id PK
        INTEGER user_id FK
        TEXT description
        REAL amount
        TEXT logged_at "set automatically"
        TEXT month FK "computed from logged_at"
    }
    shop_items {
        INTEGER item_id PK
        TEXT item_name UK
        TEXT slot_name FK
        INTEGER token_cost
    }
    slots {
        TEXT slot_name PK
    }
    purchases {
        INTEGER user_id PK, FK
        INTEGER item_id PK, FK
        TEXT purchased_at
    }
    equipped {
        INTEGER user_id PK, FK
        TEXT slot_name PK, FK
        INTEGER item_id FK
    }
    mood_bands {
        TEXT mood_name PK
        REAL min_health UK
    }
```

| Relationship | Cardinality | Meaning |
| --- | --- | --- |
| users – penguins | 1 to 0..1 | Each user has at most one penguin (`UNIQUE user_id`); the app creates it at sign-up |
| colors – penguins | 1 to many | Many penguins can share a color; unused colors still exist |
| users – budget_months | 1 to many | One row per user per calendar month (`UNIQUE (user_id, month)`) |
| users – bills – bill_amounts | 1 to many to many | A bill belongs to one user and has one or more amounts over time |
| budget_months – expenses | 1 to many | Linked by (user_id, month); month is computed from the timestamp |
| budget_months – emergencies | 1 to many | Several emergencies can happen in one month |
| users – shop_items (through purchases) | many to many | Each pair at most once (`PRIMARY KEY (user_id, item_id)`) |
| slots – shop_items | 1 to many | Every item fits exactly one slot |
| purchases – equipped | 1 to 0..1 | An owned item is worn in at most one slot; a slot holds at most one item |
| mood_bands | stand-alone | A rule table read by the `month_summary` view |

---

## 7. Anomalies in the early designs and how 3NF resolves them

### Update anomalies

| # | Anomaly | Example from the sample data | Resolved by |
| --- | --- | --- | --- |
| U1 | Stored free budget goes stale (Check-in 1) | See the SQL below: October's fixed costs change, but free_budget stays 1050 | free_budget is computed in `month_summary`, never stored |
| U2 | Username repeated across rows (1NF) | Changing maya_k means updating **70 rows**. Miss one and Maya has two usernames. | Stored once in `users` |
| U3 | Health and mood rewritten on every expense (UNF/1NF) | Logging one Starbucks coffee in November changes health_pct in all 10 of Maya's November rows across R1–R4 | Health and mood are computed, so a new expense is one insert |
| U4 | Rent increase rewrites history (one rent value per bill) | `UPDATE … SET amount = 1450 WHERE bill_name = 'Rent'` also changes June–September, so their free budgets, health, streak and tokens all change after the fact | A rent increase is a new `bill_amounts` row starting 2026-10, and June still reads 1400 |
| U5 | Expense month vs date mismatch (Check-in 1) | `expense_date = '2026-09-02'` with `month_id = 1` (August) was allowed | `month` is generated from `logged_at`, so it can't disagree |

The Check-in 1 schema, after changing October's fixed costs:

```sql
UPDATE budget_months SET fixed_costs = 2200 WHERE month_label = '2026-10';
SELECT month_label, income, fixed_costs, free_budget,
       income - fixed_costs AS correct_free_budget
FROM budget_months WHERE month_label = '2026-10';
```

| month_label | income | fixed_costs | free_budget | correct_free_budget |
|-------------|--------|-------------|-------------|---------------------|
| 2026-10 | 3200.0 | 2200.0 | 1050.0 | 1000.0 |

The penguin would have $50 more health than the user actually has.

### Insertion anomalies

| # | Anomaly | Example | Resolved by |
| --- | --- | --- | --- |
| I1 | Can't create an account before a month is set up (UNF/1NF) | Every key includes month or item, so a brand-new user with no budget yet has no row | `users` stands alone |
| I2 | Can't add a shop item until someone buys it (1NF) | Top Hat, Monocle and 5 more items have nowhere to go, because R4's key needs a buyer | `shop_items` (from 2NF onward) |
| I3 | Can't offer a color nobody has picked | Pink, Green and Purple appear nowhere | `colors` lookup table |
| I4 | One emergency flag per month can't hold two emergencies (an early idea: `is_emergency` on the month) | Maya's August has a flat tire *and* a vet visit, each with its own amount | `emergencies` table, 1 to many from the month |

### Deletion anomalies

| # | Anomaly | Example | Resolved by |
| --- | --- | --- | --- |
| D1 | Removing a purchase erases the item from the shop (1NF) | Maya is the only buyer of Sunglasses. Deleting her purchase loses its slot (face) and cost (3). | `shop_items` is separate from purchases |
| D2 | Cancelling a bill erases its history | Deleting Spotify's rows to cancel it changes August's fixed costs from 1753 to 1741 and its free budget from 1247 to 1259, rewriting a closed month | Cancelling is a new `bill_amounts` row with amount 0, so past months keep the 12 |
| D3 | Deleting an expense changes a closed month | Removing the 899.00 Apple Store expense would turn September from fainted to healthy and add tokens after the fact | Triggers block every `UPDATE`/`DELETE` on expenses and emergencies |

### The final schema rejects bad data

Output of `db/integrity_tests.sql`:

| Test | Statement | Result |
| --- | --- | --- |
| T1 | Expense in December, which Maya hasn't set up | `FOREIGN KEY constraint failed` |
| T2 | Edit expense 20 from 899.00 to 89.90 | `expenses cannot be edited` |
| T3 | Delete the flat-tire emergency | `emergencies cannot be deleted` |
| T4 | Maya buys a Top Hat (allowed), then equips it as a second hat | `UNIQUE constraint failed: equipped.user_id, equipped.slot_name` |
| T5 | Maya equips Rain Boots she doesn't own | `FOREIGN KEY constraint failed` |
| T6 | Maya wears her Bow Tie (torso) in the feet slot | `FOREIGN KEY constraint failed` |
| T7 | Maya buys the Beanie again | `UNIQUE constraint failed: purchases.user_id, purchases.item_id` |
| T8 | New account `Maya@Example.com` (different capitalization) | `UNIQUE constraint failed: users.email` |
| T9 | A second penguin for Maya | `UNIQUE constraint failed: penguins.user_id` |
| T10 | Two rent amounts starting in 2026-10 | `UNIQUE constraint failed: bill_amounts.bill_id, bill_amounts.effective_month` |
| T11 | Setting up November twice | `UNIQUE constraint failed: budget_months.user_id, budget_months.month` |

---

## 8. Final schema and core queries

<details>
<summary><b>db/schema.sql</b> (tables, constraints, triggers, views)</summary>

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE colors (
    color_name  TEXT PRIMARY KEY
);

CREATE TABLE slots (
    slot_name   TEXT PRIMARY KEY
);

CREATE TABLE mood_bands (
    mood_name   TEXT PRIMARY KEY,
    min_health  REAL NOT NULL UNIQUE CHECK (min_health BETWEEN 0 AND 100)
);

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

CREATE TABLE bill_amounts (
    bill_id          INTEGER NOT NULL,
    effective_month  TEXT    NOT NULL CHECK (effective_month GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
    amount           REAL    NOT NULL CHECK (amount >= 0),
    PRIMARY KEY (bill_id, effective_month),
    FOREIGN KEY (bill_id) REFERENCES bills(bill_id)
);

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

CREATE TRIGGER expenses_no_update BEFORE UPDATE ON expenses
BEGIN SELECT RAISE(ABORT, 'expenses cannot be edited'); END;

CREATE TRIGGER expenses_no_delete BEFORE DELETE ON expenses
BEGIN SELECT RAISE(ABORT, 'expenses cannot be deleted'); END;

CREATE TRIGGER emergencies_no_update BEFORE UPDATE ON emergencies
BEGIN SELECT RAISE(ABORT, 'emergencies cannot be edited'); END;

CREATE TRIGGER emergencies_no_delete BEFORE DELETE ON emergencies
BEGIN SELECT RAISE(ABORT, 'emergencies cannot be deleted'); END;

CREATE TABLE shop_items (
    item_id     INTEGER PRIMARY KEY,
    item_name   TEXT    NOT NULL UNIQUE,
    slot_name   TEXT    NOT NULL,
    token_cost  INTEGER NOT NULL CHECK (token_cost > 0),
    UNIQUE (item_id, slot_name),
    FOREIGN KEY (slot_name) REFERENCES slots(slot_name)
);

CREATE TABLE purchases (
    user_id       INTEGER NOT NULL,
    item_id       INTEGER NOT NULL,
    purchased_at  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
    PRIMARY KEY (user_id, item_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (item_id) REFERENCES shop_items(item_id)
);

CREATE TABLE equipped (
    user_id    INTEGER NOT NULL,
    slot_name  TEXT    NOT NULL,
    item_id    INTEGER NOT NULL,
    PRIMARY KEY (user_id, slot_name),
    FOREIGN KEY (user_id, item_id)   REFERENCES purchases(user_id, item_id),
    FOREIGN KEY (item_id, slot_name) REFERENCES shop_items(item_id, slot_name)
);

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
```

</details>

<details>
<summary><b>db/seed.sql</b> (sample data)</summary>

```sql
INSERT INTO colors VALUES ('Blue'), ('Yellow'), ('Pink'), ('Green'), ('Purple');
INSERT INTO slots VALUES ('hat'), ('face'), ('hand'), ('feet'), ('torso');
INSERT INTO mood_bands VALUES ('Happy', 75), ('Content', 50), ('Tired', 25), ('Exhausted', 0);

INSERT INTO users VALUES
 (1, 'maya@example.com',  'maya_k',  'hash_9f2c41'),
 (2, 'devon@example.com', 'devon_p', 'hash_b71e08');

INSERT INTO penguins VALUES (1, 1, 'Pebble', 'Blue'), (2, 2, 'Waddles', 'Yellow');

INSERT INTO budget_months VALUES
 (1, 1, '2026-06', 3200.00, 200.00), (2, 1, '2026-07', 3200.00, 200.00),
 (3, 1, '2026-08', 3200.00, 200.00), (4, 1, '2026-09', 3200.00, 300.00),
 (5, 1, '2026-10', 3400.00, 300.00), (6, 1, '2026-11', 3400.00, 300.00),
 (7, 2, '2026-10', 2600.00, 150.00), (8, 2, '2026-11', 2600.00, 150.00);

INSERT INTO bills VALUES
 (1, 1, 'Rent'), (2, 1, 'Electric'), (3, 1, 'Phone'), (4, 1, 'Car Insurance'),
 (5, 1, 'Netflix'), (6, 1, 'Spotify'), (7, 2, 'Rent'), (8, 2, 'Phone'), (9, 2, 'Gym');

INSERT INTO bill_amounts VALUES
 (1, '2026-06', 1400.00), (1, '2026-10', 1450.00), (2, '2026-06', 120.00),
 (3, '2026-06', 65.00),   (4, '2026-06', 140.00),  (5, '2026-06', 16.00),
 (6, '2026-08', 12.00),   (7, '2026-10', 1100.00), (8, '2026-10', 50.00),
 (9, '2026-10', 30.00);

INSERT INTO expenses (expense_id, user_id, amount, merchant, logged_at) VALUES
 (1,  1,  85.20, 'Dillons',         '2026-06-02 17:48'),
 (2,  1,  13.75, 'Chipotle',        '2026-06-07 12:15'),
 (3,  1,  46.50, 'QuikTrip',        '2026-06-12 08:02'),
 (4,  1, 142.30, 'Target',          '2026-06-20 15:31'),
 (5,  1,  96.40, 'Walmart',         '2026-07-01 18:20'),
 (6,  1,  58.60, 'Olive Garden',    '2026-07-09 19:44'),
 (7,  1, 389.99, 'Best Buy',        '2026-07-15 14:07'),
 (8,  1,  52.00, 'QuikTrip',        '2026-07-22 07:55'),
 (9,  1,  71.30, 'Dillons',         '2026-07-29 17:12'),
 (10, 1,  62.40, 'Dillons',         '2026-08-03 18:05'),
 (11, 1,  14.25, 'Chipotle',        '2026-08-05 12:40'),
 (12, 1,  48.00, 'QuikTrip',        '2026-08-09 08:18'),
 (13, 1, 120.00, 'Concert Tickets', '2026-08-15 21:30'),
 (14, 1, 210.00, 'Target',          '2026-08-21 16:22'),
 (15, 1,  92.35, 'Walmart',         '2026-08-26 18:47'),
 (16, 1,  75.10, 'Dillons',         '2026-09-02 17:36'),
 (17, 1,  22.80, 'Chipotle',        '2026-09-06 12:28'),
 (18, 1,  54.30, 'Olive Garden',    '2026-09-12 19:51'),
 (19, 1,  41.00, 'QuikTrip',        '2026-09-18 07:49'),
 (20, 1, 899.00, 'Apple Store',     '2026-09-20 13:10'),
 (21, 1,  18.40, 'Chipotle',        '2026-09-25 12:03'),
 (22, 1,  64.75, 'Dillons',         '2026-09-28 18:26'),
 (23, 1,  88.65, 'Walmart',         '2026-10-01 18:14'),
 (24, 1,   9.50, 'Starbucks',       '2026-10-02 08:37'),
 (25, 1,  35.00, 'Movie Theater',   '2026-10-03 20:15'),
 (26, 1,  61.80, 'Olive Garden',    '2026-10-14 19:22'),
 (27, 1, 118.45, 'Target',          '2026-10-19 15:45'),
 (28, 1,  79.90, 'Target',          '2026-10-27 17:58'),
 (29, 1,  82.15, 'Walmart',         '2026-11-01 18:33'),
 (30, 1,   7.85, 'Starbucks',       '2026-11-04 08:41'),
 (31, 1,  47.30, 'QuikTrip',        '2026-11-07 07:59'),
 (32, 2,  64.10, 'Aldi',            '2026-10-03 11:20'),
 (33, 2,  22.45, 'Panera',          '2026-10-12 12:47'),
 (34, 2,  35.00, 'Escape Room',     '2026-10-25 19:05'),
 (35, 2,  58.90, 'Aldi',            '2026-11-06 10:52');

INSERT INTO emergencies (emergency_id, user_id, description, amount, logged_at) VALUES
 (1, 1, 'Flat tire', 180.00, '2026-08-11 16:40'),
 (2, 1, 'Vet visit', 520.00, '2026-08-24 10:15');

INSERT INTO shop_items VALUES
 (1, 'Beanie', 'hat', 2),          (2, 'Top Hat', 'hat', 5),
 (3, 'Sunglasses', 'face', 3),     (4, 'Monocle', 'face', 4),
 (5, 'Ice Cream Cone', 'hand', 1), (6, 'Fishing Rod', 'hand', 3),
 (7, 'Rain Boots', 'feet', 3),     (8, 'Bow Tie', 'torso', 1),
 (9, 'Scarf', 'torso', 2),         (10, 'Hoodie', 'torso', 4);

INSERT INTO purchases VALUES
 (1, 1, '2026-08-03 19:10'), (1, 3, '2026-09-05 20:02'),
 (1, 8, '2026-11-02 21:15'), (2, 8, '2026-11-03 18:30');

INSERT INTO equipped VALUES (1, 'hat', 1), (1, 'face', 3), (2, 'torso', 8);
```

</details>

### Streak and tokens: the hardest query

A streak is a run of consecutive healthy months. A running count of faints gives every month a "faint run" number: months after the same faint share a number, and each faint starts a new one. Numbering the healthy months inside each run gives the streak length. Every third month of a streak earns the bonus.

```sql
WITH done AS (
    SELECT user_id, month, fainted, emergency_count
    FROM month_summary
    WHERE month < substr(:today, 1, 7)          -- completed months only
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
```

| username | month | result | streak | tokens_earned |
|----------|---------|---------------------------|--------|---------------|
| maya_k | 2026-06 | Healthy | 1 | 1 |
| maya_k | 2026-07 | Healthy | 2 | 1 |
| maya_k | 2026-08 | Healthy (emergency month) | 3 | 4 |
| maya_k | 2026-09 | Fainted | 0 | 0 |
| maya_k | 2026-10 | Healthy | 1 | 1 |
| devon_p | 2026-10 | Healthy | 1 | 1 |

### The other screens' results (full SQL in `db/queries.sql`)

**Penguin screen** (Q2):

| username | penguin_name | color_name | health_pct | mood |
|----------|--------------|------------|------------|-------|
| maya_k | Pebble | Blue | 89.41 | Happy |
| devon_p | Waddles | Yellow | 95.36 | Happy |

**Token balance** (Q4), **current streak** (Q5):

| username | earned | spent | balance | current_streak |
|----------|--------|-------|---------|----------------|
| maya_k | 7 | 6 | 1 | 1 |
| devon_p | 1 | 1 | 0 | 1 |

**Outfit** (Q6): Maya wears the Sunglasses (face) and the Beanie (hat). Devon wears the Bow Tie (torso).

**Shop** (Q7): with 1 token, the only item Maya can afford that she doesn't already own is the Ice Cream Cone (hand, 1 token).

All of these match the answer key in [sample-data.md](sample-data.md).

---

## 9. The problem-solving journey

I started out thinking the main job was the one I flagged in Check-in 1: repeated category and merchant text. Writing the 12 business rules first showed the real gap was whole missing entities. The challenges, in the order I hit them:

| # | Challenge | First idea | What I ended up doing |
| --- | --- | --- | --- |
| 1 | Scope | Include bank-email import | Moved it out of scope: duplicate emails, refunds and double-counted rent had nothing to do with normalization |
| 2 | Emergencies | A yes/no flag on the month | Their own table, since August has two emergencies (I4). The cost lives on the emergency row, so the faint check reads only regular expenses. |
| 3 | Expense entry | Amount, category, merchant, date | Amount + merchant with an automatic local timestamp. Category is gone; merchant stays text because nothing depends on it. |
| 4 | Rent history | Copy every bill into every month | One row per amount with a start month. My first sketch also had an end month, but it always equals the next row's start month, so it was derived data and the only way amounts could overlap. Dropping it fixed both. The mood bands use the same idea. |
| 5 | Tokens | Store a balance | Computed, because a stored balance goes stale like Check-in 1's free_budget (U1). Edits could take back spent tokens, so I considered locking past months, then replaced that with a confirmation prompt plus triggers that block every edit and delete. |
| 6 | Conflicting rules | Block every delete | Blocking deletes also made account deletion impossible, so account deletion is out of scope this semester |
| 7 | Time zones | `CURRENT_TIMESTAMP` | That's UTC, so a 9 pm purchase on October 31 would land in November. Switched to local time. |
| 8 | 1NF key | `expense_id` | A single-column key left 2NF nothing to fix, so I keyed by (email, month, line). One flat table would have needed 72 rows for August alone, so each list got its own relation. |
| 9 | One item per slot | Equipped flag on purchases | A flag can't enforce it, and copying the slot onto purchases breaks 3NF. A separate `equipped` table with composite foreign keys works, and it's 3NF but not BCNF (slot_name is part of a candidate key). |
| 10 | Check-in 1's month + date | Keep both columns | A generated `month` column plus a foreign key on it: they can't disagree, and the month must still exist |

### Reflection

Most of my problems weren't repeated text. They came from storing things that could be computed like free budget, health, mood, token balance, a bill's end month. The fix was store each fact once and compute the rest. The opposite surprise was that repetition isn't always redundancy. Maya's income of 3200 appears in three months, but (email, month) → income makes each row its own fact, and that's what keeps history intact after her raise.

Testing dependencies against sample data changed how I worked. Dependencies that sounded true ("a bill name determines its amount," "health determines mood") fell apart against a single row. If I started over, I'd write the rules and sample data first and draw tables last, and I'd look for structural fixes before adding triggers.

---

## 10. AI usage log

This check-in used AI more than my Check-in 1 plan described. Claude Code (in VS Code) helped plan the work, asked clarifying questions about the app, laid out trade-offs, and drafted this document, the SQL files and the sample data based on the decisions I made. Every SQL output shown was produced by running the files in SQLite 3.51.

| Step | What I asked | What I decided or learned |
| --- | --- | --- |
| Planning | A plan for Check-in 2 from the requirements and my Check-in 1 README | Build the sample data and answer key first; keep tracer rows through every step |
| Requirements | Asked to be quizzed with questions about the app | Monthly periods, history kept per month, savings goal per month, emergencies as their own records, tokens per healthy month plus a bonus every 3 months, one item per slot, multiple users per device |
| Scope | Discussed bank-email import | Moved it out of scope; manual entry only |
| Emergency storage | Options for where the amount lives | On the emergency row, so emergencies never cause a faint |
| Bill history | Pros and cons of a copy per month vs start months | Start months; removed the end month after seeing it was derived |
| Tokens | Pros and cons of computing vs a ledger | Compute everything; took-back tokens solved by never allowing edits |
| Expense entry | Whether amount + vendor + date works | Amount + merchant only; automatic local timestamp; confirmation prompt |
| Immutability | Conflict with account deletion | Account deletion out of scope |
| Equipped items | How to enforce one item per slot | Separate `equipped` table with composite foreign keys; learned 3NF vs BCNF |
| Write-up | Asked Claude Code to produce the outline from these decisions | I review, filled in the info, and check before submitting |

---

## 11. Known limitations

- **The database doesn't check that a user can afford an item.** The app runs the balance query (Q4) before saving a purchase. A trigger could enforce it later.
- **Streaks assume every month is set up.** The app creates each new month automatically, carrying over income and savings goal, so there are no gaps.
- **A mistyped expense can't be fixed.** A future version could add *correction* entries (a negative adjustment) instead of editing, the way accounting systems do, so history stays intact.
- **Money is stored as REAL** to match Check-in 1. Storing whole cents as INTEGER would avoid floating-point rounding, and every query rounds to 2 decimals in the meantime.
- **Password hashing happens in the app.** The sample hashes are placeholders.
- **Account deletion and bank-email import** are out of scope this semester.
