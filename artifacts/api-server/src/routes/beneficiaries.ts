import { Router, type IRouter } from "express";
import { db, beneficiariesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { CreateBeneficiaryBody, DeleteBeneficiaryParams } from "@workspace/api-zod";

const router: IRouter = Router();

function mapBeneficiary(b: typeof beneficiariesTable.$inferSelect) {
  return {
    id: b.id,
    userId: b.userId,
    name: b.name,
    accountNumber: b.accountNumber,
    bankName: b.bankName,
    iban: b.iban,
    email: b.email,
    phone: b.phone,
    currency: b.currency,
    createdAt: b.createdAt.toISOString(),
  };
}

router.get("/beneficiaries", requireAuth, async (req, res): Promise<void> => {
  const beneficiaries = await db.select().from(beneficiariesTable).where(eq(beneficiariesTable.userId, req.dbUserId!));
  res.json(beneficiaries.map(mapBeneficiary));
});

router.post("/beneficiaries", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateBeneficiaryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [b] = await db.insert(beneficiariesTable).values({
    userId: req.dbUserId!,
    ...parsed.data,
  }).returning();

  res.status(201).json(mapBeneficiary(b));
});

router.delete("/beneficiaries/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteBeneficiaryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [b] = await db.delete(beneficiariesTable)
    .where(and(eq(beneficiariesTable.id, params.data.id), eq(beneficiariesTable.userId, req.dbUserId!)))
    .returning();

  if (!b) {
    res.status(404).json({ error: "Beneficiary not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
