import { Router, type IRouter } from "express";
import { db, supportTicketsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import {
  CreateSupportTicketBody,
  GetSupportTicketParams,
  UpdateSupportTicketParams,
  UpdateSupportTicketBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapTicket(t: typeof supportTicketsTable.$inferSelect) {
  return {
    id: t.id,
    userId: t.userId,
    subject: t.subject,
    description: t.description,
    status: t.status,
    priority: t.priority,
    category: t.category,
    assignedTo: t.assignedTo,
    resolution: t.resolution,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

router.get("/support/tickets", requireAuth, async (req, res): Promise<void> => {
  const tickets = await db.select().from(supportTicketsTable)
    .where(eq(supportTicketsTable.userId, req.dbUserId!))
    .orderBy(desc(supportTicketsTable.createdAt));
  res.json(tickets.map(mapTicket));
});

router.post("/support/tickets", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateSupportTicketBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [ticket] = await db.insert(supportTicketsTable).values({
    userId: req.dbUserId!,
    ...parsed.data,
  }).returning();

  res.status(201).json(mapTicket(ticket));
});

router.get("/support/tickets/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetSupportTicketParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [ticket] = await db.select().from(supportTicketsTable)
    .where(and(eq(supportTicketsTable.id, params.data.id), eq(supportTicketsTable.userId, req.dbUserId!)));

  if (!ticket) {
    res.status(404).json({ error: "Ticket not found" });
    return;
  }

  res.json(mapTicket(ticket));
});

router.patch("/support/tickets/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateSupportTicketParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateSupportTicketBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [ticket] = await db.update(supportTicketsTable)
    .set({ ...body.data, updatedAt: new Date() })
    .where(eq(supportTicketsTable.id, params.data.id))
    .returning();

  if (!ticket) {
    res.status(404).json({ error: "Ticket not found" });
    return;
  }

  res.json(mapTicket(ticket));
});

export default router;
