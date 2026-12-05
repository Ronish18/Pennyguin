# Check-in 3: AI Usage Log

I used Claude Code in the terminal for this check-in. Each entry has the prompt, the files it changed, and what I decided or checked myself. Sessions 1–3, 6 and 7 quote my prompts word for word. Sessions 4 and 5 began from a detailed prompt that I drafted with Claude Code and reviewed before any code was written. In session 6 I gave a short prompt, and Claude Code laid out the plan quoted there. I review every PR before merging it.

---

## Session 1: Planning check-in 3

**Prompt**

> I am working on the pennyguin repo for my database class project. It is time for checkin 3. read the repo and give me a list of things I need to do to meet the criteria for checkin 3:
>
> *(pasted the full Check-in 3 assignment: ORM/API integration, front-end validation, test cases and demo video, abstraction roadblock)*

**Files changed:** none (planning only)

**Result:** A checklist with five parts: build the Expo app with an ORM layer, check inputs on the front end, write test cases and record the demo, document an abstraction roadblock, and write this check-in. It also showed that the repo had no app code yet, only `db/` and `docs/`.

---

## Session 2: Choosing the backend

**Prompt**

> is supabase good for this?

**Files changed:** none

**Decision:** Keep SQLite with Drizzle ORM instead of Supabase. My schema uses SQLite-only features (`PRAGMA foreign_keys`, `GLOB` checks, `RAISE(ABORT)` triggers, local-time defaults, a generated column), and Check-in 2 designed for several accounts on one device. Supabase would mean porting all of that to Postgres, and its client is an HTTP API. That hides more of the SQL, which makes the roadblock section harder to write. Supabase is listed as future work.

---

## Session 3: Expo, SQLite and Drizzle setup

**Prompt**

> yes
>
> small focused prs that are specific and written like i made them not an ai

**Files changed**

| PR | Files |
| --- | --- |
| #2 Scaffold the Expo app | `mobile/App.tsx`, `mobile/app.json`, `mobile/index.ts`, `mobile/package.json`, `mobile/package-lock.json`, `mobile/tsconfig.json`, `mobile/.gitignore`, `mobile/assets/*` |
| #3 Add Drizzle schema and migrations | `mobile/src/db/schema.ts`, `mobile/drizzle/0000_init.sql`, `mobile/drizzle/0001_lookup_data.sql`, `mobile/drizzle/migrations.js`, `mobile/drizzle/meta/*`, `mobile/drizzle.config.ts`, `mobile/babel.config.js`, `mobile/metro.config.js`, `mobile/app.json`, `mobile/package.json`, `mobile/package-lock.json` |
| #4 Open the database and run migrations on launch | `mobile/src/db/client.ts`, `mobile/App.tsx` |

**What I learned and checked**

- drizzle-kit can't generate my triggers, GLOB checks or `COLLATE NOCASE`, so migration 0000 is my own `db/schema.sql` with a `--> statement-breakpoint` between statements. The Expo driver prepares one statement at a time, so without the breakpoints only the first `CREATE TABLE` would run.
- Drizzle's migrator wraps every migration in one `BEGIN … COMMIT` (`sqlite-core/dialect.js` in `node_modules`). SQLite ignores `PRAGMA foreign_keys` inside a transaction, so putting it in the migration would leave foreign keys off without any error. It goes on the connection in `client.ts` instead. This is the start of my roadblock section.
- I ran both migrations in SQLite 3.54 the same way Drizzle does. The constraints rejected a $0 amount, a blank merchant, an expense in a month that isn't set up, an edit to a saved expense, and a purchase of an item that doesn't exist.
- Launched on the iOS simulator: the SQL log shows both migrations running in one transaction, and the screen reads "Database ready: 10 shop items".

---

## Session 4: Navigation, input checks, sign up and log in

**Prompt**

> Add Expo Router (SDK 58, routes in `mobile/src/app/`) and build the account flow for Pennyguin on top of the Drizzle setup from PRs #2–#4.
>
> 1. **Input checks** (`src/lib/validation.ts`): pure functions that return either the cleaned value or an error message, so a screen can show the error before anything reaches SQLite. Cover:
>    - email format
>    - username: 3–20 characters, letters/numbers/underscore
>    - password: at least 8 characters
>    - money: numeric, positive, at most 2 decimals, below a sane maximum
>    - non-blank text after trimming
>    - penguin name
>
>    Write them to match the CHECK constraints in `db/schema.sql`, so the app and the database agree on what's valid.
> 2. **Database error mapping** (`src/lib/dbErrors.ts`): turn SQLite errors that make it through Drizzle (UNIQUE, CHECK, FOREIGN KEY, and my `RAISE(ABORT)` trigger messages) into messages a user can read. The app should never crash on a constraint error. The database stays the last line of defense.
> 3. **Passwords**: hash with expo-crypto (SHA-256 with a random per-user salt, stored as `salt:hash`). Never store or log the plain password. Turn the Drizzle query logger off for the insert that writes the hash, or make sure only the hash shows in the log.
> 4. **Account queries** (`src/db/accounts.ts`): `createUser`, `findUserByLogin` (email or username, case-insensitive the same way `COLLATE NOCASE` is) and `verifyPassword`. Use Drizzle's query builder, not raw SQL strings.
> 5. **Screens**: sign up and log in. Show errors inline under each field, and disable the submit button while saving. Hold the logged-in user in a React context (no persistence needed).
>
> Keep each PR small and focused, match the existing code style, typecheck, and run it on the iOS simulator before opening the PR. Note any place where Drizzle hides an error or generates surprising SQL, because I need one real example for the roadblock section.

