# Strata model schema

A Strata model is one JSON object with six top-level keys. Only `objects` is required.

```text
{
  meta:        Meta
  tags:        Tag[]
  objects:     StrataObject[]     (required)
  connections: Connection[]
  flows:       Flow[]
  layout:      { [diagramKey]: { [objectId]: [column, row] } }
}
```

Ids are strings. Use short kebab-case ids, such as `payments-api`, and keep them stable: they appear in URLs (`doc.html#/payments-api`).

## meta

| Field | Type | Default | Notes |
|---|---|---|---|
| `title` | string | "Strata Doc" | Shown top left, in uppercase with wide letter spacing, and in the browser tab. |
| `subtitle` | string | "Strata Doc" | Small line under the title. |
| `version` | string | none | Shown as `v1.0`. |
| `updated` | string | none | ISO date, such as `2026-01-31`. |
| `rootLabel` | string | "Context" | Name of the top-level diagram in the breadcrumb. |
| `theme` | `"dark"` or `"light"` | `"dark"` | The initial theme. The reader's own toggle choice wins after that. |

## tags

| Field | Type | Notes |
|---|---|---|
| `id` | string | Required. Referenced from `objects[].tags`. |
| `label` | string | Chip text. Defaults to the id. |
| `group` | string | Chips are grouped under this heading, such as Team, Exposure, Data or Cloud. Defaults to "Tags". |
| `color` | CSS color | The dot color on cards and chips. Pick colors that are distinct on a dark background. |

A **Status** chip group is added automatically when the model uses more than one status.

## objects

| Field | Type | Default | Notes |
|---|---|---|---|
| `id` | string | required | Unique across all objects. |
| `name` | string | required | Card title. Keep it under about 19 characters so it fits on one line. |
| `type` | `person`, `system`, `app`, `store` or `component` | required | See the type guide below. |
| `parent` | object id | `null` | The object this one is inside. `null` means top level (Context). |
| `description` | string | none | One or two sentences. Shown on the card, where it is cut to about 90 characters, and in full in the drawer. |
| `detail` | string | none | Longer text, shown only in the drawer. Blank lines make paragraphs, and `backticks` make code. |
| `technology` | string | none | Shown on the card in `[brackets]` and in the drawer. |
| `owner` | string | none | Team or person. |
| `status` | `live`, `future`, `deprecated` or `removed` | `live` | Future has a dashed blue border, deprecated is desaturated, and removed is shown at half opacity. |
| `external` | boolean | `false` | A system the team doesn't own. Shown in gray with a dashed border. |
| `tags` | tag id[] | `[]` | Up to five tag dots show on the card. |
| `links` | `{label, url}[]` | `[]` | Only http, https and mailto links are rendered. This is the code level, C4 level 4. |

### Type guide

| Type | C4 name | Use for | Usual parent |
|---|---|---|---|
| `person` | Person | A human role: a customer, an admin, an on-call engineer. | none |
| `system` | Software system | Something a team owns and deploys as a whole, or an outside system. | none |
| `app` | Container (application) | A web app, API, function, worker, CLI, mobile or desktop app. | system |
| `store` | Container (data store) | A database, bucket, queue, topic, cache or search index. | system |
| `component` | Component | A module, service class, controller or package inside an app. | app |

The validator warns, but doesn't fail, when nesting breaks this pattern. Nesting anything inside a person is an error.

## connections

| Field | Type | Default | Notes |
|---|---|---|---|
| `id` | string | auto | Give an id whenever a flow step refers to the connection. |
| `from` / `to` | object id | required | Connect the most specific objects you know about. The engine lifts the connection to higher levels. |
| `label` | string | none | A verb phrase in the direction of travel, such as "Publishes OrderPlaced". |
| `technology` | string | none | Protocol or tool: HTTPS, gRPC, SQL, AMQP. |
| `direction` | `outgoing`, `bidirectional` or `none` | `outgoing` | Prefer two connections, or a flow with a reversed step, over `bidirectional`. |
| `data` | `push`, `pull` or `both` | from the label | Which way the data moves. `push` means with the arrow: a write, a send, a call that hands something over. `pull` means back to the caller: a read. `both` means a read and a write on one connection. See below. |
| `via` | object id | none | An intermediary such as a queue or topic, shown in the tooltip and drawer. |
| `status` | as for objects | `live` | Future connections are drawn dashed. |
| `tags` | tag id[] | `[]` | Kept for future use. |

### Reads and writes

The arrow always points at the thing being called, so `Booking API → Bookings DB` points at the database whether the API reads or writes. `data` says which way the data travels, and the engine shows it in two ways:

| `data` | Arrowhead | Moving dashes and the flow dot |
|---|---|---|
| `push` | solid | long dashes, travelling from `from` to `to` |
| `pull` | open | dots instead of dashes, travelling from `to` back to `from`, and the flow dot is a ring |
| `both` | solid | pulse both ways |

Set `data` on every connection to or from a store, queue or outside system where the direction matters. If you leave it out, the engine reads the label: a label that starts with reads, loads, fetches, gets, pulls, polls, queries, looks up, checks, consumes, receives, downloads or subscribes is a `pull`, a label such as "Reads and updates stock" is `both`, and anything else is a `push`. An explicit `data` always wins.

When several connections merge into one edge at a higher level, the head is solid if any of them sends data to that end, and the dashes pulse both ways if data moves in both directions.

A flow step that uses a `pull` connection moves its dot from the store back to the reader. Set `"reverse": false` or `true` on the step only to override that.

### How lifting works

For each diagram, every connection's two ends are mapped to the object that is visible in that diagram:
- An end inside the diagram's scope maps to its ancestor that is a direct child of the scope.
- An end outside the scope maps to its highest ancestor that is not an ancestor of the scope. It is drawn as an **outside** card with a dashed border at the edge of the diagram.
- A connection whose two ends map to the same card is hidden in that diagram. A connection with neither end inside the scope is skipped.
- Several connections that map to the same pair of cards are merged into one edge, labeled with the first label and `+N`. The tooltip lists all of them.

## flows

| Field | Type | Notes |
|---|---|---|
| `id` | string | Required. Used by `strata.startFlow(id)`. |
| `name` | string | Shown in the left panel and on the flow bar. |
| `description` | string | Optional. |
| `scope` | object id or `null` | The diagram the flow plays in. Pick the level where every step is visible as a distinct pair of cards. |
| `steps` | Step[] | In order. |

A step is either `{ "connection": "<id>", "text": "..." }`, with an optional `"reverse"`, or `{ "from": "<id>", "to": "<id>", "text": "..." }`. Step ends are lifted the same way as connections. If a step has no matching edge in the diagram, a temporary dashed edge is drawn for it.

## layout

```json
"layout": {
  "root":     { "shopper": [0, 0], "payments": [0, 1.3] },
  "payments": { "api": [0, 0], "ledger": [0, 1.3], "shopper": [0, -1.3] }
}
```

- The key is `"root"` for the Context diagram, or the id of the object whose inside the diagram shows.
- The value is `[column, row]`, where a column is 270px and a row is 185px. Cards are 210×118px. Use fractions to nudge.
- Include outside cards for each diagram where they appear, or they are auto-placed: people above, everything else in a column on the right.
- Inner objects you leave out are auto-placed in rows by type below the positioned ones.

## Validation

`scripts/build.mjs --check` and the in-page banner both check that:
- ids are unique, and every `parent`, `from`, `to`, `via`, `scope`, tag and step reference exists
- there are no parent cycles, and types, statuses and directions are valid
- every layout key and layout id exists

The builder also warns about a missing description, connection label or step text.
