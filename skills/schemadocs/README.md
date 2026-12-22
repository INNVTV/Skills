<p align="center">
  <img src="docs/images/header-light.png#gh-light-mode-only" alt="Schema Docs" width="520">
  <img src="docs/images/header-dark.png#gh-dark-mode-only" alt="Schema Docs" width="520">
</p>

<p align="center">
  <b>The tables and endpoints a feature adds, drawn beside what's already there.</b><br>
  <code>/schemadocs</code> · Black and white · Light and dark · Two plain HTML pages · Works offline
</p>

<p align="center">
  <img src="docs/images/hero.png" alt="The schema page of a Schema Doc in dark mode, behind the endpoints page in light mode" width="100%">
</p>

---

## What it is

A **Schema Doc** shows exactly what a feature adds to a database and an API, before anyone builds it. It comes as two pages, and you can ask for either one or both:

- **The schema page** draws every new table with every column: its type, its keys, whether it may be empty, and the words it allows. Lines show which column points at which table.
- **The endpoints page** lists every new route: what it does, which app calls it, and who may call it.

On both pages, **new is black and drawn in full. What already exists is gray and cut down to what you need for context.** You see the change first, and where it fits second.

Each page is one `.html` file with a single control, a light and dark switch. It opens anywhere and prints cleanly in black on white.

**`/schemadocs`** is the agent skill that makes them. Describe the feature, or point it at a plan and your code, and it reads what exists, proposes the tables and routes in the style your code already uses, checks that the two pages agree, and hands them to you.

It is a sister to [Strata Docs](../stratadocs/) and [Atlas Docs](../atlasdocs/). Strata explains how a system works, Atlas shows what gets created in Azure, and Schema shows the exact tables and routes a change adds.

## What it's for

| Use it for | Because |
|---|---|
| **Agreeing on tables before the migration** | A column is easy to rename on a page and hard to rename once it holds data. |
| **Agreeing on routes before the apps call them** | Seeing all the new routes together is the quickest way to spot the one that doesn't fit. |
| **Checking who can call what** | Every route says who may call it, and the access lines are listed in the order they are read. |
| **Reviewing a change without reading the code** | Reviewers see what is new and what isn't touched on one page each. |
| **Handing work to a developer or an agent** | Names, types, rules and routes are all settled and written down in one place. |

It is made for a feature or a change, up to about ten new tables. It isn't meant to document a whole database.

## What the skill does

1. **Reads what exists.** It looks through your SQL scripts or migrations, entity classes, controllers and access rules to find the tables and routes the feature touches.
2. **Follows your style.** New names, types and routes use the patterns your code already has, and it tells you which patterns it found.
3. **Proposes the change.** It writes the new tables and routes to a small JSON model (`*.schemadoc.json`). Anything it had to guess is noted, so you can correct it.
4. **Checks that the pages agree.** Every new table needs a route that uses it, or a note that says why not. Every new route needs a table and a screen that calls it. Every line on the schema page has to end at a real key.
5. **Builds and delivers** the pages, the model, and a short list of anything it assumed.

The skill never hand-writes the pages. A script places the tables and draws the lines, so every Schema Doc has the same look.

## What a Schema Doc looks like

All of these come from the worked example: [the schema page](examples/cloud-city-hotel.schema.html) and [the endpoints page](examples/cloud-city-hotel.endpoints.html) for a loyalty program at Cloud City Hotel. It adds four tables and 17 routes to the same booking system that the [Strata Docs](../stratadocs/examples/cloud-city-hotel.html) and [Atlas Docs](../atlasdocs/examples/cloud-city-hotel.atlas.html) examples show.

### New in black, existing in gray
New tables are drawn with every column, grouped under small headings. Tables that already exist show only their key. The rules and allowed words sit at the foot of each table.

<img src="docs/images/schema.png" alt="Four new loyalty tables in black, with lines to each other and to the gray Guests and Bookings tables" width="100%">

### Where the new code sits
The endpoints page opens with your controllers folder. New files are marked, and the ones around them stay gray.

<img src="docs/images/tree.png" alt="The controllers folder, with a new Loyalty folder holding four new controllers" width="100%">

### Every route, in plain words
Each controller is a box. Each route says what it does, who calls it and who may.

<img src="docs/images/routes.png" alt="The LoyaltyMembersController box with five routes" width="100%">

### What each screen calls
The calls each screen makes, in order, with existing routes in gray. It shows quickly whether a screen has everything it needs.

<img src="docs/images/flows.png" alt="Six screens, each with its calls numbered in order" width="100%">

### Light and dark
Pages open light. The switch at the top right changes to dark, where new things turn white and existing ones stay gray, and your choice is remembered. Paper is always black on white.

<img src="docs/images/dark.png" alt="The schema page in dark mode" width="100%">

### Only the parts you need
The access list, the screens and the folder view are optional. The skill includes them when your code has something to show, and leaves out any you don't want.

## Use it

```text
/schemadocs
```

or just ask: *"Make a schema doc for this feature"*, *"Show me the new tables this plan needs"*, *"Draw the endpoints we'd add, next to the ones we have."*

The build step needs Node.js 18 or later.

Install instructions are in the [repository README](../../README.md#install).

## What's in this folder

| Path | What it is |
|---|---|
| `SKILL.md` | The instructions the agent follows. |
| `references/model-schema.md` | The model format, field by field. |
| `assets/` | The styles of the two pages, in light and dark. |
| `scripts/build.mjs` | Checks a model and builds the pages. |
| `scripts/layout.mjs` | Places the tables and draws the lines. |
| `examples/` | The Cloud City Hotel model and the two pages built from it. |
