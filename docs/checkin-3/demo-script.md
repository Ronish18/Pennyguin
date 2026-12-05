# Check-in 3: Demo Video Script

About 7 minutes. One command sets everything up and runs the app for you. Your job is to talk and press Enter.

```sh
cd mobile && npm run demo
```

## How it works

The runner resets the database, starts Metro in the background, and loads the sample accounts. Then it asks you to start recording. The terminal only shows each segment's title, the Enter prompts and the app's SQL log in yellow, so your lines stay in this file. Keep it open in a separate window outside the recording. Every segment below runs the same way:

1. The terminal shows the segment title. Say the **Before** lines while the app sits still, then press **Enter**.
2. Maestro taps and types in the simulator, and stops on the result.
3. Say the **After** lines, pointing at what they name, then press **Enter** for the next segment.

Segments with `flow: none` (the intro, the roadblock and the wrap-up) don't run anything. Say both parts, then press Enter.

Nothing happens until you press Enter, so take your time. If you stumble, pause, take a breath and say the sentence again. You can cut that out later, or just leave it.

## Setting up the recording

- **Layout:** Simulator on the left, the runner's terminal on the right, both inside the recorded area. Keep this script in a separate window outside it.
- **Record:** QuickTime → File → New Screen Recording → Options → Microphone: your mic → drag to select just the Simulator + terminal area → Record.
- **Voice:** talk a little slower than feels natural. Say each test case ID clearly ("T C oh-one"), because the professor will be checking them off.
- **Pointing:** move the mouse to whatever you're talking about. The cursor shows up in the recording, so it's your pointer.

---

## 01 · Intro
flow: none

**Before** (relaxed, about 20 seconds, the log in screen is showing)
> Hi, this is my Check-in 3 demo for Pennyguin. Pennyguin is a budgeting app where your free spending money for the month is a penguin's health. Every purchase drains it, and if you spend all of it, the penguin faints.
> It's an iOS app built with Expo and React Native. It talks to SQLite through the Drizzle ORM, and the database is the normalized schema from Check-in 2, with all of its constraints and triggers.
> On the right is my terminal. The yellow lines are every SQL statement the ORM sends, so you can see what's happening underneath.
> I'll go through my test cases in order. They're all automated, so the taps you'll see are my Maestro test flows.

**After** (no pause needed)
> Let's start with creating an account.

## 02 · TC-01 · Sign up rejects bad input
flow: 02-sign-up-errors.yaml

**Before** (steady)
> Test case T C oh-one is sign up validation. First I'll submit an empty form, then an email with no domain, a username with a space in it, and a password that's too short.

**After** (point at each red message, top to bottom)
> Every field shows its own error right under it. These come from my validation file in the app, so none of this bad input ever reaches the database. Nothing new appears in the SQL log for this. The rules match the database's own checks, so the app and the database agree on what's valid.

## 03 · TC-02 · Duplicate email is caught by the database
flow: 03-duplicate-email.yaml

**Before** (this is an important one, slow down a little)
> T C oh-two. Now I'll fix the format, but I'll use maya at example dot com, which already belongs to a sample account. The app can't know an email is taken until it actually tries to save it, so this one gets past the front-end checks.

**After** (point at the red message, then in the terminal at the yellow `insert into "users"` line and the red `UNIQUE constraint failed` line under it)
> The database's UNIQUE constraint rejected it, and the app shows "That email is already registered" instead of crashing.
> In the terminal you can see the insert that Drizzle sent, and right under it the real SQLite error, UNIQUE constraint failed on users dot email. Getting to that error is actually my abstraction roadblock. Drizzle hides it, and I'll explain how at the end.
> The insert shows up twice, but it only runs once. That's just how Drizzle logs this kind of query, which I'll come back to.
> Also notice the parameters in the log are question marks. My logger hides them on any query that touches the password hash.

## 04 · TC-01 · Sign up succeeds
flow: 04-sign-up-success.yaml

**Before** (quick)
> To finish T C oh-one, I'll change the email to one that isn't taken.

**After** (brief)
> That creates the account. The password is stored as a salted SHA-256 hash, never as plain text. New users go straight to penguin setup.

## 05 · TC-04 · Penguin setup
flow: 05-penguin.yaml

**Before** (light)
> T C oh-four is penguin setup. I'll try saving with no name and no color first, then name him Pebble and pick blue.

