<p align="center">
  <img src="docs/images/header-light.png#gh-light-mode-only" alt="Strata Docs" width="520">
  <img src="docs/images/header-dark.png#gh-dark-mode-only" alt="Strata Docs" width="520">
</p>

<p align="center">
  <b>Interactive, zoomable architecture documents in a single HTML file.</b><br>
  <code>/stratadocs</code> · Built on the C4 model · No dependencies · Works offline
</p>

<p align="center">
  <img src="docs/images/hero-light.png#gh-light-mode-only" alt="A Strata Doc of the Cloud City Hotel system, shown in the dark theme and the light theme" width="100%"><img src="docs/images/hero-dark.png#gh-dark-mode-only" alt="A Strata Doc of the Cloud City Hotel system, shown in the dark theme and the light theme" width="100%">
</p>

---

## What it is

A **Strata Doc** is an architecture document you can explore. Instead of a static diagram that is either too vague or too crowded, a Strata Doc stacks your system in **layers**, or *strata*, and lets the reader move between them:

- **Zoom** from the big picture (who uses the system and what it talks to) into the apps and data stores inside it, then into the components inside one app, and finally out to the code.
- **Hover** over anything to see what it connects to. Everything unrelated fades away.
- **Play flows** that walk through a scenario step by step, with a dot travelling along each connection.
- **Turn on overlays** to color the map by team, exposure, data sensitivity or status.
- **Search, click for details, and share deep links** to any level.

It is one `.html` file. Email it, commit it next to your code, host it on any static site, or double-click to open it. Nothing to install.

**`/stratadocs`** is the agent skill that makes them. Give it a codebase or a description of a system, and it discovers the architecture, writes a C4 model, builds the doc, checks it, and hands it to you.

<p align="center">
  <img src="docs/images/demo.gif" alt="A Strata Doc in use: hovering focuses a system, double-clicking zooms into it, clicking opens details, and a flow plays step by step" width="100%">
</p>

## What it's for

| Use it for | Because |
|---|---|
| **Onboarding** new engineers | They can learn the system top down at their own pace instead of reading a 40-page wiki. |
| **Design and security reviews** | Reviewers can follow one flow or trust boundary without the rest of the system getting in the way. |
| **Explaining a system to non-engineers** | Level 1 is readable by anyone, and they never have to zoom further. |
| **Migrations and roadmaps** | `future` and `deprecated` statuses show the current and planned states in one map. |
| **Incident response** | "What talks to this database?" is one hover away. |
| **Keeping docs alive** | The model is a small JSON file in your repo, so updating it is a normal pull request, and an agent can regenerate it from code. |

## What the skill does

<p align="center"><img src="docs/images/how-it-works.svg" alt="Discover, then model, then build, then explore" width="100%"></p>

1. **Discover.** It reads your code, infrastructure-as-code, deployment manifests and config to find people, systems, apps, stores and how they connect. With no code to read, it interviews you using a short checklist.
2. **Model.** It writes a C4 model as one JSON file (`*.strata.json`) with objects, connections, flows, tags and layout.
3. **Build.** It injects the model into the tested Strata engine (`assets/strata-template.html`), which validates every reference and outputs one `*.strata.html` file.
4. **Verify.** Where a browser is available, it opens each level and plays each flow to check for overlaps and errors.
5. **Deliver.** You get the doc, the model, and a note on any assumptions to confirm.

The skill never hand-writes rendering code. Every Strata Doc runs on the same engine, so every doc behaves the same, and engine improvements reach every doc when it's rebuilt.

---

## The C4 model, briefly

