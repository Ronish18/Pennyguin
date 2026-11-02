# Check-in 2: Sample Data and Answer Key

These are the facts used in every normalization step (UNF → 1NF → 2NF → 3NF). Each step must keep every fact below, and the final queries must reproduce the answer key exactly.

The data is written as plain facts, not tables from a schema, because the schema is what normalization produces. The `#` numbers are only for referring to rows in this document.

**"Today" for every calculation: 2026-11-10.** Months before November are completed, and November is in progress.

**Saved records never change.** Expenses and emergencies cannot be edited or deleted after the user confirms them, and the database enforces this with triggers. Deleting an account is out of scope this semester, so no delete is ever needed.

## Users and penguins

| User | Email | Username | Password hash (placeholder) | Penguin name | Penguin color |
| --- | --- | --- | --- | --- | --- |
| Maya | maya@example.com | maya_k | `hash_9f2c41` | Pebble | Blue |
| Devon | devon@example.com | devon_p | `hash_b71e08` | Waddles | Yellow |

## Reference lists

**Penguin colors:** Blue, Yellow, Pink, Green, Purple (Pink, Green and Purple are not used by anyone yet)

**Body slots:** hat, face, hand, feet, torso

**Mood bands** (applied to health %; a fainted month always shows Fainted):

| Health % | Mood |
| --- | --- |
| 75 to 100 | Happy |
| 50 to under 75 | Content |
| 25 to under 50 | Tired |
| 0 to under 25 | Exhausted |

**Shop items:**

| Item | Slot | Token cost |
| --- | --- | --- |
| Beanie | hat | 2 |
| Top Hat | hat | 5 |
| Sunglasses | face | 3 |
| Monocle | face | 4 |
| Ice Cream Cone | hand | 1 |
| Fishing Rod | hand | 3 |
| Rain Boots | feet | 3 |
| Bow Tie | torso | 1 |
| Scarf | torso | 2 |
| Hoodie | torso | 4 |

## Budget months

| User | Month | Monthly income | Savings goal |
| --- | --- | --- | --- |
| Maya | 2026-06 | 3200.00 | 200.00 |
| Maya | 2026-07 | 3200.00 | 200.00 |
| Maya | 2026-08 | 3200.00 | 200.00 |
| Maya | 2026-09 | 3200.00 | 300.00 |
| Maya | 2026-10 | 3400.00 | 300.00 |
| Maya | 2026-11 | 3400.00 | 300.00 |
| Devon | 2026-10 | 2600.00 | 150.00 |
| Devon | 2026-11 | 2600.00 | 150.00 |

Maya raises her savings goal in September and gets a raise in October. Earlier months keep their old values.

## Fixed bills (with history)

Each amount applies from its start month until a newer amount for the same bill begins.

| User | Bill | Amount | Starting month |
| --- | --- | --- | --- |
| Maya | Rent | 1400.00 | 2026-06 |
| Maya | Rent | 1450.00 | 2026-10 |
| Maya | Electric | 120.00 | 2026-06 |
| Maya | Phone | 65.00 | 2026-06 |
| Maya | Car Insurance | 140.00 | 2026-06 |
| Maya | Netflix | 16.00 | 2026-06 |
| Maya | Spotify | 12.00 | 2026-08 |
| Devon | Rent | 1100.00 | 2026-10 |
| Devon | Phone | 50.00 | 2026-10 |
| Devon | Gym | 30.00 | 2026-10 |

## Expenses (manual entry)

The user enters only the amount and the merchant, then confirms on an "Are you sure?" prompt. The timestamp is set automatically to the device's local time when the expense is saved. Once saved, an expense can never be edited or deleted.

