import { getAuth } from "@clerk/express";
import type { Request, Response, NextFunction } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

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

  // JIT provision user in DB
  let [user] = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId));
  if (!user) {
    const email = auth.sessionClaims?.email as string ?? "";
    const firstName = auth.sessionClaims?.firstName as string ?? null;
    const lastName = auth.sessionClaims?.lastName as string ?? null;
    [user] = await db.insert(usersTable).values({
      clerkId,
      email,
      firstName,
      lastName,
    }).returning();
  }

  req.dbUserId = user.id;
  next();
};
