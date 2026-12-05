# Check-in 3: Test Cases

Each case has a matching Maestro flow in `mobile/.maestro/`, and the demo video follows the same order. "Caught by" says which layer stops bad input: the app's checks in `validation.ts`, or the database constraint, with the error mapped by `dbErrors.ts`.

| ID | Feature | Steps | Expected result | Caught by | Flow | Result |
| --- | --- | --- | --- | --- | --- | --- |
| TC-01 | Sign up validation | Submit an empty form, then `maya@`, `no spaces`, `short`, then valid values | Each field shows its own error and nothing is inserted. Valid values create the account and open home | App | `tc01-sign-up-validation.yaml` | Pass |
| TC-02 | Duplicate account | Sign up, log out, sign up again with the same email and a new username | "That email is already registered." No crash | Database (`UNIQUE` on `users.email`) | `tc02-duplicate-account.yaml` | Pass |
| TC-03 | Log in | Submit blank, then a wrong password, then the username in upper case with the right password | Blank and wrong password are rejected. The upper-case username logs in (`COLLATE NOCASE`) | App + database | `tc03-log-in.yaml` | Pass |
| TC-04 | Penguin setup | Save with no name and no color, then a name of only spaces, then `Pebble` + Blue | "Penguin name can't be blank." and "Pick a color.", then the home screen | App (colors come from the `colors` table) | `tc04-penguin-setup.yaml` | Pass |
| TC-05 | Month setup | Submit empty, then income `12.345`, then $1000 income / $200 savings / $900 rent, then a second bill `rent`, then remove it and set income to $3200 | Required-field errors, "must be a dollar amount", "use up all of your income" (free budget ≤ $0), "You already have a bill called rent.", then the home screen | App (free budget spans three tables, so no CHECK can enforce it). The month, bills and amounts save in one transaction | `tc05-month-setup.yaml` | Pass |
| TC-06 | Home screen | Set up a month with $3200 income, $1400 rent, $300 savings | Health 100.0% · Happy, free budget and left to spend $1500.00, spent $0.00, emergencies $0.00 (0) | Read-only: every number comes from the `month_summary` view | `tc06-home-summary.yaml` | Pass |
