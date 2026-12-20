---
name: stratadocs
description: Create a Strata Doc, a single-file interactive HTML architecture document built on the C4 model, with zoomable levels, hover focus, animated flows and tag overlays. Use when someone asks for a strata doc, /stratadocs, an interactive architecture diagram or doc, a C4 diagram, or a living map of how a system fits together.
---

# Strata Docs

A **Strata Doc** is one self-contained HTML file that documents a software system as layers, or strata, that the reader zooms through:

1. **Context.** People and software systems.
2. **Apps and stores.** The deployable apps and data stores inside one system.
3. **Components.** The main building blocks inside one app.
4. **Code.** Links from components to source, docs and dashboards.

The reader hovers to focus, clicks to inspect, zooms into any object that has children, plays step-by-step flows, and switches on tag overlays. Everything comes from one JSON **model** that you write. A tested engine in `assets/strata-template.html` handles the rendering and interaction.

The model is built on the C4 model by Simon Brown (c4model.com). If C4 is new to you, read `references/c4-primer.md` before modeling.

## What you produce

- `<name>.strata.html` is the Strata Doc. It is one file with no dependencies and works offline. Open it by double-clicking.
- `<name>.strata.json` is the model. Keep it next to the doc so the doc can be rebuilt and diffed.

Default to putting both in a `docs/architecture/` folder of the user's repository, or wherever they ask.

## Workflow

### 1. Scope the doc

Find out, or infer and state:
- Which system is being documented, and for whom (new engineers, reviewers, executives).
- Which 2 to 4 flows matter most, such as sign-up, checkout, a nightly batch or an incident path.
- Which tag dimensions help readers, such as team, exposure (public or internal), data sensitivity, or cloud.

When a codebase is available, discover the model before asking questions: read READMEs, infrastructure-as-code (Terraform, Bicep, CloudFormation, Helm, docker-compose), deployment manifests, API routes, queue and topic names, connection strings in sample config files, and package manifests. Ask the user only about what the code can't tell you, such as owners, intent, status and which flows matter. When there is no codebase, interview the user with the checklist in `references/discovery.md`.

### 2. Model it in C4

Write the model as JSON that follows `references/model-schema.md`. The essentials:

```json
{
  "meta": { "title": "Acme Payments", "subtitle": "Strata Doc", "version": "1.0", "updated": "2026-01-31" },
  "tags": [ { "id": "team-core", "label": "Core team", "group": "Team", "color": "#4a9ad8" } ],
  "objects": [
    { "id": "shopper", "name": "Shopper", "type": "person", "description": "Buys things." },
    { "id": "payments", "name": "Payments", "type": "system", "description": "Takes card payments." },
    { "id": "api", "name": "Payments API", "type": "app", "parent": "payments", "technology": "Go" },
    { "id": "ledger", "name": "Ledger DB", "type": "store", "parent": "payments", "technology": "PostgreSQL" },
    { "id": "processor", "name": "Card Processor", "type": "system", "external": true }
  ],
  "connections": [
    { "id": "c1", "from": "shopper", "to": "api", "label": "Pays for order", "technology": "HTTPS" },
    { "id": "c2", "from": "api", "to": "ledger", "label": "Writes entries", "technology": "SQL" },
    { "id": "c3", "from": "api", "to": "processor", "label": "Charges card", "technology": "REST" }
  ],
  "flows": [ { "id": "pay", "name": "Pay for an order", "scope": "payments", "steps": [
    { "connection": "c1", "text": "The shopper submits payment." },
    { "connection": "c3", "text": "The API charges the card." },
    { "connection": "c2", "text": "The result is written to the ledger." } ] } ],
  "layout": { "root": { "shopper": [0, 0], "payments": [0, 1.3], "processor": [1.4, 1.3] } }
}
```

