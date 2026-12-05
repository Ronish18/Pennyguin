# Check-in 3: Demo Video Script

The video follows [test-cases.md](test-cases.md) in order. For each case: say the ID and what it checks, do the steps, then point at the result and say which layer caught it (the app's check or the database).

## Before recording

1. Reset the database so TC-13 can buy an item (see `mobile/.maestro/README.md`).
2. Start the app: `cd mobile && npx expo start --ios --clear`.
3. Arrange the screen so the simulator is on one side and the Metro terminal is on the other. The terminal shows the SQL Drizzle sends, which is what makes the integration and roadblock parts visible.
4. Record the screen with QuickTime (File → New Screen Recording) so your voice and the terminal are both captured. `xcrun simctl io booted recordVideo demo.mov` only records the simulator.

Two ways to do the walkthrough:
- **By hand**: tap through each case yourself while explaining it. This is clearest for the validation steps.
- **Automated**: run `maestro test .maestro/tc01-sign-up-validation.yaml` (and so on) one case at a time and narrate while it taps. It's consistent, and it shows the test cases are real, repeatable tests.

## Script

| Time | Case | Show | Say |
| --- | --- | --- | --- |
| 0:00 | Intro | Home screen with a penguin | Pennyguin turns this month's free spending money into a penguin's health. Built with Expo, Drizzle ORM and SQLite, on the normalized schema from Check-in 2. |
| 0:30 | Architecture | `checkin-3.md` section 1 diagram | Screens check input first, the data access layer calls Drizzle, and SQLite still enforces every constraint and trigger from Check-in 2. |
| 1:00 | TC-01 | Sign up with an empty form, then `maya@` / `no spaces` / `short` | Each field is checked in the app before anything reaches the database. |
| 1:30 | TC-02 | Sign up again with the same email | This one passes the app's checks. The database's UNIQUE constraint rejects it. Point at the terminal: the `insert into "users"` line, then `UNIQUE constraint failed: users.email`. Explain that Drizzle hides this on `error.cause`. That's the roadblock, covered in detail at the end. |
| 2:15 | TC-03 | Wrong password, then the username in capitals | Passwords are salted hashes. The username matches regardless of case because of `COLLATE NOCASE`. |
| 2:45 | TC-04 | Penguin with no name and no color, then Pebble + Blue | The colors come from the `colors` table, so the choice always satisfies the foreign key. |
| 3:15 | TC-05 | Month setup: `12.345`, then $1000 income / $900 rent / $200 savings, then a duplicate bill | The free budget rule spans three tables, so only the app can check it. Point at the `begin … commit` in the terminal: the month and its bills save in one transaction. |
| 4:00 | TC-06 | Home screen at 100% | Every number comes from the `month_summary` view. The app does no health math. |
| 4:20 | TC-07 | $0, a blank merchant, then $50 at Dillons, Cancel, then Log it | Saved spending can never be edited (the triggers), so the app confirms first. Health goes to 96.7%. |
| 5:00 | TC-08 | A $2000 vet visit emergency | Health drops to 0% but the penguin doesn't faint. Only regular spending causes a faint (business rule 7). |
| 5:30 | TC-09 | Three $500 expenses | Mood follows the `mood_bands` table: Content, then Tired, then Fainted. |
| 6:15 | TC-10 | Load sample accounts, log in as `maya_k` | Her last month was November. December was created automatically, and the bills carried over through `effective_month`. |
| 6:45 | TC-11 | History and tokens | Streaks use window functions, which Drizzle can't build, so this is my Check-in 2 SQL through Drizzle's `sql` tag. The numbers match my hand-calculated answer key. |
| 7:30 | TC-12 | Try the Top Hat, take off and put back the Beanie | The token balance is computed, so the app checks it before buying. Wearing an item is an upsert on the one-item-per-slot primary key. |
| 8:00 | TC-13 | Devon buys the Ice Cream Cone | Confirm, tokens go to 0, he wears it. |
| 8:30 | Roadblock | `checkin-3.md` section 5.1 and `node_modules/drizzle-orm/errors.js` | Walk through it: matching on `error.message` didn't work. I logged the generated SQL, read `DrizzleQueryError` in the library source, found the real error on `error.cause`, and saw that the message leaked the params. Then show `rootCause()`. Mention `.get()` with no `LIMIT` (5.2) and the ignored `PRAGMA` (5.3). |
| 10:00 | End | `mobile/.maestro` | All 13 cases are automated Maestro flows and pass on the simulator. |