**Files changed**

| PR | Files |
| --- | --- |
| #5 Start the check-in 3 AI log | `docs/checkin-3/ai-log.md` |
| #6 Switch to Expo Router | `mobile/src/app/_layout.tsx`, `mobile/src/app/index.tsx`, `mobile/app.json`, `mobile/package.json`, `mobile/package-lock.json`, `mobile/tsconfig.json`; removed `mobile/App.tsx`, `mobile/index.ts` |
| #7 Add input checks and readable database errors | `mobile/src/lib/validation.ts`, `mobile/src/lib/dbErrors.ts` |
| #8 Add sign up and log in | `mobile/src/db/accounts.ts`, `mobile/src/db/client.ts`, `mobile/src/lib/session.tsx`, `mobile/src/components/Form.tsx`, `mobile/src/app/sign-up.tsx`, `mobile/src/app/log-in.tsx`, `mobile/src/app/index.tsx`, `mobile/src/app/_layout.tsx`, `mobile/package.json`, `mobile/package-lock.json` |
| #9 Add UI tests for accounts | `mobile/.maestro/*`, `docs/checkin-3/test-cases.md`, `docs/checkin-3/ai-log.md` |

**What I learned and checked**

- **The real roadblock.** Drizzle wraps every SQLite failure in a `DrizzleQueryError` whose message is `Failed query: <sql> params: <values>` (`drizzle-orm/errors.js`). The actual reason, `Error code 19: UNIQUE constraint failed: users.email`, is only on `error.cause`. Showing or logging `error.message` would have hidden why the insert failed and printed the bound parameters, including the password hash. `dbErrors.ts` walks the cause chain instead, and the SQL logger hides params on queries that touch `password_hash`.
- Drizzle's generated insert lists `"user_id"` explicitly with the value `null`. That's fine for an `INTEGER PRIMARY KEY` (SQLite assigns the rowid), but it isn't the SQL I would have written.
- On SDK 58 the iOS header overlaps content unless the screen is a ScrollView with `contentInsetAdjustmentBehavior="automatic"`.
- Expo Router pulled in `react-dom` 19.3.1, which conflicts with `react` 19.3.0. Pinning it with `npx expo install react-dom` fixed it without `--legacy-peer-deps`.
- Maestro couldn't see React Native `testID`s inside Expo Go, so the flows tap inputs by their accessibility label. The first run failed because the iOS "Save Password?" sheet covered the home screen, so the flows now dismiss it.
- TC-01 to TC-03 pass on the iOS 26.4 simulator.

---

## Session 5: Penguin setup, month setup, health and spending

**Prompt**

> Build the core Pennyguin loop on top of the account flow from PRs #6–#9: penguin setup, month setup, the home screen with the health bar, and logging expenses and emergencies. Follow the business rules in `docs/checkin-2/checkin-2.md` section 2 exactly.
>
> 1. **Routing**: after log in, send the user to penguin setup if they have no penguin, then to month setup if the current month (local time, `YYYY-MM`) has no `budget_months` row, otherwise home.
> 2. **Penguin setup**: name (required, trimmed, 20 characters max) and a color chosen from the `colors` table, not hard-coded. Insert one `penguins` row.
> 3. **Month setup**: income, savings goal and any number of bills (name + amount). Check every field with `validation.ts`, reject duplicate bill names in the form (the database has `UNIQUE (user_id, bill_name)` as a backup), and check that **free budget = income − bills − savings goal is above $0**. The database can't enforce that rule because it spans three tables, and `month_summary` divides by it. Save the month, bills and `bill_amounts` in **one transaction**, so a failure doesn't leave a month without its bills.
> 4. **New months**: when a month passes, create the new `budget_months` row automatically by carrying over the previous income and savings goal (Check-in 2 limitation: "the app creates each new month automatically"). Bills carry over on their own through `effective_month`.
> 5. **Home screen**: read the current month from the `month_summary` view through Drizzle. Show the penguin's name and color, the health bar and %, mood, free budget, regular spending and emergency spending. Never compute health in JavaScript, because the view is the source of truth.
> 6. **Expense and emergency entry**: expenses are amount + merchant, emergencies are description + amount. Both need an "Are you sure?" confirmation because saved rows can never be edited or deleted (the triggers). Don't send `logged_at` or `month`: the database fills in local time, and `month` is a generated column.
> 7. **Tests**: add Maestro flows and rows in `docs/checkin-3/test-cases.md` for each feature. Include at least one case the app rejects (free budget ≤ 0, $0 expense, blank merchant) and one where the health bar and mood change after an expense.
>
> Keep each PR small, typecheck, run the flows on the iOS simulator before opening each PR, and write down any SQL Drizzle generates that surprises me.

