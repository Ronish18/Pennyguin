// Front-end checks that mirror the CHECK constraints in db/schema.sql, so bad
// input is caught with a readable message before it reaches SQLite.

export type Check<T> = { ok: true; value: T } | { ok: false; error: string };

const pass = <T>(value: T): Check<T> => ({ ok: true, value });
const fail = (error: string): Check<never> => ({ ok: false, error });

const MAX_MONEY = 1_000_000;

export function checkEmail(input: string): Check<string> {
  const email = input.trim();
  if (!email) return fail('Email is required.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email address.');
  return pass(email);
}

export function checkUsername(input: string): Check<string> {
  const username = input.trim();
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    return fail('Username must be 3–20 letters, numbers or underscores.');
  }
  return pass(username);
}

export function checkPassword(input: string): Check<string> {
  if (input.length < 8) return fail('Password must be at least 8 characters.');
  return pass(input);
}

export function checkText(input: string, field: string, maxLength = 40): Check<string> {
  const text = input.trim();
  if (!text) return fail(`${field} can't be blank.`);
  if (text.length > maxLength) return fail(`${field} must be ${maxLength} characters or fewer.`);
  return pass(text);
}

// Positive amount by default (expenses, emergencies, income). Pass
// allowZero for savings goals and bill amounts, which can be 0.
export function checkMoney(
  input: string,
  field: string,
  { allowZero = false } = {},
): Check<number> {
  const text = input.trim().replace(/^\$/, '').replace(/,/g, '');
  if (!text) return fail(`${field} is required.`);
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return fail(`${field} must be a dollar amount like 12.50.`);
  const amount = Number(text);
  if (amount === 0 && !allowZero) return fail(`${field} must be more than $0.`);
  if (amount > MAX_MONEY) return fail(`${field} looks too large.`);
  return pass(amount);
}
