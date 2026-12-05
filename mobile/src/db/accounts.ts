import * as Crypto from 'expo-crypto';
import { eq, or } from 'drizzle-orm';

import { db } from './client';
import { users } from './schema';

export type SessionUser = { userId: number; username: string };

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password: string, salt: string) {
  const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salt + password);
  return `${salt}:${hash}`;
}

export function hashNewPassword(password: string) {
  return hashPassword(password, toHex(Crypto.getRandomBytes(16)));
}

export async function createUser(email: string, username: string, password: string) {
  const passwordHash = await hashNewPassword(password);
  return db
    .insert(users)
    .values({ email, username, passwordHash })
    .returning({ userId: users.userId, username: users.username })
    .get();
}

// email and username are COLLATE NOCASE, so this match ignores case.
export async function logIn(login: string, password: string): Promise<SessionUser | null> {
  const user = db
    .select()
    .from(users)
    .where(or(eq(users.email, login), eq(users.username, login)))
    .get();
  if (!user) return null;

  const [salt] = user.passwordHash.split(':');
  if ((await hashPassword(password, salt)) !== user.passwordHash) return null;
  return { userId: user.userId, username: user.username };
}