**Files changed**

| PR | Files |
| --- | --- |
| #10 Add penguin setup | `mobile/src/db/penguins.ts`, `mobile/src/lib/penguinColors.ts`, `mobile/src/app/penguin-setup.tsx`, `mobile/src/app/index.tsx`, `mobile/src/app/_layout.tsx`, `mobile/.maestro/common/penguin.yaml`, `mobile/.maestro/tc02-duplicate-account.yaml`, `mobile/.maestro/tc03-log-in.yaml`, `mobile/.maestro/tc04-penguin-setup.yaml`, `docs/checkin-3/test-cases.md`, `docs/checkin-3/ai-log.md` |
| #11 Add month setup | `mobile/src/db/months.ts`, `mobile/src/lib/month.ts`, `mobile/src/app/month-setup.tsx`, `mobile/src/app/index.tsx`, `mobile/src/app/_layout.tsx`, `mobile/src/components/Form.tsx`, `mobile/.maestro/common/month.yaml`, `mobile/.maestro/tc02-duplicate-account.yaml`, `mobile/.maestro/tc03-log-in.yaml`, `mobile/.maestro/tc04-penguin-setup.yaml`, `mobile/.maestro/tc05-month-setup.yaml`, `docs/checkin-3/test-cases.md` |
| #12 Show health and budget on the home screen | `mobile/src/db/summary.ts`, `mobile/src/components/HealthBar.tsx`, `mobile/src/app/index.tsx`, `mobile/.maestro/tc06-home-summary.yaml`, `docs/checkin-3/test-cases.md` |
| #13 Log expenses and emergencies | `mobile/src/db/spending.ts`, `mobile/src/app/log-spending.tsx`, `mobile/src/app/index.tsx`, `mobile/src/app/_layout.tsx`, `mobile/.maestro/common/new-user-with-month.yaml`, `mobile/.maestro/common/spend.yaml`, `mobile/.maestro/tc07-log-expense.yaml`, `mobile/.maestro/tc08-emergency-no-faint.yaml`, `mobile/.maestro/tc09-faint.yaml`, `docs/checkin-3/test-cases.md`, `docs/checkin-3/ai-log.md` |

**What I learned and checked**

