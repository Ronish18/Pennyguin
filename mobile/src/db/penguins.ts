import { eq } from 'drizzle-orm';

import { db } from './client';
import { colors, penguins } from './schema';

export function getPenguin(userId: number) {
  return db.select().from(penguins).where(eq(penguins.userId, userId)).get();
}

export function listColors() {
  return db.select().from(colors).all().map((c) => c.colorName);
}

export function createPenguin(userId: number, penguinName: string, colorName: string) {
  return db.insert(penguins).values({ userId, penguinName, colorName }).returning().get();
}
