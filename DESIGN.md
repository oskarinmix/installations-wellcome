---
name: Wellcomm
description: Intranet de ventas, comisiones, caja y red de Wellcomm
colors:
  ground: "oklch(0 0 0)"
  ground-light: "oklch(0.992 0.001 286)"
  panel: "oklch(0.17 0 0)"
  panel-light: "oklch(1 0 0)"
  popover: "oklch(0.19 0 0)"
  sidebar: "oklch(0.13 0 0)"
  sidebar-light: "oklch(0.985 0.001 286)"
  ink: "oklch(0.97 0 0)"
  ink-light: "oklch(0.21 0.006 286)"
  ink-muted: "oklch(0.708 0 0)"
  ink-muted-light: "oklch(0.505 0.014 286)"
  hairline: "oklch(1 0 0 / 8%)"
  hairline-light: "oklch(0.92 0.004 286)"
  hairline-strong: "oklch(1 0 0 / 14%)"
  hairline-strong-light: "oklch(0.871 0.006 286)"
  control-border: "oklch(1 0 0 / 12%)"
  hover-wash: "oklch(1 0 0 / 6%)"
  signal-blue: "oklch(0.571 0.21 264)"
  signal-blue-light: "oklch(0.488 0.217 264)"
  on-signal: "oklch(1 0 0)"
  destructive: "oklch(0.637 0.208 25)"
  destructive-text: "oklch(0.704 0.191 22)"
  success: "oklch(0.696 0.17 162)"
  success-text: "oklch(0.765 0.177 163)"
  warning: "oklch(0.769 0.188 70)"
  warning-text: "oklch(0.828 0.189 84)"
  info-text: "oklch(0.707 0.165 255)"
  strand-1-azul: "oklch(0.64 0.19 262)"
  strand-2-naranja: "oklch(0.74 0.17 55)"
  strand-3-verde: "oklch(0.72 0.17 150)"
  strand-4-marron: "oklch(0.6 0.085 52)"
  strand-5-pizarra: "oklch(0.66 0.03 250)"
  strand-6-blanco: "oklch(0.94 0 0)"
  strand-7-rojo: "oklch(0.66 0.21 25)"
  strand-8-negro: "oklch(0.36 0 0)"
  strand-9-amarillo: "oklch(0.87 0.16 95)"
  strand-10-violeta: "oklch(0.64 0.2 302)"
  strand-11-rosa: "oklch(0.8 0.11 352)"
  strand-12-aqua: "oklch(0.82 0.12 197)"
  strand-cladding: "oklch(1 0 0 / 28%)"
typography:
  page-title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  figure:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "28px"
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\""
  dialog-title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  panel-title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: "20px"
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
    fontFeature: "\"cv11\", \"ss01\", \"tnum\""
  label:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
  micro:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: "16px"
  serial:
    fontFamily: "Geist Mono, ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
rounded:
  badge: "5px"
  control: "6px"
  panel: "8px"
  dialog: "10px"
  full: "9999px"
spacing:
  hairline-gap: "2px"
  tight: "8px"
  cell-y: "12px"
  panel: "16px"
  section: "16px"
  page-x: "28px"
  page-y: "24px"
  sidebar: "224px"
  content-max: "1480px"
components:
  button-primary:
    backgroundColor: "{colors.signal-blue}"
    textColor: "{colors.on-signal}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "32px"
  button-outline:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "32px"
  button-outline-hover:
    backgroundColor: "{colors.hover-wash}"
  button-ghost:
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "32px"
  button-ghost-hover:
    backgroundColor: "{colors.hover-wash}"
    textColor: "{colors.ink}"
  input:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "4px 10px"
    height: "32px"
  badge:
    typography: "{typography.micro}"
    rounded: "{rounded.badge}"
    padding: "1px 6px"
  panel:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel}"
  stat-cell:
    backgroundColor: "{colors.panel}"
    typography: "{typography.figure}"
    padding: "12px 16px"
  nav-item:
    textColor: "{colors.ink-muted}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 10px"
    height: "32px"
  nav-item-active:
    backgroundColor: "{colors.hover-wash}"
    textColor: "{colors.ink}"
  table-head:
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    padding: "0 12px"
    height: "32px"
  table-cell:
    typography: "{typography.body}"
    padding: "6px 12px"
    height: "36px"
---

# Design System: Wellcomm

## Overview

**Creative North Star: "The Splice Tray"**

