import { sql } from 'drizzle-orm';
import {
  foreignKey,
  integer,
  primaryKey,
  real,
  sqliteTable,
  sqliteView,
  text,
  unique,
} from 'drizzle-orm/sqlite-core';

// Mirrors db/schema.sql. The real DDL (checks, triggers, views) is in the
// first migration; this file gives the ORM types to query with.

const localNow = sql`(datetime('now', 'localtime'))`;

export const colors = sqliteTable('colors', {
  colorName: text('color_name').primaryKey(),
});

export const slots = sqliteTable('slots', {
  slotName: text('slot_name').primaryKey(),
});

export const moodBands = sqliteTable('mood_bands', {
  moodName: text('mood_name').primaryKey(),
  minHealth: real('min_health').notNull().unique(),
});

export const users = sqliteTable('users', {
  userId: integer('user_id').primaryKey(),
  email: text('email').notNull().unique(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
});

export const penguins = sqliteTable('penguins', {
  penguinId: integer('penguin_id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .unique()
    .references(() => users.userId),
  penguinName: text('penguin_name').notNull(),
  colorName: text('color_name')
    .notNull()
    .references(() => colors.colorName),
});

export const budgetMonths = sqliteTable(
  'budget_months',
  {
    monthId: integer('month_id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.userId),
    month: text('month').notNull(),
    income: real('income').notNull(),
    savingsGoal: real('savings_goal').notNull(),
  },
  (t) => [unique().on(t.userId, t.month)],
);

export const bills = sqliteTable(
  'bills',
  {
    billId: integer('bill_id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.userId),
    billName: text('bill_name').notNull(),
  },
  (t) => [unique().on(t.userId, t.billName)],
);

export const billAmounts = sqliteTable(
  'bill_amounts',
  {
    billId: integer('bill_id')
      .notNull()
      .references(() => bills.billId),
    effectiveMonth: text('effective_month').notNull(),
    amount: real('amount').notNull(),
  },
  (t) => [primaryKey({ columns: [t.billId, t.effectiveMonth] })],
);

export const expenses = sqliteTable(
  'expenses',
  {
    expenseId: integer('expense_id').primaryKey(),
    userId: integer('user_id').notNull(),
    amount: real('amount').notNull(),
    merchant: text('merchant').notNull(),
    loggedAt: text('logged_at').notNull().default(localNow),
    month: text('month').generatedAlwaysAs(sql`substr(logged_at, 1, 7)`, {
      mode: 'virtual',
    }),
  },
  (t) => [
    foreignKey({
      columns: [t.userId, t.month],
      foreignColumns: [budgetMonths.userId, budgetMonths.month],
    }),
  ],
);

export const emergencies = sqliteTable(
  'emergencies',
  {
    emergencyId: integer('emergency_id').primaryKey(),
    userId: integer('user_id').notNull(),
    description: text('description').notNull(),
    amount: real('amount').notNull(),
    loggedAt: text('logged_at').notNull().default(localNow),
    month: text('month').generatedAlwaysAs(sql`substr(logged_at, 1, 7)`, {
      mode: 'virtual',
    }),
  },
  (t) => [
    foreignKey({
      columns: [t.userId, t.month],
      foreignColumns: [budgetMonths.userId, budgetMonths.month],
    }),
  ],
);

export const shopItems = sqliteTable(
  'shop_items',
  {
    itemId: integer('item_id').primaryKey(),
    itemName: text('item_name').notNull().unique(),
    slotName: text('slot_name')
      .notNull()
      .references(() => slots.slotName),
    tokenCost: integer('token_cost').notNull(),
  },
  (t) => [unique().on(t.itemId, t.slotName)],
);

export const purchases = sqliteTable(
  'purchases',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => users.userId),
    itemId: integer('item_id')
      .notNull()
      .references(() => shopItems.itemId),
    purchasedAt: text('purchased_at').notNull().default(localNow),
  },
  (t) => [primaryKey({ columns: [t.userId, t.itemId] })],
);

export const equipped = sqliteTable(
  'equipped',
  {
    userId: integer('user_id').notNull(),
    slotName: text('slot_name').notNull(),
    itemId: integer('item_id').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.slotName] }),
    foreignKey({
      columns: [t.userId, t.itemId],
      foreignColumns: [purchases.userId, purchases.itemId],
    }),
    foreignKey({
      columns: [t.itemId, t.slotName],
      foreignColumns: [shopItems.itemId, shopItems.slotName],
    }),
  ],
);

export const monthSummary = sqliteView('month_summary', {
  monthId: integer('month_id').notNull(),
  userId: integer('user_id').notNull(),
  month: text('month').notNull(),
  income: real('income').notNull(),
  savingsGoal: real('savings_goal').notNull(),
  fixedCosts: real('fixed_costs').notNull(),
  freeBudget: real('free_budget').notNull(),
  regularSpent: real('regular_spent').notNull(),
  emergencySpent: real('emergency_spent').notNull(),
  emergencyCount: integer('emergency_count').notNull(),
  healthPct: real('health_pct').notNull(),
  fainted: integer('fainted', { mode: 'boolean' }).notNull(),
  mood: text('mood').notNull(),
}).existing();
