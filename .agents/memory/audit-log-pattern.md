---
name: Audit log fire-and-forget pattern
description: Audit log writes must never block or break the main request. Always void the promise and swallow all internal errors.
---

```ts
// Correct — fire-and-forget, never awaited in the request path
void writeAuditLog({ userId, action, resource, resourceId, metadata, req });
```

The `writeAuditLog` utility in `artifacts/api-server/src/lib/auditLog.ts` wraps the DB insert in a try/catch that swallows all errors silently.

**Why:** Audit logging is observability infrastructure. If the audit_logs table is unreachable, locked, or full, the primary banking operation must still succeed. A failed audit log write must never cause a 500 error for the user.

**How to apply:** After any successful mutating operation (transaction, card freeze, admin action), call `void writeAuditLog(...)`. For fraud detection that runs post-response, wrap the entire block in `void (async () => { try { ... } catch {} })()`.
