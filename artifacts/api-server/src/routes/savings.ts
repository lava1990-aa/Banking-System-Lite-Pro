import { Router, type IRouter } from "express";
import { db, savingsGoalsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { CreateSavingsGoalBody, UpdateSavingsGoalParams, UpdateSavingsGoalBody, DeleteSavingsGoalParams } from "@workspace/api-zod";

const router: IRouter = Router();

function mapGoal(g: typeof savingsGoalsTable.$inferSelect) {
  return {
    id: g.id,
    userId: g.userId,
    name: g.name,
    targetAmount: Number(g.targetAmount),
    currentAmount: Number(g.currentAmount),
    currency: g.currency,
    status: g.status,
    deadline: g.deadline ? g.deadline.toISOString() : null,
    iconEmoji: g.iconEmoji,
    color: g.color,
    autoContribute: g.autoContribute,
    autoAmount: g.autoAmount ? Number(g.autoAmount) : null,
    createdAt: g.createdAt.toISOString(),
  };
}

router.get("/savings", requireAuth, async (req, res): Promise<void> => {
  const goals = await db.select().from(savingsGoalsTable).where(eq(savingsGoalsTable.userId, req.dbUserId!));
  res.json(goals.map(mapGoal));
});

router.post("/savings", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateSavingsGoalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [goal] = await db.insert(savingsGoalsTable).values({
    userId: req.dbUserId!,
    name: parsed.data.name,
    targetAmount: String(parsed.data.targetAmount),
    currency: parsed.data.currency,
    deadline: parsed.data.deadline ? new Date(parsed.data.deadline) : null,
    iconEmoji: parsed.data.iconEmoji ?? null,
    color: parsed.data.color ?? "#3B82F6",
    autoContribute: parsed.data.autoContribute ?? false,
    autoAmount: parsed.data.autoAmount ? String(parsed.data.autoAmount) : null,
  }).returning();

  res.status(201).json(mapGoal(goal));
});

router.patch("/savings/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateSavingsGoalParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateSavingsGoalBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (body.data.name !== undefined) updateData.name = body.data.name;
  if (body.data.currentAmount !== undefined) updateData.currentAmount = String(body.data.currentAmount);
  if (body.data.targetAmount !== undefined) updateData.targetAmount = String(body.data.targetAmount);
  if (body.data.status !== undefined) updateData.status = body.data.status;
  if (body.data.deadline !== undefined) updateData.deadline = new Date(body.data.deadline);
  if (body.data.autoContribute !== undefined) updateData.autoContribute = body.data.autoContribute;
  if (body.data.autoAmount !== undefined) updateData.autoAmount = body.data.autoAmount ? String(body.data.autoAmount) : null;

  const [goal] = await db.update(savingsGoalsTable)
    .set(updateData)
    .where(and(eq(savingsGoalsTable.id, params.data.id), eq(savingsGoalsTable.userId, req.dbUserId!)))
    .returning();

  if (!goal) {
    res.status(404).json({ error: "Savings goal not found" });
    return;
  }

  res.json(mapGoal(goal));
});

router.delete("/savings/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteSavingsGoalParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [goal] = await db.delete(savingsGoalsTable)
    .where(and(eq(savingsGoalsTable.id, params.data.id), eq(savingsGoalsTable.userId, req.dbUserId!)))
    .returning();

  if (!goal) {
    res.status(404).json({ error: "Savings goal not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