| # | User | Logged at (local time) | Amount | Merchant |
| --- | --- | --- | --- | --- |
| 1 | Maya | 2026-06-02 17:48 | 85.20 | Dillons |
| 2 | Maya | 2026-06-07 12:15 | 13.75 | Chipotle |
| 3 | Maya | 2026-06-12 08:02 | 46.50 | QuikTrip |
| 4 | Maya | 2026-06-20 15:31 | 142.30 | Target |
| 5 | Maya | 2026-07-01 18:20 | 96.40 | Walmart |
| 6 | Maya | 2026-07-09 19:44 | 58.60 | Olive Garden |
| 7 | Maya | 2026-07-15 14:07 | 389.99 | Best Buy |
| 8 | Maya | 2026-07-22 07:55 | 52.00 | QuikTrip |
| 9 | Maya | 2026-07-29 17:12 | 71.30 | Dillons |
| 10 | Maya | 2026-08-03 18:05 | 62.40 | Dillons |
| 11 | Maya | 2026-08-05 12:40 | 14.25 | Chipotle |
| 12 | Maya | 2026-08-09 08:18 | 48.00 | QuikTrip |
| 13 | Maya | 2026-08-15 21:30 | 120.00 | Concert Tickets |
| 14 | Maya | 2026-08-21 16:22 | 210.00 | Target |
| 15 | Maya | 2026-08-26 18:47 | 92.35 | Walmart |
| 16 | Maya | 2026-09-02 17:36 | 75.10 | Dillons |
| 17 | Maya | 2026-09-06 12:28 | 22.80 | Chipotle |
| 18 | Maya | 2026-09-12 19:51 | 54.30 | Olive Garden |
| 19 | Maya | 2026-09-18 07:49 | 41.00 | QuikTrip |
| 20 | Maya | 2026-09-20 13:10 | 899.00 | Apple Store |
| 21 | Maya | 2026-09-25 12:03 | 18.40 | Chipotle |
| 22 | Maya | 2026-09-28 18:26 | 64.75 | Dillons |
| 23 | Maya | 2026-10-01 18:14 | 88.65 | Walmart |
| 24 | Maya | 2026-10-02 08:37 | 9.50 | Starbucks |
| 25 | Maya | 2026-10-03 20:15 | 35.00 | Movie Theater |
| 26 | Maya | 2026-10-14 19:22 | 61.80 | Olive Garden |
| 27 | Maya | 2026-10-19 15:45 | 118.45 | Target |
| 28 | Maya | 2026-10-27 17:58 | 79.90 | Target |
| 29 | Maya | 2026-11-01 18:33 | 82.15 | Walmart |
| 30 | Maya | 2026-11-04 08:41 | 7.85 | Starbucks |
| 31 | Maya | 2026-11-07 07:59 | 47.30 | QuikTrip |
| 32 | Devon | 2026-10-03 11:20 | 64.10 | Aldi |
| 33 | Devon | 2026-10-12 12:47 | 22.45 | Panera |
| 34 | Devon | 2026-10-25 19:05 | 35.00 | Escape Room |
| 35 | Devon | 2026-11-06 10:52 | 58.90 | Aldi |

## Emergencies

Entered like an expense: the user provides a description and an amount and confirms on the same "Are you sure?" prompt. The timestamp is set automatically, and a saved emergency can never be edited or deleted.

| # | User | Logged at (local time) | Description | Amount |
| --- | --- | --- | --- | --- |
| E1 | Maya | 2026-08-11 16:40 | Flat tire | 180.00 |
| E2 | Maya | 2026-08-24 10:15 | Vet visit | 520.00 |

## Shop purchases and equipped items

| User | Purchased at (local time) | Item | Tokens paid | Equipped |
| --- | --- | --- | --- | --- |
| Maya | 2026-08-03 19:10 | Beanie | 2 | yes (hat) |
| Maya | 2026-09-05 20:02 | Sunglasses | 3 | yes (face) |
| Maya | 2026-11-02 21:15 | Bow Tie | 1 | no |
| Devon | 2026-11-03 18:30 | Bow Tie | 1 | yes (torso) |

---

## Answer key

### Rules used

- Fixed costs = the sum of each bill's most recent amount that started on or before the month
- Free budget = income − fixed costs − savings goal
- Health % = (free budget − regular spending − emergency spending) / free budget × 100, with a floor of 0
- Fainted = regular spending ≥ free budget (emergencies never cause a faint)
- Streak: each completed month that is not fainted adds 1; a fainted month resets it to 0; the month in progress does not count
- Tokens: +1 for each completed month that is not fainted, and +3 more whenever the streak reaches a multiple of 3. They are credited on the 1st of the following month.

### Month by month

