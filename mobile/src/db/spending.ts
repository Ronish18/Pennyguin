import { db } from './client';
import { emergencies, expenses } from './schema';

// logged_at defaults to local time in SQLite and month is generated from it,
// so neither is sent from the app.
export function addExpense(userId: number, amount: number, merchant: string) {
  db.insert(expenses).values({ userId, amount, merchant }).run();
}

export function addEmergency(userId: number, description: string, amount: number) {
  db.insert(emergencies).values({ userId, description, amount }).run();
}