Wellcomm's intranet is a back office that reads like a serious developer tool: a pure black ground, near-black panels, 8% white hairlines, compact Inter at 13px, one blue signal. Inside that restraint it owns the one thing no other intranet can, the fiber strand colour code. A fiber technician reads a splice tray by colour, blue, orange, green, brown and on through aqua, and the same twelve colours (TIA-598) are the product's only series palette. Every zone and every seller wears one strand, and wears the same strand on every screen: in filters, tables, charts, legends and stat labels. Same colour, same zone, everywhere.

Figures are the product. Totals sit in one hairline strip of shared-border cells rather than floating cards; bar length equals the exact value; numbers are tabular so columns never jitter. State restyles a row or a cell, never the grid. Dark is the default theme; light mode is a zinc-paper ground with white panels, built to the same rules rather than inverted.

Confirmed rejections: the shadcn-default card grid with emoji headings, gradient logos, gapped KPI cards, and decorative colour that does not encode a strand.

**Key Characteristics:**
- Black ground, near-black panels, white 8% hairlines; zinc paper and white panels in light.
- Dense 32px controls at 13px; 18px page titles; 20px tabular figures.
- Twelve TIA-598 strand colours as the sole categorical palette, each drawn as a ringed fiber core.
- Hairline shared-border stat strips; exact-length inline and split bars.
- Spanish copy, sentence case, no kickers or eyebrows.

## Colors

A neutral, almost achromatic shell where colour appears only as the blue signal, the four status tones, and the twelve strands.

### Primary
- **Signal Blue** (dark oklch(0.571 0.21 264), light oklch(0.488 0.217 264)): primary buttons, focus rings, caret, active nav icon, active stat underline, links, text selection at 35%. It sits in the strand-1 hue but deeper than the strand-1 token, so it clears AA as a button fill on both grounds.

### Status
- **Destructive** (oklch(0.637 0.208 25), text oklch(0.704 0.191 22)): delete actions and negative figures, always as a 12% wash with a 25% border, never a solid red fill.
- **Success** (oklch(0.696 0.17 162), text oklch(0.765 0.177 163)), **Warning** (oklch(0.769 0.188 70), text oklch(0.828 0.189 84)), **Info** text (oklch(0.707 0.165 255)): badge washes and positive figures. Each tone has a fill value and a separate legible text value per theme.

### Strands (the series palette)
Twelve tokens `--strand-1` to `--strand-12`, tuned separately for each ground (light values are darker and slightly more chromatic). Names follow the Spanish order in `lib/fiber.ts`: Azul, Naranja, Verde, Marrón, Pizarra, Blanco, Rojo, Negro, Amarillo, Violeta, Rosa, Aqua. `--strand-cladding` (white 28% dark, ink 22% light) is the ring around every core, which keeps Blanco and Negro visible on either ground. `--chart-1..5` alias strands 1, 2, 3, 10, 12.

Fixed semantic assignments:
- **Gratis** = strand 12 (Aqua). **Pagada** = strand 2 (Naranja).
- **USD** = strand 1 (Azul). **BCV** = strand 3 (Verde).
- **Zones and sellers** = position in the global sorted list (`strandFor(name, universe)` with `useStrandUniverse()`), Spanish collation, cycling through 24 fibers.
- **PON ports** = port number as fiber number (`ponStrand`).

### Neutral
- **Ground** (dark oklch(0 0 0), light oklch(0.992 0.001 286)): page background.
- **Panel** (dark oklch(0.17 0 0), light white): panels, stat cells, table surfaces, control fills (controls use white 2% in dark).
- **Sidebar** (dark oklch(0.13 0 0), light oklch(0.985 0.001 286)): the fixed left rail, one step between ground and panel.
- **Popover** (dark oklch(0.19 0 0)): menus, selects, tooltips, dialogs; the lightest dark surface.
- **Ink / Ink Muted**: primary text and the single secondary text tone for labels, descriptions, axis ticks and column heads.
- **Hairline / Hairline Strong** (white 8% / 14% dark; zinc 0.92 / 0.871 light): every divider and panel border; the strong step for control hover, badges, popovers and dialogs.

### Named Rules
**The Same Strand Rule.** A zone, seller, currency or installation type wears one strand colour, and it is the same strand on every screen and in both themes. Colour any categorical series through `strandFor` with the global universe or through a fixed assignment above; never with a chart library default or a local index.

**The Fiber Cable Rule.** Fibers 13 to 24 repeat the twelve colours with a tracer stripe (black tracer; yellow on the black fiber), painted by `strandPaint`: a diagonal band on dots, a 6px/3px hatch on bars. Two categories never share a plain colour while fewer than 25 exist.

**The One Signal Rule.** Signal Blue is for action and focus only. It never encodes a category; categories are strands.

