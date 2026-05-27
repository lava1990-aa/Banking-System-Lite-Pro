---
name: Drizzle atomic transaction pattern for banking
description: How to correctly wrap multi-step financial operations in a single Drizzle db.transaction() with clean HTTP error propagation.
---

```ts
const result = await db.transaction(async (trx) => {
  // All reads, writes, and business logic go here using `trx` not `db`
  // Throw errors with a .status property for HTTP status propagation:
  throw Object.assign(new Error("Insufficient funds"), { status: 400 });
});
```

Catch block in the route:
```ts
} catch (err: any) {
  const status = err.status ?? 500;
  res.status(status).json({ error: err.message ?? "Failed" });
}
```

**Why:** Using `db` inside a `db.transaction()` callback creates a new connection and bypasses the transaction isolation. Always use `trx`. The `.status` pattern avoids nested try/catch for HTTP status codes.

**How to apply:** Every route that touches more than one table (balance debit + credit + transaction record) must use `db.transaction()`. The transfer route in `artifacts/api-server/src/routes/transactions.ts` is the canonical example.
