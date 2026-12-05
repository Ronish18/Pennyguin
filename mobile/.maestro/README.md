# UI tests

Maestro flows for the check-in 3 test cases, run against Expo Go on the iOS simulator.

```sh
brew install openjdk mobile-dev-inc/tap/maestro
export JAVA_HOME=/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home

npx expo start --ios          # in one terminal
maestro test .maestro/tc*.yaml # in another, from mobile/
```

Each flow signs up a new user with a timestamped name, so they can run in any order against the same database. `common/` holds shared steps.

TC-10 to TC-13 use the sample accounts (Maya and Devon from `db/seed.sql`), and the flows load them if needed. TC-10 and TC-11 expect the current month to be 2026-12. TC-13 buys an item, which can't be undone, so it only passes on freshly loaded sample accounts. To start over, stop the app and delete the database. The app recreates it on the next launch:

```sh
xcrun simctl terminate booted host.exp.Exponent
rm "$(xcrun simctl get_app_container booted host.exp.Exponent data)"/Documents/ExponentExperienceData/@anonymous/pennyguin-*/SQLite/pennyguin.db*
```

`demo/` holds the flows for the narrated demo video. They run in order against one continuous session, so use `npm run demo` instead of running them one by one (see `docs/checkin-3/demo-script.md`). `npm run demo -- --auto --yes` runs the whole demo without pauses to check it still works.

