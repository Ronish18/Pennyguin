# Check-in 3: Demo Video Script (~5 minutes)

The video follows [test-cases.md](test-cases.md) in order. Cases that share a screen are grouped, so each one is a quick step instead of its own segment. Say each ID out loud as you do it.

## Before recording

1. Reset the database (see `mobile/.maestro/README.md`) and start the app with `cd mobile && npx expo start --ios --clear`.
2. Put the simulator on one side and the Metro terminal on the other. The terminal shows the SQL Drizzle sends.
3. Record with QuickTime (File → New Screen Recording) so your voice and the terminal are both captured.
4. Have the test values ready to paste so typing doesn't eat the time: `maya@`, `no spaces`, `short`, `penguin123`, `12.345`.

## Script

| Time | Cases | Do | Say |
| --- | --- | --- | --- |
| 0:00 | Intro | Log in screen | Pennyguin: a penguin whose health is this month's free spending money. Expo, Drizzle ORM and SQLite, on my Check-in 2 schema. Screens check input first, and SQLite still enforces every constraint. |
| 0:20 | TC-01, 02, 03 | Sign up with empty fields, then the bad values, then valid values. Log out and sign up again with the same email. Log in with a wrong password, then the username in capitals | TC-01: the app catches bad input before the database. TC-02 gets past the app but the database's UNIQUE constraint rejects it. Point at `UNIQUE constraint failed: users.email` in the terminal. TC-03: wrong password rejected, and case is ignored because of `COLLATE NOCASE`. |
| 1:20 | TC-04, 05 | Save the penguin empty, then Pebble + Blue. Month setup: `12.345`, then $1000 income / $900 rent / $200 savings, then fix the income to $3200 | TC-04: the colors come from the `colors` table. TC-05: free budget spans three tables, so only the app can check it. Point at `begin … commit`: the month and its bills save together. |
| 2:05 | TC-06, 07, 08, 09 | Home at 100%. Log a $0 expense (rejected), then $50 at Dillons → confirm. Log a $2000 emergency. Log a $1450 expense | TC-06: every number comes from the `month_summary` view. TC-07: spending can't be edited because of the triggers, so the app asks first, and health goes to 96.7%. TC-08: the emergency takes health to 0% but no faint. TC-09: regular spending reaches the budget and the penguin faints. |
| 3:20 | TC-10, 11, 12, 13 | Load sample accounts, log in as `maya_k`, open History, open the Shop and try the Top Hat, take off and put back the Beanie. Log in as `devon_p` and buy the Ice Cream Cone | TC-10: December was created from November automatically. TC-11: streaks use window functions through Drizzle's `sql` tag, and they match my Check-in 2 answer key. TC-12: the token balance is computed, so the app checks it. TC-13: buy, tokens go to 0, wear it. |
| 4:20 | Roadblock | `checkin-3.md` section 5.1 | Drizzle wraps SQLite errors, so `error.message` was the SQL and its params, and the real error was on `error.cause`. I found it by logging the generated SQL and reading Drizzle's source, then fixed it by walking the cause chain. The full walkthrough is in the write-up. |
| 4:50 | End | `mobile/.maestro` | All 13 cases are also automated Maestro flows and pass. |

TC-09's automated flow also shows the mood going Content → Tired → Fainted. In the video, TC-08 and TC-09 share one account to save time, so the emergency has already taken health to 0% before the faint.
