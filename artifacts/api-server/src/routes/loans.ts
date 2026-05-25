import { Router, type IRouter } from "express";
import { db, loansTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { ApplyForLoanBody, GetLoanParams } from "@workspace/api-zod";

const router: IRouter = Router();

function mapLoan(l: typeof loansTable.$inferSelect) {
  return {
    id: l.id,
    userId: l.userId,
    principalAmount: Number(l.principalAmount),
    outstandingBalance: Number(l.outstandingBalance),
    currency: l.currency,
    status: l.status,
    interestRate: Number(l.interestRate),
    termMonths: l.termMonths,
    monthlyPayment: l.monthlyPayment ? Number(l.monthlyPayment) : null,
    purpose: l.purpose,
    nextPaymentDate: l.nextPaymentDate ? l.nextPaymentDate.toISOString() : null,
    createdAt: l.createdAt.toISOString(),
  };
}

router.get("/loans", requireAuth, async (req, res): Promise<void> => {
  const loans = await db.select().from(loansTable).where(eq(loansTable.userId, req.dbUserId!));
  res.json(loans.map(mapLoan));
});

router.post("/loans", requireAuth, async (req, res): Promise<void> => {
  const parsed = ApplyForLoanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const interestRate = 8.5;
  const monthlyRate = interestRate / 100 / 12;
  const n = parsed.data.termMonths;
  const P = parsed.data.principalAmount;
  const monthlyPayment = (P * monthlyRate * Math.pow(1 + monthlyRate, n)) / (Math.pow(1 + monthlyRate, n) - 1);

  const nextPayment = new Date();
  nextPayment.setMonth(nextPayment.getMonth() + 1);

  const [loan] = await db.insert(loansTable).values({
    userId: req.dbUserId!,
    principalAmount: String(P),
    outstandingBalance: String(P),
    currency: parsed.data.currency,
    interestRate: String(interestRate),
    termMonths: n,
    monthlyPayment: String(Math.round(monthlyPayment * 100) / 100),
    purpose: parsed.data.purpose,
    nextPaymentDate: nextPayment,
  }).returning();

  res.status(201).json(mapLoan(loan));
});

router.get("/loans/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetLoanParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [loan] = await db.select().from(loansTable)
    .where(and(eq(loansTable.id, params.data.id), eq(loansTable.userId, req.dbUserId!)));

  if (!loan) {
    res.status(404).json({ error: "Loan not found" });
    return;
  }

  res.json(mapLoan(loan));
});

export default router;
