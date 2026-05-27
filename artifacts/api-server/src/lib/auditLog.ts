import { db, auditLogsTable } from "@workspace/db";
import type { Request } from "express";

export type AuditAction =
  | "user.login"
  | "user.logout"
  | "user.profile_update"
  | "transaction.created"
  | "transaction.flagged_velocity"
  | "transaction.flagged_large_amount"
  | "card.created"
  | "card.frozen"
  | "card.unfrozen"
  | "card.deleted"
  | "card.spending_limit_set"
  | "loan.applied"
  | "savings.created"
  | "savings.deposited"
  | "admin.user_verified"
  | "admin.user_rejected";

interface AuditOptions {
  userId?: string;
  action: AuditAction;
  resource: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  req?: Request;
}

export async function writeAuditLog(opts: AuditOptions): Promise<void> {
  try {
    await db.insert(auditLogsTable).values({
      userId: opts.userId ?? null,
      action: opts.action,
      resource: opts.resource,
      resourceId: opts.resourceId ?? null,
      metadata: opts.metadata ?? null,
      ipAddress: opts.req
        ? (opts.req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || opts.req.socket.remoteAddress || null
        : null,
      userAgent: opts.req ? opts.req.headers["user-agent"] || null : null,
    });
  } catch {
    // Audit log writes must never break the main flow
  }
}
