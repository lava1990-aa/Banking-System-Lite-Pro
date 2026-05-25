import { Router, type IRouter } from "express";
import { db, usersTable, bankAccountsTable, transactionsTable, loansTable, supportTicketsTable } from "@workspace/db";
import { eq, count, sum, and, gte } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { AdminVerifyUserParams, AdminVerifyUserBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function requireAdmin(req: any, res: any, next: any): Promise<void> {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.dbUserId!));
  if (!user || user.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  next();
}

function mapUser(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    phone: u.phone,
    avatarUrl: u.avatarUrl,
    role: u.role,
    kycStatus: u.kycStatus,
    isActive: u.isActive,
    createdAt: u.createdAt.toISOString(),
  };
}

router.get("/admin/users", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const users = await db.select().from(usersTable);
  res.json(users.map(mapUser));
});

router.patch("/admin/users/:id/verify", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const params = AdminVerifyUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = AdminVerifyUserBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { updatedAt: new Date(), kycStatus: body.data.kycStatus };
  if (body.data.isActive !== undefined) updateData.isActive = body.data.isActive;

  const [user] = await db.update(usersTable)
    .set(updateData)
    .where(eq(usersTable.id, params.data.id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(mapUser(user));
});

router.get("/admin/stats", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const [{ totalUsers }] = await db.select({ totalUsers: count() }).from(usersTable);
  const [{ totalAccounts }] = await db.select({ totalAccounts: count() }).from(bankAccountsTable);
  const [{ totalVol }] = await db.select({ totalVol: sum(transactionsTable.amount) }).from(transactionsTable);
  const [{ activeLoans }] = await db.select({ activeLoans: count() }).from(loansTable).where(eq(loansTable.status, "active"));
  const [{ openTickets }] = await db.select({ openTickets: count() }).from(supportTicketsTable).where(eq(supportTicketsTable.status, "open"));
  const [{ verifiedUsers }] = await db.select({ verifiedUsers: count() }).from(usersTable).where(eq(usersTable.kycStatus, "verified"));

  const firstOfMonth = new Date();
  firstOfMonth.setDate(1);
  firstOfMonth.setHours(0, 0, 0, 0);
  const [{ monthlySignups }] = await db.select({ monthlySignups: count() }).from(usersTable).where(gte(usersTable.createdAt, firstOfMonth));

  res.json({
    totalUsers: totalUsers ?? 0,
    totalAccounts: totalAccounts ?? 0,
    totalTransactionVolume: Number(totalVol ?? 0),
    activeLoans: activeLoans ?? 0,
    openTickets: openTickets ?? 0,
    flaggedTransactions: 0,
    monthlySignups: monthlySignups ?? 0,
    verifiedUsers: verifiedUsers ?? 0,
  });
});

export default router;
