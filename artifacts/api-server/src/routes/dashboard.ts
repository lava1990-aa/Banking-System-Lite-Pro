import { Router, type IRouter } from "express";
import { db, bankAccountsTable, transactionsTable } from "@workspace/db";
import { eq, sum, desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/dashboard/summary", requireAuth, async (req, res): Promise<void> => {
  const accounts = await db.select().from(bankAccountsTable).where(eq(bankAccountsTable.userId, req.dbUserId!));

  const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance), 0);

  // Monthly income/expenses
  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const txs = await db.select().from(transactionsTable)
    .where(eq(transactionsTable.userId, req.dbUserId!));

  const monthlyTxs = txs.filter(t => new Date(t.createdAt) >= firstOfMonth);
  const monthlyIncome = monthlyTxs.filter(t => t.type === "deposit").reduce((s, t) => s + Number(t.amount), 0);
  const monthlyExpenses = monthlyTxs.filter(t => t.type !== "deposit").reduce((s, t) => s + Number(t.amount), 0);
  const pendingTransactions = txs.filter(t => t.status === "pending").length;
  const savingsRate = monthlyIncome > 0 ? Math.round(((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100) : 0;

  res.json({
    totalBalance,
    monthlyIncome,
    monthlyExpenses,
    totalAccounts: accounts.length,
    pendingTransactions,
    savingsRate,
    currency: "USD",
  });
});

router.get("/dashboard/spending-analytics", requireAuth, async (req, res): Promise<void> => {
  const txs = await db.select().from(transactionsTable).where(eq(transactionsTable.userId, req.dbUserId!));

  const months: Record<string, { income: number; expenses: number; cats: Record<string, { amount: number; count: number }> }> = {};

  for (const tx of txs) {
    const d = new Date(tx.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (!months[key]) months[key] = { income: 0, expenses: 0, cats: {} };

    if (tx.type === "deposit") {
      months[key].income += Number(tx.amount);
    } else {
      months[key].expenses += Number(tx.amount);
      const cat = tx.category ?? "Other";
      if (!months[key].cats[cat]) months[key].cats[cat] = { amount: 0, count: 0 };
      months[key].cats[cat].amount += Number(tx.amount);
      months[key].cats[cat].count += 1;
    }
  }

  const result = Object.entries(months)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, data]) => ({
      month,
      income: data.income,
      expenses: data.expenses,
      categories: Object.entries(data.cats).map(([category, v]) => ({
        category,
        amount: v.amount,
        count: v.count,
      })),
    }));

  res.json(result);
});

router.get("/dashboard/recent-activity", requireAuth, async (req, res): Promise<void> => {
  const txs = await db.select().from(transactionsTable)
    .where(eq(transactionsTable.userId, req.dbUserId!))
    .orderBy(desc(transactionsTable.createdAt))
    .limit(10);

  res.json(txs.map(t => ({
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
  })));
});

export default router;
