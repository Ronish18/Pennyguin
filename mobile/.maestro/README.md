# UI tests

Maestro flows for the check-in 3 test cases, run against Expo Go on the iOS simulator.

```sh
brew install openjdk mobile-dev-inc/tap/maestro
export JAVA_HOME=/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home

npx expo start --ios          # in one terminal
maestro test .maestro/tc*.yaml # in another, from mobile/
```

Each flow signs up a new user with a timestamped name, so they can run in any order against the same database. `common/` holds shared steps.