**After** (point at the color swatches, or at the next screen if it already moved)
> The missing name and color were caught first. The colors aren't hard-coded. The app reads them from the colors table, so whatever I pick always satisfies the foreign key on penguins. Now it's on to setting up the month.

## 06 · TC-05 · Month setup rejects bad amounts
flow: 06-month-bad-money.yaml

**Before** (steady)
> T C oh-five is month setup, and it has a few parts. First, an empty form, then an income with three decimal places, twelve point three four five.

**After** (point at the income error)
> Money has to be a positive amount with at most two decimals. The database also checks that income is greater than zero, but the app catches it first so the message is clear.

## 07 · TC-05 · Free budget can't be zero or less
flow: 07-month-free-budget.yaml

**Before** (this one shows something only the app can check)
> Next, a thousand dollar income, nine hundred in rent, and the two hundred dollar savings goal. That leaves less than nothing to spend.

**After** (point at the red message at the top)
> The app blocks it. Free budget is income minus bills minus savings, and those live in three different tables. No CHECK constraint can look across tables, so this rule can only live in the app. It matters because the health view divides by the free budget.

## 08 · TC-05 · Duplicate bill names
flow: 08-month-duplicate-bill.yaml

**Before** (quick)
> Now a second bill called rent, lower case.

**After** (point at the bill 2 error)
> Caught as a duplicate, ignoring case. The database has a UNIQUE constraint on user and bill name as a backup.

## 09 · TC-05 + TC-06 · Save the month, full health
flow: 09-month-save.yaml

**Before** (steady)
> I'll remove that bill, set the income to thirty-two hundred, and start the month.

**After** (first the terminal at the yellow `begin` … `commit` lines, then the home screen numbers)
> In the terminal there's a begin, the insert for the month, the bill, the bill amount, and a commit. That's one transaction, so the month can never be saved without its bills. The bill insert shows up twice for the same reason as before. Drizzle logs it twice, but it runs once, which I checked in Drizzle's source.
> This is T C oh-six, the home screen. Thirty-two hundred minus nine hundred rent minus two hundred savings is a twenty-one hundred dollar free budget, at a hundred percent health, Happy. Every number here comes straight from my month summary view in SQL. The app doesn't do any of the health math.

## 10 · TC-07 · Expense entry rejects bad input
flow: 10-expense-errors.yaml

**Before** (steady)
> T C oh-seven is logging an expense. I'll try an empty form, then zero dollars and a merchant that's just spaces.

**After** (point at both errors)
> Zero dollars and a blank merchant are both caught. They'd also fail the database's checks, amount greater than zero and trimmed merchant not empty, but they never get that far.

## 11 · TC-07 · The "Are you sure?" prompt
flow: 11-expense-confirm.yaml

**Before** (quick)
> Now a real one, fifty dollars at Dillons.

**After** (point at the prompt, slow down)
> Before saving, the app asks "Are you sure?", because saved spending can never be edited or deleted. In my schema, triggers block every update and delete on expenses. So the app makes you confirm first. I'll hit cancel first to show nothing gets saved.

## 12 · TC-07 · Expense saved
flow: 12-expense-saved.yaml

**Before** (quick)
> Cancel, then save again and log it.

**After** (point at the health bar, then the yellow `insert into "expenses"` line in the terminal)
> Health dropped to ninety-seven point six percent, which is twenty-one hundred minus fifty, over twenty-one hundred. In the log, the insert doesn't send the month at all. The database generates it from the timestamp, so the two can never disagree.

## 13 · TC-08 · Emergencies don't make the penguin faint
flow: 13-emergency.yaml

**Before** (set it up as a business rule)
> T C oh-eight. One of my business rules is that emergencies, like a vet visit, lower health but can never make the penguin faint. I'll log a two thousand dollar vet visit.

**After** (point at the health bar and the mood)
> Health is down to two point four percent and the mood is Exhausted, but no faint message. The view only counts regular spending when it decides whether the penguin fainted.

## 14 · TC-09 · Spending the whole budget
flow: 14-faint.yaml

**Before** (a bit of fun)
> T C oh-nine. Now regular spending, twenty fifty at Best Buy, which brings regular spending to exactly the free budget.

**After** (point at the fainted message)
> Pebble fainted. The view sets fainted as soon as regular spending reaches the free budget, and that overrides the normal mood, which comes from the mood bands table. The automated version of this test also walks the mood through Content and Tired on the way down.

