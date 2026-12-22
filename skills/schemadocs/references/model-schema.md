# The Schema Docs model

One JSON file, `<name>.schemadoc.json`. It needs `meta`, and `schema`, `endpoints` or both. Sentences may use backticks for code. All other text is shown as written.

`state` is `"new"` or `"existing"` wherever it appears, and defaults to `"new"`. New is drawn in black, existing in gray.

## `meta`

| Field | | |
|---|---|---|
| `title` | required | The feature, such as "Loyalty Points". It starts both page titles. |
| `status` | | A small tag beside the title, such as "Proposed". |
| `system`, `note`, `updated` | | Shown in the line at the foot of each page. |
| `lang` | | Language code of the page. Default `en`. |

## `schema`

| Field | | |
|---|---|---|
| `tables` | required | New and existing tables. Order is kept within each column of the diagram. |
| `database`, `engine` | | Used in the opening sentence, such as "in the `bookings` database on Azure SQL". |
| `lede` | | Replaces the opening sentence. |
| `notes` | | `{ "title", "text" }` items listed under the diagram. |

### A table

| Field | | |
|---|---|---|
| `name` | required | The exact table name. |
| `columns` | required | Every column for a new table. Only the key, and any added columns, for an existing one. |
| `about` | | What one row is, such as "one row per booking". Existing tables say "already in the database" unless you set it. |
| `rules` | | Lines at the foot of the table: unique rules, checks, allowed words. Long lines wrap. |
| `state` | | `"existing"` for a table that is already there. |
| `side` | | `"left"` or `"right"`, to place a new table yourself. |
| `noRoute` | | Why no controller uses this new table. Shown on the endpoints page. |

### A column

| Field | | |
|---|---|---|
| `name`, `type` | required | As they will be in the database. |
| `key` | | `"PK"`, or `"UQ"` when the column is part of a unique rule. |
| `null` | | `true` when it may be empty. |
| `ref` | | The table whose key it holds, such as `"Guests"` for its primary key, or `"Guests.Email"` for another column. The table must be on the page. |
| `line` | | `false` to leave out the line. The reference is listed in words under the diagram. |
| `group` | | A heading. Columns next to each other with the same group share it. New tables only. |
| `state` | | `"new"` on a column added to an existing table. |

### When no table is new

The page also works for a change that only adds columns. List the existing tables with their key and the added columns marked `"state": "new"`.

### Other kinds of store

A document or key-value store fits the same shape. Use the container or collection as the table, its fields as columns (`address.city` for a nested one), and `PK` for the id. Put the partition key in `rules`.

## `endpoints`

| Field | | |
|---|---|---|
| `services` | required | The services that gain routes. |
| `screens` | | What each screen calls, in order. |
| `patterns` | | `{ "pattern", "means", "existing": [], "new": [] }` rows for the forms the routes follow. |
| `code` | | `{ "controller", "handlers", "client" }` rows for where the code goes. |
| `lede`, `key`, `patternsNote`, `screensNote` | | Sentences that replace or add to the standard ones. `key` adds one item to the legend, such as what an asterisk means. |

### A service

| Field | | |
|---|---|---|
| `name` | required | |
| `controllers` | required | New ones, ones that gain a route, and a few existing ones for context. |
| `root` | | The folder that holds the controllers. Turns on the folder view. |
| `treeNote`, `more` | | A sentence above the folder view, and a last line such as "and 8 more controllers, unchanged". |
| `lede` | | The words beside the service name. The default counts the new endpoints and controllers. |
| `access` | | `{ "title", "note", "lines": [{ "path", "methods": [], "roles": [], "note", "state" }] }`, in the order the lines are read. |
| `callouts` | | `{ "kind", "title", "text" }`. `"kind": "later"` gives a dashed box for work left out. Anything else gives a plain note. |

### A controller

Any file that holds routes: a controller, a router, a function app.

| Field | | |
|---|---|---|
| `name`, `route` | required | The class or file name, and the path its routes start with. |
| `routes` | required when new | See below. |
| `file`, `folder` | | Shown in the folder view and on the controller's box. |
| `folderExists` | | `true` when a folder that holds only new files is already there. |
| `purpose` | | One line about what it is for. |
| `tables` | | Tables it reads or writes. Each must be on the schema page when there is one. |
| `reads` | | Other sources, in words, such as "the daily reports in Cosmos DB". |
| `state` | | `"existing"` for one that is already there. |
| `existingRoutes` | | How many routes an existing one already has. |

### A route

| Field | | |
|---|---|---|
| `method` | required | A word in capitals. `GET`, `POST`, `PUT`, `PATCH` and `DELETE` have their own style. |
| `path` | | The part after the controller's `route`. May be empty. |
| `does`, `who` | required when new | What it does, and who may call it. |
| `from` | | The apps that call it, as a list. |
| `noScreen` | | Why no screen calls it, such as "called by the payment provider". Quiets the warning only, so say it in `does` or `from` if readers need it. |
| `state` | | `"existing"` to show a route that is already there. |

### A screen

`{ "app", "name", "calls": [{ "method", "path", "service", "state" }] }`. `path` is the full path as written in the route list. Mark a call `"existing"` when the route is already there. An existing route does not have to be in the route list. Add `service` when two services share a path, or to show which one is called.

## What the build checks

**Errors, nothing is written:** missing names, types or titles; a table, column or route listed twice; a reference to a table or column that is not on the page; a controller that uses a table that is not on the schema page; a new route that does not say what it does or who may call it; a screen that calls a route that is not on the page and is not marked existing.

**Warnings, the pages are written:** a table with no primary key; a new table with no `about`; a unique column with no rule that explains it; a reference whose type differs from the key it points at; an existing table that shows many columns, or that nothing points at; more than ten new tables; a new table that no controller uses; a new route that no screen calls; `from` and `screens` that disagree; two lines on the diagram that overlap.