| User | Month | Fixed | Free budget | Regular spent | Emergency spent | Health % | Mood | Result | Streak | Tokens earned |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Maya | 2026-06 | 1741.00 | 1259.00 | 287.75 | 0.00 | 77.14 | Happy | Healthy | 1 | 1 |
| Maya | 2026-07 | 1741.00 | 1259.00 | 668.29 | 0.00 | 46.92 | Tired | Healthy | 2 | 1 |
| Maya | 2026-08 | 1753.00 | 1247.00 | 547.00 | 700.00 | 0.00 | Exhausted | Healthy (emergency month) | 3 | 1 + 3 bonus |
| Maya | 2026-09 | 1753.00 | 1147.00 | 1175.35 | 0.00 | 0.00 | Fainted | Fainted | 0 | 0 |
| Maya | 2026-10 | 1803.00 | 1297.00 | 393.30 | 0.00 | 69.68 | Content | Healthy | 1 | 1 |
| Maya | 2026-11 | 1803.00 | 1297.00 | 137.30 | 0.00 | 89.41 | Happy | In progress | n/a | 0 |
| Devon | 2026-10 | 1180.00 | 1270.00 | 121.55 | 0.00 | 90.43 | Happy | Healthy | 1 | 1 |
| Devon | 2026-11 | 1180.00 | 1270.00 | 58.90 | 0.00 | 95.36 | Happy | In progress | n/a | 0 |

### Token balance over time

| User | Date | Event | Change | Balance |
| --- | --- | --- | --- | --- |
| Maya | 2026-07-01 | June healthy | +1 | 1 |
| Maya | 2026-08-01 | July healthy | +1 | 2 |
| Maya | 2026-08-03 | Bought Beanie | −2 | 0 |
| Maya | 2026-09-01 | August healthy + 3-month milestone | +4 | 4 |
| Maya | 2026-09-05 | Bought Sunglasses | −3 | 1 |
| Maya | 2026-10-01 | September fainted | 0 | 1 |
| Maya | 2026-11-01 | October healthy | +1 | 2 |
| Maya | 2026-11-02 | Bought Bow Tie | −1 | 1 |
| Devon | 2026-11-01 | October healthy | +1 | 1 |
| Devon | 2026-11-03 | Bought Bow Tie | −1 | 0 |

### Current state (as of 2026-11-10)

| | Maya | Devon |
| --- | --- | --- |
| Current health | 89.41% (Happy) | 95.36% (Happy) |
| Current streak | 1 | 1 |
| Tokens earned / spent / balance | 7 / 6 / 1 | 1 / 1 / 0 |
| Equipped | Beanie (hat), Sunglasses (face) | Bow Tie (torso) |
| Owned but not equipped | Bow Tie | none |
| Affordable items not yet owned | Ice Cream Cone | none |

### Row counts to preserve through every step

| Fact | Count |
| --- | --- |
| Users / penguins | 2 / 2 |
| Budget months | 8 |
| Bill amount records | 10 (9 distinct bills; Maya's Rent has 2 amounts) |
| Expenses | 35 |
| Emergencies | 2 |
| Purchases | 4 |
| Equipped items | 3 |
| Distinct merchants | 14 (11 Maya, 3 Devon; none shared) |
| Colors / slots / shop items / mood bands | 5 / 5 / 10 / 4 |

## Test cases built into this data

| Situation | Where | What it tests |
| --- | --- | --- |
| Three healthy months in a row, then a milestone | Maya Jun–Aug | Streak count, +3 bonus |
| Two emergencies in one month | Maya Aug (E1, E2) | One month can have several emergencies |
| Health reaches 0 without fainting | Maya Aug (547 regular spending is under 1247; the emergencies push health to 0) | Rule that emergencies never cause a faint |
| Fainted month | Maya Sep (1175.35 ≥ 1147) | Streak reset, no token |
| Savings goal change | Maya Sep (200 → 300) | Months keep their own savings goal |
| Income change | Maya Oct (3200 → 3400) | Months keep their own income |
| Rent increase | Maya Oct (1400 → 1450) | Earlier months keep the old rent |
| Bill added later | Maya Spotify from Aug | A bill that has no amount for earlier months |
| Month in progress | Nov for both users | No token or streak credit before the month ends |
| Same bill name for different users | Rent and Phone (Maya and Devon) | Bills belong to a user |
| Same item bought by two users | Bow Tie | Many users to many items |
| Item owned but not equipped | Maya's Bow Tie | Owning an item is separate from wearing it |
| Same merchant many times | QuikTrip ×5, Dillons ×5, Target ×4… | Repeated text, which raises the question of whether merchant needs its own table |
| Unique timestamps | No two expenses share a timestamp | Timestamp alone is still not a safe key (two users could log in the same minute) |
| Unused colors and items | Pink, Green, Purple, Top Hat… | Insertion anomalies in a single flat table |
| Expenses carried over from Check-in 1 | #10–13 and #16–19 copy Check-in 1's Aug and Sep expenses; #23–25 copy its Oct expenses | Keeps the data continuous with Check-in 1 |