Modeling rules:
- **Types.** Use `person`, `system`, `app` (any separately deployable or runnable unit, such as a web app, API, function, worker or mobile app), `store` (database, bucket, queue, cache, topic) and `component` (a module inside an app). These are the C4 abstractions: an app or a store is what C4 calls a container.
- **Nesting** is set by `parent`. A system holds apps and stores, and an app holds components. People and external systems sit at the top level. Every object that has children gets its own zoomable diagram automatically.
- **Connect at the lowest level you know.** Draw a connection between the actual app or component that makes the call, such as `api → ledger`. The engine lifts it to every higher level on its own: at Context it appears as `Shopper → Payments`. Don't add duplicate system-level connections.
- **Label every connection with a verb phrase** that starts with what the caller does, such as "Reads orders" or "Publishes OrderPlaced". Put the protocol or technology in `technology`.
- **Say which way the data moves.** The arrow points at the thing being called. Set `"data": "pull"` on every connection where the caller reads, such as an API reading a database or a worker consuming a queue, `"data": "both"` where one connection reads and writes, and leave writes and sends as the default `push`. A read is drawn with an open arrowhead and its animation runs from the store back to the reader, so a read never looks like a write. Always set it for connections to stores, queues and outside systems.
- **One responsibility per description.** Keep each description to one or two sentences. Card text truncates after about 90 characters. Longer prose goes in `detail`, which shows only in the side drawer.
- **Status** is `live`, `future`, `deprecated` or `removed`. Use it to show migrations: the old thing is deprecated and the new thing is future.
- **External** systems (`"external": true`) are ones the team doesn't own. They render in gray with a dashed border.
- **Flows** are ordered steps. Each step names a `connection` (a step on a `pull` connection already travels back to the reader; add `"reverse": true` only for a response travelling back on any other connection), or names `from` and `to` objects directly. Set `scope` to the diagram the flow plays in: `null` for Context, or a system or app id. Write each step's `text` as one plain sentence about what happens.
- **Links** on components are the code level (C4 level 4). Link to source folders, runbooks, dashboards and ADRs.
- Keep each diagram readable. Aim for 3 to 9 objects at Context and up to about 12 inside any one system or app. If a system has more, group apps into sub-systems, or split the doc.

### 3. Lay it out

Positions are set per diagram in `layout`, keyed by `"root"` for Context or by the id of the object being zoomed into. Each value is `[column, row]` on a grid (one column is 270px wide and one row 185px tall). Fractions are fine. Anything you leave out is auto-placed: people on top, apps in the middle, stores at the bottom, and outside objects around the edge. Auto-layout is fine for a first draft. Always set layout for the final doc.

Layout guidance:
- Put callers above the things they call, so most arrows point down or right.
- Place outside objects, which the engine shows in a diagram when they connect into it, around the edge: people above, and other systems to the side or below. They need positions in every diagram where they appear.
- Leave at least 1.3 columns between cards that are connected side by side, so labels have room.
- Avoid edges crossing cards. If they do, move the card, not the edge.

### 4. Build

If Node.js is available:

```bash
node <skill-dir>/scripts/build.mjs model.strata.json out.strata.html   # validates, then builds
node <skill-dir>/scripts/build.mjs --check model.strata.json           # validates only
```

Without Node, copy `assets/strata-template.html` and replace the contents of the `<script id="strata-model" type="application/json">` block with the model. Escape any `</` inside strings as `<\/`. The engine validates the model at load and lists any problems in a red banner at the top of the page.

Never edit the engine code to author a doc. If the engine lacks something the user needs, say so, and change the template in the skill so that every future doc benefits.

### 5. Verify

If a browser is available (Playwright, a headless Chromium or a browser tool), open the file and check:
- No red problems banner and no console errors.
- Each diagram, meaning Context plus each zoomable object, has no overlapping cards and no labels hidden behind cards. Use `window.strata.navigate('<id>')` to jump between diagrams.
- Each flow plays from start to end: `window.strata.startFlow('<flow-id>')`.

Take a screenshot of the Context view and at least one zoomed view, and look at them before you deliver. If no browser is available, run the `--check` build and say that you didn't verify visually.

### 6. Deliver

Give the user the `.strata.html` file, the `.strata.json` model, and one or two sentences on how to use it: "Hover to focus, click for details, double-click or Z to zoom in, Esc to zoom out, and pick a flow on the left to play it." Mention any assumptions you made about owners, status or flows, so they can correct them.

## Updating an existing Strata Doc

Read the `.strata.json` next to the doc. If it's missing, extract the JSON from the doc's `strata-model` script block. Edit the model, rebuild it with the current template so the doc picks up engine improvements, and keep the ids stable so links like `doc.html#/payments` keep working.

## Reference files

- `references/c4-primer.md` covers what C4 is, its abstractions and levels, and how Strata maps to it.
- `references/model-schema.md` is the full model schema, with every field, defaults and validation rules.
- `references/interaction-spec.md` is the exact behavior and visual spec of the engine. Use it to rebuild the engine in another stack, or to check that the template still behaves correctly after changes.
- `references/discovery.md` has the interview checklist and codebase discovery hints.
- `assets/strata-template.html` is the engine. Copy it, never hand-write one.
- `examples/cloud-city-hotel.model.json` and `examples/cloud-city-hotel.html` are the main worked example: an Azure hotel booking system with three levels, three flows, tags, and read and write connections. It is also the worked example for the Atlas Docs skill.
- `examples/photo-selects.model.json` and `examples/photo-selects.html` are a second, smaller example that uses every status.
