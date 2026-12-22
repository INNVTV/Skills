---
name: schemadocs
description: Create a Schema Doc, one or two plain black and white HTML pages that show the exact database tables and API endpoints a feature adds, drawn in black beside the ones that already exist, in gray. Use when someone asks for a schema doc, /schemadocs, a schema diagram or ERD of new or planned tables, a map or list of new API endpoints or routes, or a way to review or agree on the tables, columns, routes and access rules of a feature before it is built.
---

# Schema Docs

A **Schema Doc** shows what a feature adds to a database and an API, exactly, so people can agree on it before it is built. It has two pages, and the user can ask for either one or both:

- **The schema page** draws each new table with every column: type, keys, whether it may be empty, and the words it allows. Lines show which column points at which table.
- **The endpoints page** lists each new route: what it does, which app calls it and who may call it. It can also show where the new files sit, the access rules, and the calls each screen makes in order.

On both pages, **new things are black and complete, and existing things are gray and cut down to what the reader needs for context.** The one control is a light and dark switch. The pages open light, remember the reader's choice, and always print in black on white.

Everything comes from one JSON **model** that you write. `scripts/build.mjs` checks the model, lays out the diagram and writes the pages. Never write or edit the HTML by hand.

It is made for a feature or a change, up to about ten new tables. It is not for documenting a whole database. For how a system fits together, or for Azure resources and their names, other kinds of document fit better.

## What you produce

- `<name>.schemadoc.json` is the model. Keep it next to the pages so they can be rebuilt and diffed.
- `<name>.schema.html` is the schema page.
- `<name>.endpoints.html` is the endpoints page.

Put them where the feature's plan or design notes live, in `docs/` if there is no such place, or wherever the user asks.

## Workflow

### 1. Settle the scope

Work out which feature or change this is about, and which pages the user wants. If they mention only tables or only routes, make that page. If they ask for "a schema doc" and the feature has both, make both. If the feature is described in a plan, a ticket or the conversation, read that first.

If the work is already built on a branch or in a pull request, the diff tells you what is new. If it is only planned, you are proposing it: set `meta.status` to `"Proposed"`.

### 2. Read what exists

When a codebase is available, read it before asking anything. Never guess an existing name, type or route when you can look it up.

| Look for | Where it usually is |
|---|---|
| Tables, columns, types, keys | SQL scripts, migrations, ORM entity classes and mappings, schema files |
| Whether relationships are enforced | Foreign key constraints in the scripts, or plain id columns without them |
| Routes and the files that hold them | Controllers, routers, route tables, OpenAPI files |
| Who may call what | Authorization attributes, policies, middleware, a central list of paths and roles |
| Which app calls what | API client classes and fetch calls in the front ends |

Note the patterns as you go: how tables and columns are named, which types are used for ids, money, text and dates, which stamp columns every table carries, how routes are shaped, and where new files would go.

If no code is available, work from what the user tells you and say in the handover that existing names were not checked.

### 3. Design in the user's style

**Follow the patterns you found.** New tables, columns, types and routes should look as if the same team wrote them. Tell the user in a line or two which patterns you followed. Where the code has no pattern, or two that disagree, choose one, say so, and carry on.

**Decide only what the feature needs.** Do not add tables, columns or routes for later. When something is deliberately left out, a short `later` callout is enough.

**Never present a guess as a fact.** Anything about the existing system that you could not confirm goes in the handover as something to check.

### 4. Write the model

Follow `references/model-schema.md`. The essentials:

```json
{
  "meta": { "title": "Loyalty Points", "system": "Cloud City Hotel", "status": "Proposed", "updated": "December 22, 2026" },
  "schema": {
    "database": "bookings", "engine": "Azure SQL",
    "tables": [
      { "name": "LoyaltyMembers", "about": "one row per guest who joins",
        "columns": [
          { "name": "Id", "type": "BIGINT IDENTITY", "key": "PK" },
          { "name": "GuestId", "type": "UNIQUEIDENTIFIER", "key": "UQ", "ref": "Guests" },
          { "name": "Tier", "type": "VARCHAR(20)", "group": "Standing" }
        ],
        "rules": ["UNIQUE (GuestId)", "Tier: cloud-car | tibanna | carbonite"] },
      { "name": "Guests", "state": "existing", "columns": [ { "name": "Id", "type": "UNIQUEIDENTIFIER", "key": "PK" } ] }
    ],
    "notes": [ { "title": "Real foreign keys.", "text": "A line is a foreign key to the other table's `Id`." } ]
  },
  "endpoints": {
    "services": [ { "name": "Booking API", "root": "Booking-Api/Controllers/",
      "controllers": [ { "name": "LoyaltyMembersController", "folder": "Loyalty", "file": "LoyaltyMembersController.cs",
        "route": "/loyalty/members", "purpose": "Joining, leaving and where a member stands.", "tables": ["LoyaltyMembers"],
        "routes": [ { "method": "GET", "path": "/my", "does": "My membership: number, tier and balance.", "from": ["Booking Site"], "who": "Signed-in guests" } ] } ] } ],
    "screens": [ { "app": "Booking Site", "name": "My points", "calls": [ { "method": "GET", "path": "/loyalty/members/my" } ] } ]
  }
}
```

