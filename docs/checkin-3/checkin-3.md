# Check-in 3: High-Level Integration and Demonstration

**Pennyguin**: a penguin whose health is your free spending money for the month.

| File | What it holds |
| --- | --- |
| This document | Architecture, the ORM layer, front-end validation, testing, and the abstraction roadblocks |
| [test-cases.md](test-cases.md) | The 13 required test cases. The demo video follows them in order |
| [demo-script.md](demo-script.md) | The narrated demo video, about 7 minutes. `npm run demo` in `mobile/` runs it segment by segment |
| [ai-log.md](ai-log.md) | Every Claude Code session: prompt, files changed, what I checked |
| [mobile/](../../mobile) | The Expo app (iOS, React Native, SDK 58) |
| [mobile/.maestro/](../../mobile/.maestro) | Automated UI tests, one flow per test case |

To run the app and the tests:

```bash
cd mobile && npm install
npx expo start --ios                 # opens in Expo Go on the iOS simulator
maestro test .maestro/tc*.yaml        # in a second terminal, see .maestro/README.md
```

All 13 test cases pass on the iOS 26.4 simulator (iPhone 17 Pro).

---

## 1. Architecture

```mermaid
flowchart TD
    UI["Screens<br/>src/app/*.tsx (Expo Router)"]
    V["Front-end checks<br/>src/lib/validation.ts"]
    DA["Data access<br/>src/db/accounts, months, spending, summary, history, shop"]
    ORM["Drizzle ORM<br/>src/db/schema.ts · query builder · sql tag"]
    E["Error mapping<br/>src/lib/dbErrors.ts"]
    DRV["expo-sqlite<br/>src/db/client.ts: PRAGMA foreign_keys = ON, SQL logger"]
    DB[("pennyguin.db<br/>Check-in 2 schema: constraints, triggers, views")]
    M["Migrations<br/>drizzle/0000_init.sql = db/schema.sql<br/>drizzle/0001_lookup_data.sql"]

    UI --> V
    V -- "valid input only" --> DA
    DA --> ORM --> DRV --> DB
    M -- "run once on launch" --> DB
    DB -- "constraint error" --> DRV --> ORM -- "DrizzleQueryError" --> E --> UI
```

There are three layers, and each one has a single job:

1. **Screens** collect input and show results. They never contain SQL or business rules.
2. **Data access** (`src/db/*.ts`) has one function per thing the app does (`createUser`, `createFirstMonth`, `addExpense`, `buyItem`, …). Each one is a Drizzle query, or raw SQL through Drizzle where the query builder isn't enough.
3. **SQLite** still enforces everything from Check-in 2. The app runs my `db/schema.sql` unchanged as its first migration (section 2.1), so the CHECK constraints, foreign keys, immutability triggers and the `month_summary` view are the same ones I normalized and tested.

The health %, mood, fainted flag, streak and token balance are never computed in JavaScript. They come from the view or from SQL, the same way Check-in 2 decided to compute them instead of storing them.

## 2. The ORM layer

### 2.1 Why the migrations are hand-written

drizzle-kit can generate `CREATE TABLE` statements from `schema.ts`, but it can't generate my triggers, `GLOB` checks, `COLLATE NOCASE` or views. Those carry a lot of the Check-in 2 design, especially the triggers that make spending immutable. So `drizzle/0000_init.sql` is `db/schema.sql` split on `--> statement-breakpoint`, and `schema.ts` only describes the tables so Drizzle can type the queries.

The breakpoints matter: the Expo driver prepares one statement at a time, so without them only the first `CREATE TABLE` would run.

### 2.2 Features → queries

Each SQL statement below is copied from the app's SQL log (section 5.1 explains the logger).

