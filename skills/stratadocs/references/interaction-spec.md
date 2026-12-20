# Strata Docs interaction and visual spec

This is the spec that `assets/strata-template.html` implements. Use it to check the engine after changes, or to rebuild a Strata Doc in another stack, such as React, a docs site plugin or a design tool. A doc meets the spec only if everything marked **must** works.

## Layout of the page

```
┌──────────────────────────────────────────────────────────────────────┐
│ TITLE (uppercase, wide tracking)   ← Back  Context › System › App   [Search] [◐] │
├────────────┬──────────────────────────────────────────┬──────────────┤
│ LEVEL card │                                          │ Detail       │
│ FLOWS list │          canvas (dot grid)               │ drawer       │
│ OVERLAYS   │                                          │ (on select)  │
│ LEGEND     │            ┌ flow bar ┐          [+][−][▣] │              │
└────────────┴──────────────────────────────────────────┴──────────────┘
```

- Top bar: the doc title and subtitle, the **breadcrumb** of the current diagram with a **Back** button, **search**, and a **theme toggle**.
- Left rail: the **Level card** (C4 level number, name and a one-line explanation), the **Flows** list, the **Overlays** (tag chips grouped by tag group, plus Status), the **Legend** and a short keyboard hint.
- Canvas: an infinite dot-grid stage with pan (drag) and zoom (wheel or pinch, plus the +, − and fit buttons).
- The right drawer opens when an object is selected.
- The flow bar is pinned to the bottom center while a flow is active.

## Diagrams and levels

- **Must:** each object with children has its own diagram. The top-level diagram is *Context*.
- **Must:** a zoomed diagram shows the object's children inside a dashed **boundary** labeled `Name [Type]`, plus **outside cards** for anything outside that connects in. These are dashed, shown in the external gray, and labeled "External …".
- **Must:** connections are lifted to the visible ancestors (see the model schema), and duplicates are merged with a `+N` count.
- Level names: Context is "Level 1 · System context". Inside a system is "Level 2 · Apps and stores". Inside an app or store is "Level 3 · Components".

## Interactions

