import { Router, type IRouter } from "express";
import { db, cardsTable, bankAccountsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { CreateCardBody, GetCardParams, UpdateCardParams, UpdateCardBody } from "@workspace/api-zod";
import { writeAuditLog } from "../lib/auditLog";

const router: IRouter = Router();

function mapCard(c: typeof cardsTable.$inferSelect) {
  return {
    id: c.id,
    userId: c.userId,
    accountId: c.accountId,
    cardNumber: c.cardNumber,
    cardType: c.cardType,
    status: c.status,
    cardholderName: c.cardholderName,
    expiryDate: c.expiryDate,
    cvv: c.cvv,
    spendingLimit: c.spendingLimit ? Number(c.spendingLimit) : null,
    spendingLimitPeriod: c.spendingLimitPeriod,
    color: c.color,
    createdAt: c.createdAt.toISOString(),
  };
}

router.get("/cards", requireAuth, async (req, res): Promise<void> => {
  const cards = await db.select().from(cardsTable).where(eq(cardsTable.userId, req.dbUserId!));
  res.json(cards.map(mapCard));
});

router.post("/cards", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateCardBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [account] = await db.select().from(bankAccountsTable)
    .where(and(eq(bankAccountsTable.id, parsed.data.accountId), eq(bankAccountsTable.userId, req.dbUserId!)));

  if (!account) {
    res.status(404).json({ error: "Account not found" });
    return;
  }

  const cardNumber = `4${Math.random().toString().slice(2, 5)} ${Math.random().toString().slice(2, 6)} ${Math.random().toString().slice(2, 6)} ${Math.random().toString().slice(2, 6)}`;
  const now = new Date();
  const expiry = `${String(now.getMonth() + 1).padStart(2, "0")}/${String(now.getFullYear() + 4).slice(2)}`;
  const cvv = Math.floor(100 + Math.random() * 900).toString();

  const [card] = await db.insert(cardsTable).values({
    userId: req.dbUserId!,
    accountId: parsed.data.accountId,
    cardNumber,
    cardType: parsed.data.cardType,
    cardholderName: parsed.data.cardholderName ?? null,
    expiryDate: expiry,
    cvv,
    color: parsed.data.color ?? "#1E40AF",
  }).returning();

  void writeAuditLog({
    userId: req.dbUserId!,
    action: "card.created",
    resource: "card",
    resourceId: card.id,
    metadata: { cardType: card.cardType },
    req,
  });

  res.status(201).json(mapCard(card));
});

router.get("/cards/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetCardParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [card] = await db.select().from(cardsTable)
    .where(and(eq(cardsTable.id, params.data.id), eq(cardsTable.userId, req.dbUserId!)));

  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }

  res.json(mapCard(card));
});

router.patch("/cards/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateCardParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateCardBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (body.data.status !== undefined) updateData.status = body.data.status;
  if (body.data.spendingLimit !== undefined) updateData.spendingLimit = body.data.spendingLimit ? String(body.data.spendingLimit) : null;
  if (body.data.spendingLimitPeriod !== undefined) updateData.spendingLimitPeriod = body.data.spendingLimitPeriod;

  const [card] = await db.update(cardsTable)
    .set(updateData)
    .where(and(eq(cardsTable.id, params.data.id), eq(cardsTable.userId, req.dbUserId!)))
    .returning();

  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }

  // Audit log for significant status changes
  if (body.data.status === "frozen") {
    void writeAuditLog({ userId: req.dbUserId!, action: "card.frozen", resource: "card", resourceId: card.id, req });
  } else if (body.data.status === "active") {
    void writeAuditLog({ userId: req.dbUserId!, action: "card.unfrozen", resource: "card", resourceId: card.id, req });
  } else if (body.data.spendingLimit !== undefined) {
    void writeAuditLog({
      userId: req.dbUserId!,
      action: "card.spending_limit_set",
      resource: "card",
      resourceId: card.id,
      metadata: { spendingLimit: body.data.spendingLimit, period: body.data.spendingLimitPeriod },
      req,
    });
  }

  res.json(mapCard(card));
});

router.delete("/cards/:id", requireAuth, async (req, res): Promise<void> => {
  const [card] = await db.select().from(cardsTable)
    .where(and(eq(cardsTable.id, req.params.id), eq(cardsTable.userId, req.dbUserId!)));

  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }

  await db.update(cardsTable)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(eq(cardsTable.id, req.params.id));

  void writeAuditLog({
    userId: req.dbUserId!,
    action: "card.deleted",
    resource: "card",
    resourceId: req.params.id,
    metadata: { cardNumber: card.cardNumber.slice(-4) },
    req,
  });

  res.json({ success: true });
});

export default router;