| Feature | Function | Drizzle call | SQL it generates |
| --- | --- | --- | --- |
| Sign up | `createUser` | `insert(users).values(...).returning(...)` | `insert into "users" ("user_id", "email", "username", "password_hash") values (null, ?, ?, ?) returning "user_id", "username"` |
| Month setup | `createFirstMonth` | `db.transaction` around three inserts | `begin` · `insert into "budget_months" …` · `insert into "bills" … returning "bill_id"` · `insert into "bill_amounts" …` · `commit` |
| Home screen | `getMonthSummary` | `select().from(monthSummary)` (the view) `.limit(1)` | `select "month_id", …, "mood" from "month_summary" where ("month_summary"."user_id" = ? and "month_summary"."month" = ?) limit ?` |
| Log expense | `addExpense` | `insert(expenses).values({ userId, amount, merchant })` | `insert into "expenses" ("expense_id", "user_id", "amount", "merchant", "logged_at") values (null, ?, ?, ?, (datetime('now', 'localtime')))` |
| History | `getHistory`, `getTokens` | raw SQL with `sql\`…\``, run by `db.all` / `db.get` | Q3–Q5 from `db/queries.sql`, with window functions (section 5.4) |
| Wear an item | `wearItem` | `insert(equipped)…onConflictDoUpdate(...)` | `insert into "equipped" (…) values (?, ?, ?) on conflict ("user_id", "slot_name") do update set "item_id" = ?` |