## Typography

**UI Font:** Inter (via `next/font`, fallback -apple-system, Segoe UI, system-ui), with `cv11` and `ss01` on and antialiased rendering. A neutral, compact face that lets figures lead.
**Mono Font:** Geist Mono, used only for serial numbers, MAC addresses, OLT hosts and registration references, never for figures or labels.

### Hierarchy
- **Page title** (600, 18px, 1.25, -0.015em): one per screen in the page header, balanced wrapping.
- **Figure** (600, 20px, 28px, -0.02em, tabular): stat cell values.
- **Dialog title** (600, 15px, -0.01em).
- **Panel title** (600, 13px): panel header rows; card titles step to 14px.
- **Body** (400, 13px): tables, controls, buttons, nav, lists. Root text is 14px; working UI runs at 13px.
- **Label** (500, 12px, ink muted): field labels, column heads, stat labels, descriptions.
- **Micro** (500, 11px, `text-2xs`): badges, sidebar group labels, user role. A 10px `text-3xs` step exists for the densest annotations.

### Named Rules
**The Tabular Rule.** Every table and every `.tabular` element sets tabular figures; amounts use `en-US` grouping with two decimals (`1,234.50`) and the currency as a small muted suffix (`25.00 BCV`), never a bare number.

**The Sentence Case Rule.** Labels, column heads and group labels are Spanish sentence case at normal tracking. No uppercase tracked kickers or eyebrows.

## Layout

A fixed 224px sidebar on the left from `md` (768px) up; below it a 48px top bar with a slide-in 224px drawer. Content is centred in a 1480px max column with 16px gutters on mobile and 28px from `md`, 20px / 24px vertical padding.

Each screen stacks: page header (title, one-line description, actions right, aligned to the bottom edge), a filter toolbar panel, a stat strip, then panels in `lg` 2- or 3-column grids with 16px gaps. Panels pad 16px; panel header rows are at least 44px with 16px horizontal padding. Stat strips are 2 columns, 4 from `md`, up to 5 from `lg`.

### Named Rules
**The Hairline Strip Rule.** Figures that belong together share borders inside one rounded panel (`StatGrid`: cells overlap by 1px with right and bottom hairlines). Never lay KPIs out as separately gapped cards.

**The Exact Length Rule.** A bar's length is its exact share: `SplitBar` segments are the exact share of the total, `InlineBar` width is the exact share of the row maximum (2% floor so a non-zero value stays visible).

## Elevation & Depth

Flat by default: the ground, sidebar, panel and popover surfaces separate by tone and hairline, not shadow. Shadows appear only on things that float above the page.

**Shadow Vocabulary**
- **Float** (`0 12px 32px -8px rgb(0 0 0 / 0.45)`): popovers, selects, dropdown menus, chart tooltips.
- **Modal** (`0 24px 64px -12px rgb(0 0 0 / 0.6)`): dialogs, over a black 60% overlay with a 2px blur.
- **Standalone card** (`0 24px 64px -24px rgb(0 0 0 / 0.5)`): the single centred card on login, signup and consulta.
- **Signal highlight** (`inset 0 1px 0 rgb(255 255 255 / 0.14)`): the top edge of primary buttons.

### Named Rules
**The Tone Not Shadow Rule.** In-page panels, stat strips and tables never take a drop shadow; if it does not float, it separates by hairline.

## Shapes

One base radius (0.5rem) derives the scale: 5px for badges and extra-small buttons, 6px for controls and nav items, 8px for panels, stat strips and tooltips, 10px for dialogs. Fully round is reserved for strand dots, bars and avatars. Borders are always 1px hairlines; active and focus states use 2px rings or a 2px bottom bar, never thicker borders.

The strand dot is the recurring form: a 10px round core with a 1px cladding ring offset 1px, the cross-section of a fiber.

## Components

### Buttons
Quiet, compact and exact. 32px tall, 12px horizontal padding (10px with an icon), 6px radius, 13px medium, 16px icons with 6px gap. Sizes: xs 24px, sm 28px, lg 36px, square icon sizes 24/28/32/36.
- **Primary:** Signal Blue fill with the inset highlight; hover at 88% opacity.
- **Outline:** panel fill (white 2% in dark), control border; hover adds the wash and the strong hairline.
- **Ghost:** muted ink, wash and full ink on hover.
- **Destructive:** 12% destructive wash, 25% destructive border, destructive text; never solid.
- **States:** focus is a 2px ring at 60% Signal Blue with 1px offset; active presses down 1px; disabled is 45% opacity. Transitions run 150ms on colour, border and shadow.

