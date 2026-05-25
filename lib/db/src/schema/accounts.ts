import { pgTable, text, numeric, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const bankAccountsTable = pgTable("bank_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  accountNumber: text("account_number").notNull().unique(),
  accountType: text("account_type", { enum: ["checking", "savings", "business"] }).notNull().default("checking"),
  currency: text("currency").notNull().default("USD"),
  balance: numeric("balance", { precision: 18, scale: 2 }).notNull().default("0"),
  availableBalance: numeric("available_balance", { precision: 18, scale: 2 }).notNull().default("0"),
  status: text("status", { enum: ["active", "frozen", "closed"] }).notNull().default("active"),
  iban: text("iban"),
  swift: text("swift"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertBankAccountSchema = createInsertSchema(bankAccountsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertBankAccount = z.infer<typeof insertBankAccountSchema>;
export type BankAccount = typeof bankAccountsTable.$inferSelect;
