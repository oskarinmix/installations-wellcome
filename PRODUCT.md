# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** Wellcomm admin at a desktop PC. Reviews the sales/commission dashboard, weekly reports, seller performance, cash ledger, OLT/ONU network state, and system configuration.
- **Secondary:** agents (register and review installations) and cashiers (operate Caja). Same app, role-filtered navigation.

## Product Purpose

Internal intranet for Wellcomm, a fiber internet provider in Venezuela. It turns monthly/weekly sales spreadsheets into seller and installer commission reports, tracks installations, runs a dual-currency (USD / BCV) cash ledger, looks up customers (Mikrowisp), and manages VSOL OLTs and ONUs over SSH. Success: the admin gets correct numbers fast and trusts them.

## Operating Context

Daily back-office work on a desktop. Excel uploads, PDF report exports, weekly date ranges, filtering by seller, zone, currency and installation type. Network ops (authorize ONU, reboot, read logs) happen in the same tool.

## Capabilities and Constraints

- Stack: Next.js App Router, TypeScript, Tailwind v4, shadcn/ui (radix), Recharts, Prisma/PostgreSQL, better-auth.
- Roles: admin, agent, cashier. Navigation and routes filtered by role.
- Currencies USD and BCV are shown side by side; amounts must be legible and comparable.
- UI copy is Spanish.
- Commission rules come from configuration, not hardcoded.
- Public routes: login, signup, consulta (customer lookup).

## Brand Commitments

- Name: Wellcomm. No logo or official color; accent is open.
- Binding visual reference from the owner: the T3 Code app look (solid, dark, neutral, dense developer-tool UI). Dark by default with a well-made light mode.

## Evidence on Hand

Real data lives in the database (sales, sellers, plans, caja operations, OLTs). No marketing content needed.

## Product Principles

1. Numbers first: figures are the product; every screen makes the key totals readable at a glance.
2. Dense but calm: desktop admin work favors information density over decoration.
3. One tool, many jobs: sales, cash, and network ops share one consistent language.
4. Trust through precision: aligned figures, explicit currencies, clear states.

## Accessibility & Inclusion

No specific requirements stated; meet WCAG AA contrast in both themes.
