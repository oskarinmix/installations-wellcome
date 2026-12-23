---
version: 1
slug: "app-app-layout-tsx"
primary_target: "app/(app)/layout.tsx"
related_targets: ["app/globals.css"]
---

# Surface brief: Wellcomm intranet (all authenticated app screens + auth)

Mode: Operate. Scope: design system (tokens, type, shell, ui primitives) and every page in app/(app) and app/(auth).
Audience: Wellcomm admin at a desktop PC (primary); agents and cashiers (secondary, role-filtered).
Job: read sales/commission totals fast, filter by week/seller/zone/currency/type, run caja, manage OLTs/ONUs.
Constraints: Spanish copy unchanged in meaning; behavior, routes, actions untouched; dark default + light mode.
Pinned: owner's binding reference is the T3 Code app look (pure black ground, neutral-950 panels, 8% white hairlines, compact system/Inter type, blue primary, 0.5rem control radius).

## Direction contract

THESIS: A Wellcomm back office that reads like a serious developer tool (T3 Code's black, hairline, dense language) and owns one thing no other intranet can: the fiber strand colour code. Refuses the shadcn-default card grid with emoji headings and gradient logo.

OWN-WORLD: Ground #000 dark / zinc-25 light; panels neutral-950 mix; borders white 8%. Text neutral-100 / 400. Primary = strand 1 blue oklch(0.571 0.21 264). Series palette = the TIA-598 twelve strands (blue, orange, green, brown, slate, white, red, black, yellow, violet, rose, aqua) tuned for both grounds; black strand drawn as a ringed core. Inter UI face, tabular figures, mono only for serials/references.

STORY: The admin opens Panel, sees totals in one hairline strip, sees each zone and seller wearing its strand colour everywhere (filters, chips, charts, tables), narrows by week, exports. Same colour = same zone on every screen.

FIRST VIEWPORT: Left sidebar 224px (wordmark with strand-bundle mark, grouped nav, user + theme footer). Content: compact page header (title 18px, one-line description, actions right), filter toolbar row, a shared-hairline stat strip (no separate cards), then charts with strand-coloured series and legends as strand chips.

FORM: Pinned world (T3 Code) + IMPECCABLE'S PICK signature move, fiber strand colour code. seed:62fefdd2fe21a8e1. Raises kept from declined challengers: fixed-column tabular figures where state restyles the row, never the grid (split-flap concourse); hairline shared-border module grid instead of gapped cards (Japanese high-density web); inline bar length equals exact value (labanotation).

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
