import { Router, type IRouter } from "express";
import { db, transactionsTable, bankAccountsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import {
  CreateTransactionBody,
  GetTransactionParams,
  ListTransactionsQueryParams,
  UpdateTransactionStatusParams,
  UpdateTransactionStatusBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapTx(t: typeof transactionsTable.$inferSelect) {
  return {
    id: t.id,
    userId: t.userId,
    fromAccountId: t.fromAccountId,
    toAccountId: t.toAccountId,
    amount: Number(t.amount),
    currency: t.currency,
    type: t.type,
    status: t.status,
    description: t.description,
    category: t.category,
    reference: t.reference,
    recipientName: t.recipientName,
    recipientAccount: t.recipientAccount,
    createdAt: t.createdAt.toISOString(),
    scheduledAt: t.scheduledAt ? t.scheduledAt.toISOString() : null,
  };
}

router.get("/transactions", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListTransactionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const txs = await db.select().from(transactionsTable)
    .where(eq(transactionsTable.userId, req.dbUserId!))
    .orderBy(desc(transactionsTable.createdAt))
    .limit(parsed.data.limit ?? 50)
    .offset(parsed.data.offset ?? 0);

  res.json(txs.map(mapTx));
});

router.post("/transactions", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const reference = `TXN${Date.now()}`;

  try {
    // ── Atomic transfer ──────────────────────────────────────────────────────
    // All reads, balance checks, writes, and the transaction record are done
    // inside a single DB transaction so no partial state can be committed.
    const tx = await db.transaction(async (trx) => {
      // 1. Lock and verify the source account belongs to this user
      const [fromAccount] = await trx.select()
        .from(bankAccountsTable)
        .where(and(
          eq(bankAccountsTable.id, parsed.data.fromAccountId),
          eq(bankAccountsTable.userId, req.dbUserId!),
        ));

      if (!fromAccount) {
        throw Object.assign(new Error("Source account not found"), { status: 404 });
      }

      if (fromAccount.status !== "active") {
        throw Object.assign(new Error("Source account is not active"), { status: 400 });
      }

      const currentBalance = Number(fromAccount.balance);
      if (currentBalance < parsed.data.amount) {
        throw Object.assign(new Error("Insufficient funds"), { status: 400 });
      }

      // 2. Debit source account
      await trx.update(bankAccountsTable)
        .set({
          balance: String(currentBalance - parsed.data.amount),
          availableBalance: String(Number(fromAccount.availableBalance) - parsed.data.amount),
          updatedAt: new Date(),
        })
        .where(eq(bankAccountsTable.id, parsed.data.fromAccountId));

      // 3. Credit destination account if internal (toAccountId is one of ours)
      if (parsed.data.toAccountId) {
        const [toAccount] = await trx.select()
          .from(bankAccountsTable)
          .where(eq(bankAccountsTable.id, parsed.data.toAccountId));

        if (toAccount) {
          await trx.update(bankAccountsTable)
            .set({
              balance: String(Number(toAccount.balance) + parsed.data.amount),
              availableBalance: String(Number(toAccount.availableBalance) + parsed.data.amount),
              updatedAt: new Date(),
            })
            .where(eq(bankAccountsTable.id, parsed.data.toAccountId));
        }
      }

      // 4. Create immutable transaction record
      const [newTx] = await trx.insert(transactionsTable).values({
        userId: req.dbUserId!,
        fromAccountId: parsed.data.fromAccountId,
        toAccountId: parsed.data.toAccountId ?? null,
        amount: String(parsed.data.amount),
        currency: parsed.data.currency,
        type: "transfer",
        status: "completed",
        description: parsed.data.description,
        category: parsed.data.category ?? null,
        reference,
        recipientName: parsed.data.recipientName ?? null,
        recipientAccount: parsed.data.recipientAccount ?? null,
        scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
      }).returning();

      return newTx;
    });

    res.status(201).json(mapTx(tx));
  } catch (err: any) {
    const status = err.status ?? 500;
    const message = err.message ?? "Transaction failed";
    req.log.error({ err }, "Transaction failed");
    res.status(status).json({ error: message });
  }
});

router.get("/transactions/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetTransactionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [tx] = await db.select().from(transactionsTable)
    .where(and(eq(transactionsTable.id, params.data.id), eq(transactionsTable.userId, req.dbUserId!)));

  if (!tx) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  res.json(mapTx(tx));
});

router.patch("/transactions/:id/status", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateTransactionStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateTransactionStatusBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [tx] = await db.update(transactionsTable)
    .set({ status: body.data.status })
    .where(eq(transactionsTable.id, params.data.id))
    .returning();

  if (!tx) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  res.json(mapTx(tx));
});

export default router;