Strata Docs is built on the **[C4 model](https://c4model.com)** for visualizing software architecture, created by Simon Brown. C4 treats a diagram like a map: you start zoomed out and zoom in, and each level has a different audience but describes the same territory.

<p align="center"><img src="docs/images/c4-levels.svg" alt="The four C4 levels: system context, then containers (apps and stores), then components, then code" width="100%"></p>

### The abstractions

| C4 abstraction | Strata type | What it is | Examples |
|---|---|---|---|
| Person | `person` | A human who uses the software | Customer, admin, on-call engineer |
| Software system | `system` | The top-level thing that delivers value, usually owned by one team. Mark systems you don't own `external`. | "Payments", a third-party email service |
| Container | `app` | Something separately deployable that runs code. *Not Docker.* | Web app, API, function, worker, mobile app |
| Container | `store` | Something separately deployable that holds data | Database, bucket, queue, cache, topic |
| Component | `component` | A module inside one app, behind an interface | Auth middleware, Orders controller |
| Code | `links` | Classes and functions | Links to source, runbooks, dashboards |

Strata splits C4's *container* into **app** and **store** because readers care whether something runs code or holds data.

### The levels

| Level | Diagram | Audience | Answers |
|---|---|---|---|
| **1 · Context** | Your system as one box, with its people and neighboring systems | Everyone | What is it, who uses it, what does it depend on? |
| **2 · Apps and stores** | The inside of one system | Engineers, architects, ops | What gets deployed, where does data live, and how do they talk? |
| **3 · Components** | The inside of one app | Engineers on that app | How is it organized, and where would I change something? |
| **4 · Code** | Links from components | Engineers in the code | Where's the source, runbook or dashboard? |

C4 also describes **dynamic diagrams**, which Strata Docs presents as playable **flows**, and **landscape** and **deployment** diagrams, which you can approximate with several systems at Level 1 and with tags.

### How the model works

The key idea of C4 is that **you model once and view many times**. Each object is defined once, and every diagram is a view of that one model.

```text
objects       person · system · app · store · component   (nested with "parent")
connections   from → to, with a label and technology       (at the lowest level you know)
flows         ordered steps over connections                (dynamic views)
tags          team, exposure, data, …                       (overlays)
layout        [column, row] per diagram                     (where cards sit)
```

**Connections are lifted automatically.** You draw `Payments Client → Credit Exchange` once, inside the Booking API. At Level 1 the same connection appears as `Cloud City Hotel → Credit Exchange`, merged with any others between the same pair and shown with a `+N` count. When you zoom into a system, anything outside it that connects in appears as a dashed **outside** card at the edge, so you always see the boundary.

## What a Strata Doc looks like

All of these come from the [worked example](examples/cloud-city-hotel.html), which documents the booking system for a hotel in Cloud City: a public site, a staff portal, an API, an event-driven worker and a scheduled reports job, all on Azure. Download it and open it in a browser to try it.

The same system is the worked example for [Atlas Docs](../atlasdocs/). This Strata Doc shows how the system works, and the [Atlas Doc](../atlasdocs/examples/cloud-city-hotel.atlas.html) shows what gets created in Azure and what each resource is called.

### Level 1, Context
People, the systems being documented, and external systems, shown gray and dashed. A magnifier badge with a count marks anything you can zoom into.

<img src="docs/images/context.png" alt="Context level showing Guest, Hotel Staff, the Cloud City Hotel system, and the external Credit Exchange and Entra ID" width="100%">

### Hover focus
Hovering a card lifts it, turns its connections into flowing blue dashes, and fades everything unrelated to 25%. Hovering a connection shows every underlying relationship in a tooltip.

Arrows point at the thing being called. A solid arrowhead means the caller sends data, and an open one means it reads data back. The moving dashes follow the data, so a read flows from the database to the reader and never looks like a write. A write moves as long dashes and a read as dots, and in a flow a read's dot is a ring.

<img src="docs/images/hover-focus.png" alt="Booking API hovered: its connections glow and animate while unrelated cards fade" width="100%">

### Level 2, Apps and stores
Zooming into a system shows its apps and stores inside a dashed boundary, plus the outside things that connect in.

<img src="docs/images/level-2.png" alt="Inside Cloud City Hotel: Front Door, Booking Site, Staff Portal, Booking API, Booking Events, Booking Worker, Reports Job and four data stores" width="100%">

### Details drawer
Click any card to see its description, technology, owner, tags, contents, incoming and outgoing connections, links to code, and the flows it appears in.

<img src="docs/images/drawer.png" alt="Drawer for Booking API showing its technology, tags, the six components it contains, and a Zoom into button" width="100%">

### Level 3, Components
The inside of one app. Links on each component are the code level.

<img src="docs/images/level-3.png" alt="Inside Booking API: Availability, Reservations, Payments Client, Event Publisher, Reports Reader and the planned Loyalty Points" width="100%">

### Flows
Pick a flow and press Play, or step through it. The active step's cards are raised, the connection animates, a dot travels the way the data moves, and a caption explains the step.

<img src="docs/images/flow.png" alt="Flow 'A guest books a room' on step 4, with a ring travelling from the Availability Cache back to the Booking API" width="100%">

### Overlays
Tag chips light up everything with that tag. Here, *Public-facing* and *Holds guest data* show what is exposed and which stores need extra care.

<img src="docs/images/overlays.png" alt="Overlays highlighting public-facing objects and the stores that hold guest data" width="100%">

### Light theme and mobile
Dark is the default. One click switches to light. On phones, the panels slide over and details open as a bottom sheet.

<p>
<img src="docs/images/light-theme.png" alt="The same doc in the light theme" width="72%">
<img src="docs/images/mobile.png" alt="Mobile layout with the details bottom sheet" width="25%">
</p>


### A second example
[Photo Selects Sharing](examples/photo-selects.html) documents a system for sharing photo selects with talent for approval. It is smaller, it is not all on Azure, and it uses every status, including future and deprecated.

## Reading a Strata Doc

| Do this | To |
|---|---|
| Hover, or Tab to a card | Focus it and its connections |
| Click | Open details. Click again or click the background to close. |
| Double-click, **Z**, or the magnifier badge | Zoom in |
| **Esc**, **Backspace**, **← Back**, or a breadcrumb | Zoom out |
| Drag, scroll, **+ / − / fit**, or **F** | Pan, zoom the canvas, fit to screen |
| **/** or **Ctrl/Cmd+K** | Search |
| Pick a flow, then **Space**, **← / →** | Play, pause, step |
| A chip under *Overlays* | Highlight by tag or status |
| Copy the URL | Deep-link to the current level (`#/share`) |

Motion respects *reduced motion* settings: you still get the color changes, without the movement.

---

## Using the skill

### Ask for one

```text
/stratadocs Document this repo as a strata doc. Focus on the checkout and refund flows.
```

```text
/stratadocs Create a strata doc for our identity platform. There's no code here, so interview me.
```

```text
/stratadocs Update docs/architecture/payments.strata.json: the ledger is moving from Postgres to Cosmos DB next quarter.
```

The skill also starts on its own when you ask for "an interactive architecture doc", "a C4 diagram" or "a strata doc".

### Install it

<details open>
<summary><b>Claude Code: personal skill (gives you <code>/stratadocs</code>)</b></summary>

```bash
git clone https://github.com/INNVTV/Skills.git
cp -r Skills/skills/stratadocs ~/.claude/skills/            # macOS / Linux
# Windows (PowerShell):
# Copy-Item -Recurse Skills\skills\stratadocs $HOME\.claude\skills\
```

To share it with a team, copy it into a project's `.claude/skills/` folder instead.
</details>

<details>
<summary><b>Claude Code: plugin marketplace</b></summary>

```text
/plugin marketplace add INNVTV/Skills
/plugin install stratadocs@innvtv-skills
```

Skills installed from a plugin can show up with the plugin's name as a prefix.
</details>

<details>
<summary><b>Claude apps (claude.ai, desktop)</b></summary>

Zip the `stratadocs` folder and upload it under **Settings → Capabilities → Skills**.
</details>

<details>
<summary><b>Any other agent</b></summary>

`SKILL.md` is plain Markdown, and everything it relies on is in this folder. For agents that support the Agent Skills format, put the folder in their skills directory. For any other agent, add a line to its instructions file, such as `AGENTS.md` or a rules file:

> When asked for a strata doc or an interactive architecture doc, follow `path/to/stratadocs/SKILL.md`.

Node.js is optional. It's used to validate and build. Without it, the agent pastes the model into the template by hand, and the page validates itself when it loads.
</details>

### Build one by hand

```bash
node scripts/build.mjs my-system.strata.json my-system.strata.html   # validate and build
node scripts/build.mjs --check my-system.strata.json                 # validate only
```

Or copy `assets/strata-template.html` and replace the JSON inside `<script id="strata-model">`.

## What's in this folder

```text
stratadocs/
├── SKILL.md                      Instructions the agent follows (the skill itself)
├── README.md                     This file
├── assets/
│   └── strata-template.html      The engine: rendering, interaction, validation
├── scripts/
│   └── build.mjs                 Validates a model and builds a doc (Node, no dependencies)
├── references/
│   ├── c4-primer.md              C4 explained, and how Strata maps to it
│   ├── model-schema.md           Every field in the model, with defaults and validation
│   ├── interaction-spec.md       The exact behavior and visual spec of the engine
│   └── discovery.md              How to find the architecture in a codebase or interview
├── examples/
│   ├── cloud-city-hotel.model.json  The main example: 3 levels, 3 flows, tags, reads and writes
│   ├── cloud-city-hotel.html        The built doc
│   ├── photo-selects.model.json     A second, smaller example that uses every status
│   └── photo-selects.html           The built doc
└── docs/images/                  README visuals
```

## Design notes

- **Self-contained by design.** One file with no network requests, so a doc opened years later still works, and nothing can leak while you read it.
- **Safe with any model text.** All model text is inserted as text, never as HTML, and links are limited to http, https and mailto.
- **Dark first,** using the INNVTV visual language: near-black surfaces, thin uppercase type with wide letter spacing, and a cool blue accent. A light theme is one click away.
- **Accessible.** Cards are keyboard-focusable buttons with descriptive labels, focus behaves like hover, flow captions are announced, and text meets AA contrast.

## Credits

The C4 model is by Simon Brown ([c4model.com](https://c4model.com), CC BY 4.0). Strata Docs is an independent implementation of its ideas.