Every value is a bound `?` parameter, including in the raw SQL (Drizzle's `sql` tag turns `${userId}` into a parameter, not text). No user input is ever pasted into SQL.

## 3. Front-end integrity

Bad input is stopped in two layers. The app checks first so it can show a clear message under the field. The database checks again so nothing invalid can be saved even if the app has a bug.

### 3.1 App checks that mirror the database

`src/lib/validation.ts` is written to agree with the CHECK constraints:

| Input | App check (`validation.ts`) | Database backup (`db/schema.sql`) |
| --- | --- | --- |
| Expense / emergency amount | `checkMoney`: number, > 0, at most 2 decimals, ≤ $1,000,000 | `CHECK (amount > 0)` |
| Income | `checkMoney` | `CHECK (income > 0)` |
| Savings goal, bill amount | `checkMoney(…, { allowZero: true })` | `CHECK (savings_goal >= 0)`, `CHECK (amount >= 0)` |
| Merchant, emergency description, penguin name | `checkText`: not blank after trimming, length limit | `CHECK (length(trim(merchant)) > 0)` |
| Email, username | format and length | `UNIQUE … COLLATE NOCASE` |
| Penguin color | only colors read from the `colors` table can be picked | foreign key to `colors` |

### 3.2 Rules only the app can check

Some rules span several tables or depend on computed values, so no constraint can enforce them. Check-in 2 listed some of these as known limitations:

| Rule | Why the database can't check it | What the app does |
| --- | --- | --- |
| Free budget > $0 | It's `income − bills − savings`, spread over three tables | Month setup blocks it with "Bills ($900.00) and savings ($200.00) use up all of your income." `month_summary` divides by the free budget, so $0 would break health |
| Enough tokens to buy | The balance is computed from streaks | Checked before showing the confirmation, then again inside the purchase transaction |
| Spending can't be undone | The triggers block edits, so a typo is permanent | "Are you sure? Log $50.00 at Dillons? This can't be edited or deleted later." |
| A month is saved completely or not at all | Month, bills and amounts are separate inserts | One transaction |

### 3.3 When the database still says no

Some errors can only come from the database. For example, two people can't sign up with the same email, but the app can't know an email is taken until it tries the insert. `src/lib/dbErrors.ts` maps those errors to readable messages, and the screen shows them instead of crashing:

| SQLite error | Shown to the user |
| --- | --- |
| `UNIQUE constraint failed: users.email` | That email is already registered. |
| `UNIQUE constraint failed: users.username` | That username is taken. |
| `FOREIGN KEY constraint failed` | That doesn't match anything saved yet. Set up this month first. |
| `expenses cannot be edited` (trigger) | Saved spending can't be changed. |

Getting this to work is the main roadblock in section 5.

### 3.4 Handling data securely

- Passwords are hashed with SHA-256 and a random 16-byte salt per user (`expo-crypto`) and stored as `salt:hash`. The plain password is never stored or logged.
- Every query uses bound parameters.
- The SQL logger replaces params with `?` on any query that touches `password_hash`.
- Error messages shown to the user never include SQL or parameter values (section 5.1 explains why this needed care).

## 4. Testing

The 13 test cases are in [test-cases.md](test-cases.md). Each one says what is checked, which layer catches it, and which Maestro flow automates it.

| Area | Cases |
| --- | --- |
| Accounts | TC-01 sign up validation, TC-02 duplicate email (database UNIQUE), TC-03 log in |
| Setup | TC-04 penguin, TC-05 month (including free budget ≤ $0) |
| Core feature | TC-06 full health, TC-07 log expense, TC-08 emergency doesn't faint, TC-09 mood changes and fainting |
| Rewards | TC-10 new month carry-over, TC-11 history and tokens vs. the Check-in 2 answer key, TC-12 wearing items, TC-13 buying |

The Maestro flows tap through the real app in the iOS simulator, the same way the Android tutorial records and replays tests. Each flow signs up its own user, so the flows don't depend on each other. TC-10 to TC-13 use Maya and Devon from `db/seed.sql`, loaded through a dev-only link on the log in screen. Because of that, TC-11 can check the app against the same answer key I calculated by hand in Check-in 2.

The demo video follows the test cases in order. `npm run demo` resets the app, starts Metro and runs each segment's Maestro flow when I press Enter. The terminal shows each segment's title and the app's SQL log. I read the narration from [demo-script.md](demo-script.md) in a separate window. The flows are in `mobile/.maestro/demo/`.

## 5. Overcoming abstraction roadblocks

### 5.1 Main roadblock: Drizzle hid the database error

**What happened.** I wrote `dbErrors.ts` so that a duplicate sign up would show "That email is already registered." The plan was to match the SQLite message, `UNIQUE constraint failed: users.email`, against `error.message`. But Drizzle never passes the SQLite error through as-is. It wraps every failed query in its own error class, and the message is completely different.

**How I got under the abstraction.**

1. **Turned on query logging.** I replaced Drizzle's default logger with my own in `src/db/client.ts`, so every statement Drizzle sends shows up in the Metro terminal with its parameters:

   ```ts
   const sqlLogger: Logger = {
     logQuery(query, params) {
       const shown = query.includes('password_hash') ? params.map(() => '?') : params;
       console.log(`Query: ${query} -- params: ${JSON.stringify(shown)}`);
     },
   };
   ```

2. **Read the library source** to see what actually gets thrown. In `node_modules/drizzle-orm/sqlite-core/session.js`, every query runs inside a `try` that does `throw new DrizzleQueryError(queryString, params, e)`. In `drizzle-orm/errors.js`:

   ```js
   class DrizzleQueryError extends Error {
     constructor(query, params, cause) {
       super(`Failed query: ${query}\nparams: ${params}`);
       this.cause = cause;
     }
   }
   ```

   So `error.message` is the SQL and its parameters, and the real SQLite error is one level down on `error.cause`.

3. **Confirmed it on the device.** I logged the root cause in the sign up screen and ran TC-02 (sign up twice with the same email). The Metro log showed the SQL Drizzle sent, followed by the real reason:

   ```
   LOG   Query: insert into "users" ("user_id", "email", "username", "password_hash") values (null, ?, ?, ?) returning "user_id", "username" -- params: ["?","?","?"]
   WARN  Sign up failed: Error code 19: UNIQUE constraint failed: users.email
   ```

**Why it mattered.** There were two problems, not one:

- **The cause was hidden.** Matching on `error.message` would never find "UNIQUE constraint failed", so every database error would fall through to "Something went wrong."
- **The message leaks data.** The message includes `params`. For sign up those are the email, the username and the password hash. Showing `error.message` to the user, or sending it to a log, would expose the hash.

**The fix.** `rootCause()` walks the `cause` chain to the original SQLite error, and `friendlyDbError()` matches on that:

```ts
export function rootCause(error: unknown): string {
  let current: unknown = error;
  while (current instanceof Error && current.cause) current = current.cause;
  return current instanceof Error ? current.message : String(current);
}
```

Screens only ever show `friendlyDbError(err)` and only log `rootCause(err)`. The logger also hides params on any query that touches `password_hash`. TC-02 now shows "That email is already registered." on the simulator.

**What I took from it.** An ORM's error isn't the database's error. To know what actually failed, I had to read both the SQL being sent (the logger) and the library code wrapping the response (the source). It was the same with every abstraction in this project: what fixed things was going one layer down and checking.

### 5.2 Drizzle's `.get()` doesn't add `LIMIT 1`

**What happened.** New months copy income and savings from the latest earlier month. I wrote that with `.orderBy(desc(month)).get()`, expecting "give me one row" to become `LIMIT 1`. The SQL log showed it doesn't:

```
select "month_id", "user_id", "month", "income", "savings_goal" from "budget_months"
where ("budget_months"."user_id" = ? and "budget_months"."month" < ?)
order by "budget_months"."month" desc
```

**Under the abstraction.** In `drizzle-orm/expo-sqlite/session.js`, `get()` calls `values()`, which runs `executeForRawResultSync(params).getAllSync()` and then keeps `rows[0]`. So SQLite returns every earlier month to JavaScript, and Drizzle throws away all but one. `EXPLAIN QUERY PLAN` shows the same plan either way, `SEARCH budget_months USING INDEX sqlite_autoindex_budget_months_1 (user_id=? AND month<?)`, so the index already gives the right order. The waste is in reading and returning the extra rows: 6 for Maya now, plus one more every month she uses the app.

**Fix.** `.limit(1)` before `.get()`. The same code also logs every `.get()` query twice, which looked like a double insert until I read the driver. It only runs once.

### 5.3 `PRAGMA foreign_keys` would have been ignored without any error

SQLite turns off foreign key enforcement for every new connection. My `schema.sql` starts with `PRAGMA foreign_keys = ON`, so the obvious move was to leave it in the migration. But Drizzle's migrator (`sqlite-core/dialect.js`) runs every migration between `BEGIN` and `COMMIT`, and SQLite ignores that pragma inside a transaction. There's no error. Foreign keys would just stay off, and an expense could point at a month that doesn't exist, which is the exact bug my Check-in 1 integrity test was about. I found this by reading the migrator source before it caused a bug. The pragma runs on the connection in `client.ts` before migrations.

### 5.4 Smaller findings

- **Window functions bypass the query builder.** Streaks need `SUM(fainted) OVER (ORDER BY month)` and `ROW_NUMBER() OVER (PARTITION BY …)`, which Drizzle can't express. `src/db/history.ts` uses Q3–Q5 from Check-in 2 as raw SQL through the `sql` tag. Values are still bound parameters. I checked the output against the answer key before building the screen.
- **Defaults are copied into inserts.** Drizzle doesn't let SQLite apply `DEFAULT (datetime('now', 'localtime'))`. It copies the expression from `schema.ts` into its own insert. It works, but the default now lives in two files, so changing it in `schema.sql` alone would silently do nothing.
- **Primary keys are sent as `null`.** Inserts list the key with the value `null` (`values (null, ?, …)`). That's harmless for `INTEGER PRIMARY KEY`, because SQLite assigns the rowid, but it isn't the SQL I would write.

## 6. Known limitations

- **Sessions aren't saved.** Closing the app logs you out.
- **Some tests depend on the date or are one-time.** TC-10 and TC-11 expect December 2026 to be the current month. TC-13 buys an item, so it needs freshly loaded sample accounts (reset steps are in `mobile/.maestro/README.md`).
- **Only one month is carried over at a time.** If someone skips a whole month, the app creates only the current month, so the skipped month is missing from the streak. Check-in 2 assumed every month exists.
- **The `schema.ts` defaults have to match `schema.sql`** (section 5.4).
- **SHA-256 with a salt is fine for a class project**, but a production app should use a slow hash like bcrypt or Argon2.
- **Tested on iOS only.** The demo is on the iOS simulator. Android should work through Expo but hasn't been tested.

## 7. AI usage

I used Claude Code throughout this check-in. [ai-log.md](ai-log.md) lists every session with the prompt, the files it changed and what I checked myself. Every PR (#2–#17) was opened separately so I could review each change on its own.