| Trigger | Result |
|---|---|
| Hover or keyboard focus on a card | **Must:** the card lifts (translateY −3px, scale 1.03, drop shadow) and its border turns accent blue. Its edges become *hot*. Its neighbors stay at full opacity. Everything else fades to **25% opacity**. |
| Hover an edge | **Must:** the edge becomes hot and its two cards stay lit. Everything else fades. A tooltip shows `From → To` and lists each underlying connection with its label, technology, `via`, status and its original endpoints if it was lifted. |
| Hot edge | **Must:** the stroke turns accent blue and thickens to 3px for a write (2.6px dots for a read), with **animated dashes flowing in the direction of travel** (long dashes 11/6 for a write, round dots for a read), and the arrowheads turn accent blue. |
| Reads and writes | **Must:** the arrowhead points at the object being called. A connection with `data: pull` (a read) has an **open** arrowhead, and every other connection has a solid one. When an edge is hot, the dashes flow the way the data travels: toward the target for a push, back toward the caller for a pull, and pulsing both ways when the edge carries both. A merged edge has a solid head if any of its connections sends data to that end. The legend shows both arrowheads and says that motion follows the data. |
| Click a card | **Must:** select it, with an accent ring. Open the drawer and keep the focus highlight while it's open. Clicking it again, or the background, closes the drawer. |
| Double-click a card, press **Z** or Shift+Enter, the magnifier badge, or "Zoom into" in the drawer | **Must:** zoom into its diagram. The current view scales up toward the card and fades out (about 240ms), then the new diagram scales from 0.82 to 1 and fades in. The URL hash becomes `#/<id>`. |
| **Esc** or **Backspace**, the Back button, or a breadcrumb | **Must:** zoom out, with the reverse animation. Esc first closes an open flow, then an open drawer. |
| Browser back and forward | Moves between visited diagrams (hash routing). |
| **/** or Ctrl/Cmd+K | Focuses search. Typing matches name, technology, description and tags. Each result shows the type and its path. Enter or a click navigates to the object's home diagram, centers on it, pulses its ring and opens its drawer. |
| Tag chip | Toggles an overlay. While any chip is on, cards with a matching tag (or status) stay lit and the rest fade to 25%. Chips combine with OR. |
| Flow in the left rail | **Must:** navigate to the flow's scope and open the flow bar at step 1. |
| Flow bar | Shows the flow name, Prev, Play/Pause, Next, Close, a caption (`n. step text`) and numbered step buttons. Play advances every 2.6s and stops at the end. The left and right arrow keys step, and Space plays or pauses. |
| Active step | **Must:** the step's two cards are lit and raised, and everything else fades. The matching edge is hot, and a glowing **dot travels along it** from source to target, looping. On a `pull` connection the dot starts at the store and ends at the reader, unless the step sets `reverse`. On a `pull` connection the dot is a **ring** (open circle), matching the open arrowhead. A numbered badge sits near the start of the edge. If no edge exists, a temporary dashed accent edge is drawn. |
| Touch | A tap selects and opens the drawer, which keeps the focus. A tap on an edge shows its tooltip. Drag pans. Double-tap zooms in. |

## Drawer contents

The drawer shows, in order: a type icon tile, the type (and "external"), the name and a status pill; **About** (description and detail, where blank lines make paragraphs and backticks make code); **Details** (Technology, Owner, Part of as a link, and Tags as chips); **Contains N** (the children as links, plus a primary "Zoom into …" button); **Outgoing** and **Incoming** connections (links to the other end, with label, technology and via); **Links** (opened in a new tab with `rel="noopener noreferrer"`); and **Appears in flows** (each one starts that flow).

## Card anatomy (210 × 118)

- A 4px colored stripe on the left, in the type color.
- A 26px icon tile in the type color at 18% opacity, with an outline icon.
- A kind line: uppercase, 10px, letter spacing .12em, muted. For example `APP · DEPRECATED` or `EXTERNAL SYSTEM`.
- The name: 14.5px, weight 500, on one line.
- The description: `[technology]` first, then the description, in up to three lines of 11.5px text, cut with an ellipsis.
- Up to five tag dots at the top right.
- A zoom badge at the bottom right (magnifier and child count) when the object has children.
- Status styling: future has a dashed blue border, deprecated is desaturated, and removed is at 50% opacity.

## Edge anatomy

- A cubic Bézier from the midpoint of the facing side of each card. The control points extend along each side's normal by max(40px, distance/2.6).
- Arrowheads on the target end, on both ends for bidirectional, and none for `none`.
- The label sits on a pill matching the background at the curve's midpoint, drawn above the cards. It reads `label +N`, with `[technology]` underneath in smaller muted text.
- Future connections use a dashed stroke.

## Visual language (dark-first)

| Token | Dark | Light |
|---|---|---|
| Background | `#07080a` with a 22px dot grid | `#f5f6f8` |
| Surface (cards, panels) | `#0f1114` / `#15181c` / `#1c2025` | `#ffffff` / `#f2f4f7` / `#e8ebf0` |
| Lines | `#2a2e34` / `#3a3f47` | `#dde1e7` / `#c4cad3` |
| Text | `#eef1f4` / `#b7bdc6` / muted `#7d848e` | `#11151a` / `#3d4652` / `#6a7380` |
| Accent (focus, hot edges, links) | `#4a9ad8`, strong `#6fb4ea` | `#1f6fb5` |
| Person / System / App / Store / Component | `#5fb0ec` / `#4a8fd4` / `#2fb5a8` / `#9a7be0` / `#e0a447` | darker versions of the same |
| External | `#6e7681` | `#7a838f` |
| Status: live / future / deprecated / removed | `#49c98a` / `#7fb7ff` / `#e6a23c` / `#f06a6a` | same |

Typography: Roboto, then Helvetica Neue and Arial. Titles are weight 300, uppercase, with letter spacing .08em. Section labels are 11px uppercase with letter spacing .14–.16em.

Motion: 200–300ms ease-out for state changes. Under `prefers-reduced-motion: reduce`, there are no transforms, no dash animation, no travelling dot (it sits still at 65% along the edge) and no zoom animation. Only color and opacity change.

## Accessibility and robustness

- **Must:** cards are focusable (`tabindex=0`, `role=button`), with an `aria-label` made of the name, type and description. Focus gives the same effect as hover. Enter selects, and Shift+Enter or Z zooms.
- **Must:** the caption of the flow bar is in an `aria-live` region.
- **Must:** all model text is inserted with `textContent`, never as HTML. Links are limited to http, https and mailto.
- Body text meets WCAG AA contrast against its surface.
- On screens 900px wide or less, the rail becomes a slide-over opened by a ☰ button, and the drawer becomes a bottom sheet.
- When printed, the rail, tools and drawer are hidden, leaving the diagram.
- The file is a single HTML file with no network requests. The model sits in `<script id="strata-model" type="application/json">`, and `window.strata` exposes `navigate(id)`, `startFlow(id)`, `select(id)`, `model` and `problems` for testing.