- **`.get()` doesn't add `LIMIT 1`.** In the Expo driver, `.get()` runs the query with `getAllSync()` and keeps the first row (`drizzle-orm/expo-sqlite/session.js`). The "latest earlier month" query was sending `... order by month desc` with no limit, which reads every past month to use one. Fixed with `.limit(1)`. The same code logs a `.get()` query twice, which looked like a double insert until I read the driver source. It only runs once.
- **Defaults are copied into the insert.** For expenses Drizzle sends `values (null, ?, ?, ?, (datetime('now', 'localtime')))`: it puts the `logged_at` default from `schema.ts` into the SQL instead of letting SQLite apply its own. The default now lives in two places, so if I change `db/schema.sql` I have to change `schema.ts` too. It does correctly leave out the generated `month` column.
- Free budget > $0 can only be checked in the app, because it spans three tables. The month, bills and bill amounts save in one `begin … commit`.
- iOS UI problems I fixed: the decimal pad has no return key (money fields use `numbers-and-punctuation`; `InputAccessoryView` is deprecated in RN 0.88 and didn't render), and the keyboard covering lower fields.
- Problems with the tools, not the app: Metro in this setup doesn't pick up file changes, so I restart it before every test run. A full disk crashed Maestro's simulator driver until I freed space and rebooted the simulator.
- Not tested yet: a new month carrying over the previous month's values, because the simulator date would have to change.
- TC-01 to TC-09 all pass in one run on the iOS 26.4 simulator (8m 25s).

---

## Session 6: History, shop and the write-up

**Prompt**

> do the remaining stuff for check in 3
>
> continue

**Plan Claude Code laid out before starting:** history (streak and tokens), the shop, then the write-up with a demo script. Streaks use window functions, so they'd go through raw SQL. New accounts have no past months, so a dev-only loader would recreate Maya and Devon from `db/seed.sql` for testing.

**Files changed**

| PR | Files |
| --- | --- |
| #14 Add dev-only sample accounts | `mobile/src/db/sample.ts`, `mobile/src/db/sampleData.json`, `mobile/src/db/accounts.ts`, `mobile/src/app/log-in.tsx`, `mobile/.maestro/common/log-in-maya.yaml`, `mobile/.maestro/tc10-new-month-carry-over.yaml`, `docs/checkin-3/test-cases.md` |
| #15 Add history with streaks and tokens | `mobile/src/db/history.ts`, `mobile/src/app/history.tsx`, `mobile/src/app/index.tsx`, `mobile/src/app/_layout.tsx`, `mobile/.maestro/tc11-history-tokens.yaml`, `docs/checkin-3/test-cases.md` |
| #16 Add the shop | `mobile/src/db/shop.ts`, `mobile/src/app/shop.tsx`, `mobile/src/app/index.tsx`, `mobile/src/app/_layout.tsx`, `mobile/.maestro/common/log-in-sample.yaml` (renamed from `log-in-maya.yaml`), `mobile/.maestro/tc10-new-month-carry-over.yaml`, `mobile/.maestro/tc11-history-tokens.yaml`, `mobile/.maestro/tc12-shop-wear.yaml`, `mobile/.maestro/tc13-shop-buy.yaml`, `mobile/.maestro/README.md`, `docs/checkin-3/test-cases.md` |
| #17 Check-in 3 write-up | `docs/checkin-3/checkin-3.md`, `docs/checkin-3/demo-script.md`, `docs/checkin-3/ai-log.md`, `README.md` |

**What I learned and checked**

- `sampleData.json` is generated by loading `db/schema.sql` and `db/seed.sql` into SQLite and exporting each user, so the test data is exactly the Check-in 2 sample data.
- Before building the history screen I ran its SQL against the seed data. Maya came out at streak 2, earned 8, spent 6, balance 2, and Devon at 2, 2, 1, 1. Both match the Check-in 2 answer key, and the app shows the same numbers (TC-11).
- Logging in as Maya in December tested new-month carry-over for the first time: free budget $1297, which I calculated in SQLite first.
- I ran `EXPLAIN QUERY PLAN` on the `.get()` query from session 5. The plan is the same with or without `LIMIT 1` (an index search on `(user_id, month)`), so the cost of the missing limit is the extra rows returned, not a worse plan. The write-up says it at that size.
- The token balance can't be checked by a constraint, so `buyItem` checks it inside the same transaction as the insert.
- TC-01 to TC-12 pass in one run (9m 32s). TC-13 passes on freshly loaded sample accounts.

---

## Session 7: One-command narrated demo

**Prompt**

> can you create a script and test it that does everything for the full video (option 1 narrated) and make the script more indepth with what to say when and how to say it so then I can run one command and start the video also knowing exactly what to say

**Files changed**

| PR | Files |
| --- | --- |
| #18 Add a one-command demo runner | `mobile/scripts/demo.py`, `mobile/package.json`, `mobile/.maestro/demo/*.yaml` (00–19), `mobile/.maestro/README.md`, `docs/checkin-3/demo-script.md`, `docs/checkin-3/checkin-3.md`, `docs/checkin-3/ai-log.md` |

**What I learned and checked**

- The runner reads the segment list (titles and flows) from `demo-script.md`, so the script and the runner can't get out of sync.
- Each `maestro test` run is its own session, and the app ended up in the background between runs. Starting each demo flow with `launchApp` and `stopApp: false` brings it back without restarting, so the logged-in state carries over.
- Because the demo uses one account for TC-07 to TC-09, the numbers differ from the separate test flows: a $2100 free budget, 97.6% after $50, 2.4% Exhausted after the emergency, then Fainted. I checked each one against the view's formula, and the flows assert them.
- `npm run demo -- --auto --yes` ran all 21 segments end to end on the iOS 26.4 simulator, including the database reset.
- Follow-up prompt: "have everything in one terminal, I have the terminal open in a separate window from the code so i still have my script separate". Metro now runs in the background and writes to a log file, and the runner prints the app's `LOG`/`WARN`/`ERROR` lines in the same terminal as the cues. Because Metro writes to a file instead of the runner's output, it keeps running if the runner stops, so `--from N` still works.
- Follow-up prompt: "I like th added enter breaks to let me talk but I do not like that it shows my script remove that". The runner now only shows segment titles, Enter prompts and the SQL log. The narration stays in `demo-script.md`.
