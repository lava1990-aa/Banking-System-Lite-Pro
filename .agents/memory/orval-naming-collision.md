---
name: Orval codegen naming collision
description: Orval auto-generates response type names from operationId — manually defined schema names that match the pattern will clash in the barrel export.
---

Orval derives TypeScript type names from operationId using the pattern `<OperationId>Response` (e.g. operationId `listAuditLogs` → `ListAuditLogsResponse`). If the OpenAPI `components/schemas` section also defines a schema named `ListAuditLogsResponse`, both get exported from the barrel (`export * from "./generated/api"; export * from "./generated/types"`) and TypeScript throws `Module has already exported a member named 'X'`.

**Why:** Orval generates both Zod schemas (`api.ts`) and TS types (`types/` directory) from the same spec. The types barrel re-exports everything, so name conflicts are fatal.

**How to apply:** When adding a new schema for a list endpoint response, name it something that doesn't follow the `List<Resource>Response` pattern — e.g. use `AuditLogList` instead of `ListAuditLogsResponse`. Check after codegen runs (`tsc --build`) before proceeding.
