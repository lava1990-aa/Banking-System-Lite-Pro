import { pgTable, text, numeric, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { bankAccountsTable } from "./accounts";

export const cardsTable = pgTable("cards", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  accountId: uuid("account_id").notNull().references(() => bankAccountsTable.id, { onDelete: "cascade" }),
  cardNumber: text("card_number").notNull().unique(),
  cardType: text("card_type", { enum: ["virtual", "physical"] }).notNull().default("virtual"),
  status: text("status", { enum: ["active", "frozen", "cancelled", "expired"] }).notNull().default("active"),
  cardholderName: text("cardholder_name"),
  expiryDate: text("expiry_date").notNull(),
  cvv: text("cvv"),
  spendingLimit: numeric("spending_limit", { precision: 18, scale: 2 }),
  spendingLimitPeriod: text("spending_limit_period", { enum: ["daily", "weekly", "monthly"] }),
  color: text("color"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCardSchema = createInsertSchema(cardsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCard = z.infer<typeof insertCardSchema>;
export type Card = typeof cardsTable.$inferSelect;
