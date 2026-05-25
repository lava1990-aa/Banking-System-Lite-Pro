import { Router, type IRouter } from "express";
import { db, bankAccountsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { CreateAccountBody, GetAccountParams } from "@workspace/api-zod";

const router: IRouter = Router();

function mapAccount(a: typeof bankAccountsTable.$inferSelect) {
  return {
    id: a.id,
    userId: a.userId,
    accountNumber: a.accountNumber,
    accountType: a.accountType,
    currency: a.currency,
    balance: Number(a.balance),
    availableBalance: Number(a.availableBalance),
    status: a.status,
    iban: a.iban,
    swift: a.swift,
    createdAt: a.createdAt.toISOString(),
  };
}

router.get("/accounts", requireAuth, async (req, res): Promise<void> => {
  const accounts = await db.select().from(bankAccountsTable).where(eq(bankAccountsTable.userId, req.dbUserId!));
  res.json(accounts.map(mapAccount));
});

router.post("/accounts", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateAccountBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const accountNumber = `NS${Date.now().toString().slice(-10)}`;
  const iban = `GB${Math.random().toString(36).slice(2, 20).toUpperCase()}`;

  const [account] = await db.insert(bankAccountsTable).values({
    userId: req.dbUserId!,
    accountNumber,
    accountType: parsed.data.accountType,
    currency: parsed.data.currency,
    iban,
    swift: "NSAFGB2L",
  }).returning();

  res.status(201).json(mapAccount(account));
});

router.get("/accounts/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetAccountParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [account] = await db.select().from(bankAccountsTable)
    .where(and(eq(bankAccountsTable.id, params.data.id), eq(bankAccountsTable.userId, req.dbUserId!)));

  if (!account) {
    res.status(404).json({ error: "Account not found" });
    return;
  }

  res.json(mapAccount(account));
});

export default router;