**Tables**
- List every column of a new table, including ids and stamps. A reader should be able to write the create script from the page.
- Say what one row is in `about`, such as "one row per reward claimed". It is the most useful line on the page.
- Use `group` to put short headings over runs of columns once a table has more than about eight. Name a group after what it answers, such as "Where it stands".
- Put constraints and allowed words in `rules`, one per line: `UNIQUE (BookingId, Kind)`, `Status: held | used | cancelled`.
- Set `ref` on every column that holds another table's key. If five columns point at the same table, set `"line": false` on the minor ones, such as "last modified by". The page lists them in words.
- Show an existing table only when a new one points at it or it gains a column. Give it its key and nothing else, plus any added columns marked `"state": "new"`.

**Notes under the diagram**
- Say what the picture cannot: whether the lines are real foreign keys, which values are copied rather than pointed at, how money and times are stored, and whether anything existing is altered.
- Keep each to a sentence or two, with a short bold title.

**Endpoints**
- `does` is one or two plain sentences about what the caller gets or changes, including when it refuses. Do not restate the path.
- `who` is a role in words the team uses. `from` names the apps that call the route.
- Name the tables each controller reads or writes in `tables`, so the build can compare the pages.
- List the controllers around the new ones with `"state": "existing"` and their `existingRoutes` count, so readers can see where the new files sit. For a large service, list the nearest few and use `more` for the rest.
- When a route is added to a controller that exists, mark the controller existing and only the route new.

**Optional sections.** Include these when the code has something to show, and leave them out when it does not:
- `access`, when permissions are a central list. Order matters in many of these, so list the lines in the order they are read.
- `screens`, when you know which apps call the routes. It is the best way to find a missing route.
- `patterns`, when the new routes follow forms that readers may not know.
- `code`, when the user wants to see where handlers and clients go.
- `callouts`, for a choice worth weighing or something left for later.

Use the user's own words for the feature. Write for someone who knows the product but has not read the code. Backticks mark code in any sentence. No other formatting is supported.

### 5. Build and check

```bash
node <skill-dir>/scripts/build.mjs --check <name>.schemadoc.json      # check only
node <skill-dir>/scripts/build.mjs <name>.schemadoc.json [folder]     # check, then write the pages
```

It needs Node.js 18 or later and nothing else. Errors stop the build. Warnings do not, but do not deliver with one unanswered. The build checks that:
- every reference ends at a real column on the page, with a matching type;
- every new table is used by a controller, or has a `noRoute` reason, such as "Only the nightly job writes it";
- every new route is called by a screen, or has a `noScreen` reason, when `screens` is present;
- every call on a screen is a route on the page, or is marked existing;
- the apps in `from` match the screens that make the call.

A warning here is often a real gap in the design. Work out which side is wrong before you silence it.

The script chooses which tables go left and right and how the lines run. If the picture could be clearer, change the order of `tables`, set `"side": "left"` or `"right"` on a table, or set `"line": false` on a minor column. Do not edit the output.

### 6. Verify

If a browser is available (Playwright, a headless Chromium or a browser tool), open each page about 1400 pixels wide, take a screenshot and look at it:
- Lines are easy to follow, and each ends with an arrow at the right key.
- No text runs out of its box.
- New things stand out and existing things recede, in light and in dark.

If no browser is available, say that you did not check the pages by eye.

### 7. Deliver

Give the user the pages and the model, with a short note that covers:
- What it adds in one line, such as "four new tables and 17 new routes, and nothing existing changes".
- The patterns you followed, and any place you had to choose.
- What you assumed or could not check.
- The one or two decisions most worth their attention.

## Updating a Schema Doc

Edit the `.schemadoc.json` next to the pages and rebuild. Keep names the user has settled. When the feature has shipped, the same model can start the next change: mark what now exists as existing and remove what is no longer needed for context.

If the model is missing, write it again from the page, which shows everything in it.

## Reference files

- `references/model-schema.md` is the full model format, field by field, with everything the build checks.
- `scripts/build.mjs` checks a model and writes the pages. `scripts/layout.mjs` lays out the diagram.
- `assets/schema.css` and `assets/endpoints.css` hold the look of the two pages, and `assets/theme.css` holds the light and dark colors and the switch.
- `examples/cloud-city-hotel.schemadoc.json` and the two pages beside it are a complete example.
