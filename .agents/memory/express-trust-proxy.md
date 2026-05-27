---
name: Express trust proxy + rate-limit on Replit
description: Replit routes all traffic through a reverse proxy that sets X-Forwarded-For. Without trust proxy, express-rate-limit throws a ValidationError on every request.
---

Add `app.set("trust proxy", 1)` immediately after creating the Express app, before any middleware, when using `express-rate-limit` in a Replit environment.

**Why:** The Replit shared proxy always sets `X-Forwarded-For`. `express-rate-limit` v7+ validates this header against Express's `trust proxy` setting and throws `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` if the setting is `false` (the default). The error is logged on every single request.

**How to apply:** Place `app.set("trust proxy", 1)` at the top of `artifacts/api-server/src/app.ts`, before `helmet`, `cors`, and `express-rate-limit` middleware.