### Inputs and selects
32px, 6px radius, 10px horizontal padding, 13px, panel fill (white 2% in dark), control border. Hover steps to the strong hairline; focus sets a Signal Blue border with a 2px ring at 25%; invalid sets a destructive border; disabled 45%. `NativeSelect` matches with a 16px chevron at 70% muted. `Field` stacks a 12px medium muted label 6px above its control.

### Badges
11px medium, 5px radius, 1px by 6px padding, a tinted wash with a matching 20-30% border per tone (primary, success, warning, destructive), or secondary (muted fill, hairline) and outline (strong hairline).

### Panels and cards
`Panel` is the work surface: 8px radius, hairline border, panel fill, optional 44px header row with a hairline under it, 13px semibold title, 12px muted description, actions right, 16px body. `Card` is the same material with 16px vertical rhythm.

### Stat strip (signature)
`StatGrid` and `Stat`: label (12px muted, optionally led by a strand dot), figure (20px tabular), optional 12px muted sub-line, 12px by 16px padding. Interactive cells are buttons: hover wash, `aria-pressed`, active state is a 7% Signal Blue tint plus a 2px Signal Blue bar at the bottom edge. Tones: negative uses destructive text, positive uses success text.

### Strand marks (signature)
- **StrandDot:** 10px ringed core, painted by strand number or by name with a universe.
- **StrandLabel:** dot plus truncating name, 8px gap; the way every zone and seller name appears in tables, filters and legends.
- **FiberMark:** the Wellcomm wordmark glyph, a 20px tile holding a 4 by 3 ribbon of all twelve strands, 5px radius, strong hairline ring.
- **SplitBar / InlineBar:** 10px and 6px rounded tracks on the muted fill, strand-painted segments separated by 2px gaps, with a legend of dots, value and percentage.

### Tables
13px tabular body; 32px header row of 12px medium muted heads; 36px rows with 12px horizontal padding; hairline row dividers; hover at 60% wash. `SortableHead` adds a 12px arrow at 35% opacity, full and in ink when active, and sets `aria-sort`.

### Charts
Recharts reads tokens through `chart-theme`: no axis lines or tick lines, 11px muted ticks, horizontal-only hairline grid, accent cursor, a popover-styled tooltip with strand dots and tabular values. Bars use 4px end radius and an 18px max thickness; every series fill comes from a strand.

### Navigation
224px sidebar on the sidebar tone with a hairline right edge. 52px brand row (FiberMark plus "Wellcomm" at 14px semibold). Groups (Ventas, Operaciones, Red, Sistema) labelled at 11px medium muted, items 32px with 16px icons and 10px gaps, 1px between items, 16px between groups. Active item: wash fill, full ink, medium weight, an inset 1px hairline and a Signal Blue icon. Footer: initial avatar, email and role, theme toggle and sign-out as 28px ghost icon buttons. Items are filtered by role.

### Empty and loading
`EmptyState` centres a 36px bordered icon tile, a 13px medium title, a 12px muted line saying what to do next, and an optional action. `Skeleton` blocks pulse at foreground 6% with 6px radius.

## Do's and Don'ts

### Do:
- **Do** colour every zone and seller with `strandFor(name, universe)` against `useStrandUniverse()`, so the same name is the same strand on every screen.
- **Do** use the fixed assignments: Gratis strand 12, Pagada strand 2, USD strand 1, BCV strand 3.
- **Do** draw every strand as a ringed core (`StrandDot`, `--strand-cladding`) so Blanco and Negro read on both grounds.
- **Do** group related figures in one `StatGrid` with shared hairlines.
- **Do** keep controls at 32px and working text at 13px; labels at 12px muted.
- **Do** set tabular figures on every amount and suffix the currency (USD or BCV) in muted small text.
- **Do** reserve Geist Mono for serials, MACs, hosts and references.
- **Do** build each screen header with `PageHeader`: 18px title, one-line description, actions right.

### Don't:
- **Don't** use Signal Blue, status tones or Tailwind palette colours (`blue-500`, `emerald-600`) to encode a category; categories are strands.
- **Don't** lay out KPIs as separate gapped cards or add drop shadows to in-page panels.
- **Don't** colour a series with a local index or a chart library default; that breaks the Same Strand Rule.
- **Don't** fill destructive actions with solid red; use the 12% wash and 25% border.
- **Don't** add uppercase tracked kickers, eyebrows, emoji headings or gradient logos.
- **Don't** let a bar's length round, pad or exaggerate its value beyond the 2% visibility floor.
