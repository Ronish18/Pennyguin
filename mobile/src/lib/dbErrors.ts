// Drizzle wraps every SQLite failure in a DrizzleQueryError whose message is
// "Failed query: <sql> params: <values>". The real reason is on .cause, so walk
// the chain and map it to something a user can read.

const RULES: [RegExp, string][] = [
  [/UNIQUE constraint failed: users\.email/, 'That email is already registered.'],
  [/UNIQUE constraint failed: users\.username/, 'That username is taken.'],
  [/UNIQUE constraint failed: budget_months/, 'That month is already set up.'],
  [/UNIQUE constraint failed: bills/, 'You already have a bill with that name.'],
  [/UNIQUE constraint failed: purchases/, 'You already own that item.'],
  [/FOREIGN KEY constraint failed/, "That doesn't match anything saved yet. Set up this month first."],
  [/CHECK constraint failed/, "That value isn't allowed."],
  [/cannot be (edited|deleted)/, "Saved spending can't be changed."],
];

export function rootCause(error: unknown): string {
  let current: unknown = error;
  while (current instanceof Error && current.cause) current = current.cause;
  return current instanceof Error ? current.message : String(current);
}

export function friendlyDbError(error: unknown): string {
  const cause = rootCause(error);
  for (const [pattern, message] of RULES) {
    if (pattern.test(cause)) return message;
  }
  return 'Something went wrong saving that. Please try again.';
}