## 15 · TC-03 · Log in rejects bad input
flow: 15-log-in-errors.yaml

**Before** (steady)
> T C oh-three is log in. I'll log out, submit an empty form, then try Maya's account with the wrong password.

**After** (point at the message)
> The password is hashed with the stored salt and compared, and the message doesn't say whether it was the username or the password that was wrong.

## 16 · TC-03 + TC-10 · Case-insensitive log in, new month carry-over
flow: 16-maya.yaml

**Before** (steady)
> Now Maya's username in all capitals with the right password.

**After** (point at Free budget)
> It logs in, because email and username are COLLATE NOCASE in the schema.
> And this is T C ten. Maya's sample data from Check-in 2 ends in November, so when she opened the app in December, the app created December automatically by carrying over November's income and savings goal. Her bills carried over by themselves through their effective month, so the free budget is twelve ninety-seven, which I calculated by hand in SQLite first.

## 17 · TC-11 · History, streaks and tokens
flow: 17-history.yaml

**Before** (steady)
> T C eleven is history and tokens.

**After** (point at the totals, then September and August, then scroll the terminal up to the yellow query with `OVER (PARTITION BY …)` in it)
> Current streak two, two tokens. September fainted and reset her streak to zero. August was her third healthy month in a row, so it earned the three token bonus. These match the answer key from Check-in 2 exactly.
> Streaks need window functions, and Drizzle's query builder can't write those. So this is my Check-in 2 SQL running through Drizzle's sql tag, with the user and the month still bound as parameters.

## 18 · TC-12 · Shop: can't afford, wearing items
flow: 18-shop-maya.yaml

**Before** (steady)
> T C twelve is the shop. Maya has two tokens, and I'll try to buy the five-token top hat, then take off her beanie and put it back on.

**After** (point at "Wearing" under her name)
> The top hat was blocked by the app. The token balance is calculated from streaks, so the database can't check it, and the app checks it before buying. Wearing an item is an upsert on the equipped table, whose primary key is user and slot, so a penguin can only wear one item per slot.

## 19 · TC-13 · Shop: buying
flow: 19-shop-devon.yaml

**Before** (steady)
> T C thirteen. I'll log in as Devon, who has one token. He can't afford the beanie, so he'll buy the one-token ice cream cone and wear it.

**After** (point at "Wearing")
> The beanie was blocked, the purchase asked for confirmation, his tokens went to zero, and he's wearing the ice cream cone. The purchases primary key also stops anyone from buying the same item twice.

## 20 · Abstraction roadblock
flow: none

**Before** (switch to the write-up, `docs/checkin-3/checkin-3.md` section 5.1, on GitHub or in your editor. Take your time here, this is the part the professor cares about most)
> Last, my abstraction roadblock. For the duplicate email, I wanted to show "That email is already registered", so my plan was to check the error message for SQLite's "UNIQUE constraint failed". It never matched.
> To find out why, I went under the ORM in two ways. First, I added a query logger, which is the SQL you've been seeing in the terminal, so I could see exactly what Drizzle sends. Second, I read Drizzle's source code in node modules. Every failed query is wrapped in a DrizzleQueryError, and its message is "Failed query", then the SQL, then the parameters. The real SQLite error is one level down, on error dot cause.
> That caused two problems. The real reason was hidden, and the message included the parameters. On sign up, those are the email and the password hash, so showing or logging that message would have leaked the hash.
> The fix is a small root cause function that follows the cause chain down to the SQLite error. The screens only show a friendly message, and the logger hides parameters on password queries. You saw it working in T C oh-two.
> I also found that Drizzle's get doesn't add LIMIT one, so a query was returning every past month to use just one. And a PRAGMA to turn on foreign keys would have been silently ignored inside Drizzle's migration transaction. Both are in the write-up.

**After** (no pause needed)
> That's the end of the walkthrough.

## 21 · Wrap-up
flow: none

**Before** (relaxed, slow down for the last sentence)
> To sum up: Drizzle and SQLite are fully connected, bad input is stopped in the app with clear messages, the database still enforces everything from Check-in 2 as a backup, and all thirteen test cases are automated and pass. The test cases, the roadblock write-up and my AI usage log are all in the repo under docs, check-in 3. Thanks for watching.

**After** (stop the recording)
> (Stop the recording: Command-Control-Escape, or the stop button in the menu bar.)
