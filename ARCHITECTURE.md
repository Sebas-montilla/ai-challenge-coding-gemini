# PulseLedger — Screaming Architecture Reference

PulseLedger is a multi-tenant subscription billing and usage metering Next.js (App Router) application organized strictly around business domains rather than technical layers.

## Architectural Layers

- `src/app/` — **Thin Next.js App Router entry points only.** Route files and Route Handlers contain zero business logic or direct database queries; they delegate exclusively to domain barrels (`@/modules/billing`, `@/modules/usage-metering`, `@/modules/tenants`).
- `src/modules/` — **Self-contained business domains:**
  - `billing/` — Subscription plans, invoice generation, payment status state machine, and mid-cycle proration math.
  - `usage-metering/` — Idempotent high-frequency API event ingestion, quota tracking, and overage threshold alerts.
  - `tenants/` — Organization profiles, RBAC member roles (`OWNER`, `ADMIN`, `VIEWER`), and API key management.
- `src/common/` — **Shared cross-cutting layer:** Global config, DB client singleton, shared primitive types, centralized `QUERY_KEYS`, Zustand session store, TanStack Query provider, and shared UI components. Never imports from `src/modules/` or `src/app/`.

## Domain Boundary Enforcement

1. **Module Public Barrels (`src/modules/<domain>/index.ts`):** Every domain exposes only its public screens, public API facades, schemas, and DTO types. Repository implementations, internal utilities, and sub-components remain encapsulated.
2. **ESLint `no-restricted-imports` (`eslint.config.mjs`):**
   - Each module is forbidden from importing internal files or relative paths belonging to any other module, or from `@/app`.
   - `src/app/` is forbidden from importing deep paths inside `src/modules/*/*`.
   - `src/common/` is forbidden from importing from `src/modules/` or `src/app/`.
3. **Automated Structure & Boundary Verifier (`scripts/verify-boundaries.mjs`):**
   - Verifies import graphs across all `src/**/*.{ts,tsx}` files.
   - Enforces `lib/` subfolder rules (no flat files directly inside `lib/`), typed file suffixes (`.hook.ts`, `.util.ts`, `.service.ts`, `.action.ts`, `.schema.ts`, `.types.ts`, `.constants.ts`, `.store.ts`, `.provider.tsx`), `kebab-case` folders, and component folder root-matching rules.

## Verification Commands

```bash
npm run typecheck
npm run lint
npm run check:boundaries
npm test
npm run build
```
