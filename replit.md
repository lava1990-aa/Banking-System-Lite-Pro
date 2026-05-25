# Nova Safety

A production-ready full-stack digital banking web application with a premium fintech identity — built for the financially ambitious.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/nova-safety run dev` — run the frontend (port 20611)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (auto-provisioned)
- Required env: `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` — Clerk auth (auto-provisioned)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS v4 + shadcn/ui + wouter + recharts
- Auth: Clerk (Replit-managed, email/password + Google OAuth)
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/` — Drizzle DB schema (users, accounts, transactions, cards, beneficiaries, savings, loans, notifications, support)
- `lib/api-client-react/src/generated/` — Generated React Query hooks
- `lib/api-zod/src/generated/` — Generated Zod schemas (server-side validation)
- `artifacts/api-server/src/routes/` — Express route handlers per domain
- `artifacts/api-server/src/middlewares/` — requireAuth + Clerk proxy middleware
- `artifacts/nova-safety/src/` — React frontend

## Architecture decisions

- Contract-first API design: OpenAPI spec → codegen → typed hooks + Zod schemas
- Clerk auth with JIT user provisioning in DB on first authenticated request
- Cookie-based auth transport for web (no Bearer tokens in browser code)
- All financial amounts stored as `numeric` in Postgres, cast to `Number` in API responses
- Admin role enforced server-side via DB user.role check on `/admin/*` routes

## Product

Nova Safety is a digital banking platform with:
- Landing page with premium fintech branding
- Clerk-powered authentication (email/password + Google OAuth)
- Dashboard with balance summaries, spending analytics charts, recent activity
- Full transaction history with filters
- Virtual card management (freeze/unfreeze, spending limits, CVV reveal)
- Money transfers with beneficiary management
- Savings goals tracker with progress visualization
- Loan application and management
- Notification center
- Support ticket system
- Admin panel (user management, KYC verification, platform stats)

## User preferences

- Dark mode as default
- Deep navy + electric blue palette
- No emojis in UI
- Premium fintech aesthetic inspired by Revolut/Monzo

## Gotchas

- After OpenAPI spec changes, always run codegen before editing routes or frontend
- Zod schema names from codegen: `CreateXBody`, `ListXResponse`, `GetXParams`, etc.
- Admin routes check `user.role === "admin"` from DB — set this manually in DB for admin accounts
- Clerk dev keys are used in development — expect "development keys" console warning (normal)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See `.local/skills/clerk-auth/references/setup-and-customization.md` for Clerk customization
