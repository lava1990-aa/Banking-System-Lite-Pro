import { getAuth } from "@clerk/express";
import type { Request, Response, NextFunction } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { seedDemoData } from "../lib/seedDemoData";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      dbUserId?: string;
    }
  }
}

export const requireAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const auth = getAuth(req);
  const clerkId = auth?.userId;
  if (!clerkId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = clerkId;

  // JIT provision user in DB — upsert to handle concurrent first requests gracefully
  const email = (auth.sessionClaims?.email as string | undefined) ?? "";
  const firstName = (auth.sessionClaims?.firstName as string | undefined) ?? null;
  const lastName = (auth.sessionClaims?.lastName as string | undefined) ?? null;

  let [user] = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId));

  if (!user) {
    // Use ON CONFLICT DO NOTHING to guard against race conditions when many
    // requests fire simultaneously before any one completes the insert
    const inserted = await db
      .insert(usersTable)
      .values({ clerkId, email, firstName, lastName })
      .onConflictDoNothing()
      .returning();

    if (inserted.length > 0) {
      user = inserted[0];
      // Seed demo data for brand-new users — fire and forget so we don't slow the request
      seedDemoData(user.id, firstName).catch((err) => {
        req.log?.warn({ err }, "seedDemoData failed");
      });
    } else {
      // Another concurrent request already inserted — fetch the record
      [user] = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId));
    }
  }

  if (!user) {
    res.status(500).json({ error: "Failed to provision user" });
    return;
  }

  req.dbUserId = user.id;
  next();
};
