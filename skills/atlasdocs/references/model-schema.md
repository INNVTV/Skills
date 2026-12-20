# Atlas model schema

An Atlas Doc is built from one JSON file, the model. `scripts/build.mjs` validates it, checks every name, and injects it into `assets/atlas-template.html`. A complete model is in `examples/cloud-city-hotel.atlas.json`.

```json
{
  "meta": { "title": "Cloud City Hotel", "updated": "2026-12-20", "note": "Optional line shown at the foot of the page." },
  "naming": { "pattern": ["estate", "application", "entity", "type", "env"], "separator": "-", "source": "derived" },
  "environments": ["dev", "prd"],
  "defaultEnvironment": "prd",
  "environmentSeparation": "resourceGroup",
  "subscriptions": [ { "id": "main", "name": "cloudcity-hotel-sub" } ],
  "groups": [ { "id": "shared", "name": "cloudcity-hotel-shared-rg-{env}", "purpose": "Secrets and telemetry used by all", "subscription": "main" } ],
  "resources": [
    { "id": "kv", "name": "cloudcity-hotel-kv-{env}", "kind": "Key Vault", "icon": "key-vaults", "group": "shared", "detail": "Standard, RBAC" },
    { "id": "api", "name": "cloudcity-hotel-api-ca-{env}", "kind": "Container App", "icon": "worker-container-app", "group": "apps", "parent": "cae",
      "uses": [ { "to": "kv", "label": "secrets" } ] }
  ]
}
```

## Top level

| Field | Required | Meaning |
|---|---|---|
| `meta.title` | yes | The page title, usually the workload or project name. |
| `meta.updated` | no | A date shown at the foot of the page. |
| `meta.note` | no | One line shown at the foot of the page, such as an assumption to confirm. |
| `naming.pattern` | no | The ordered parts of the naming convention, shown under the title. Record it even when names are written out in full, so the convention survives a rebuild. |
| `naming.separator` | no | Defaults to `-`. |
| `naming.source` | no | `derived` when you found the convention in the user's work, `proposed` when you chose it. Not shown; it is a record for the next rebuild. |
| `environments` | no | The environments in promotion order, earliest first, using the exact word that appears in names. Each entry is a string, or `{ "id": "prd", "label": "Production" }`. Leave it out for a setup with one unnamed environment. |
| `defaultEnvironment` | no | The environment shown when the page opens. Defaults to the last one. |
| `environmentSeparation` | no | `resourceGroup`, `subscription` or `mixed`. A record of the decision; the structure itself comes from `subscriptions` and `groups`. |
| `subscriptions` | no | The subscriptions. Leave it out if they are not known. |
| `groups` | yes | The resource groups, in the order they should appear. |
| `resources` | yes | The resources, in the order they should appear inside their group. |

## Names and environments

Every subscription, group and resource has a `name`, written one of two ways:

- **A string.** `{env}` is replaced with the environment being viewed: `"cloudcity-hotel-kv-{env}"`. A string without `{env}` is the same in every environment.
- **An object keyed by environment**, for names that do not follow a simple pattern: `{ "dev": "kv-dev-legacy01", "prd": "cloudcity-hotel-kv-prd" }`.

Write names exactly as they will be deployed. The engine never invents or rewrites a name.

A subscription, group or resource that exists only in some environments lists them in `environments`: `"environments": ["prd"]`. Without it, the item exists in all of them. This is how a setup that separates by subscription is described: one subscription per environment, each limited to its environment, with each group pointing at the right one, or one subscription whose name contains `{env}`.

## Groups

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Short and unique. |
| `name` | yes | See above. |
| `purpose` | no | One short line under the group name. |
| `subscription` | no | The id of its subscription. Defaults to the first one. |
| `color` | no | A hex color. Without it, groups take distinct colors in order. |
| `state` | no | `new` for a resource group this change creates. See "New and existing" below. |
| `environments` | no | See above. |

## Resources

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Short and unique, such as `kv` or `api`. It is the default label on "uses" tags that point at this resource. |
| `name` | yes | See above. |
| `kind` | yes | The service name as a person would say it: "Key Vault", "Container App". |
| `icon` | yes | A key from `assets/azure-icons.json`, such as `key-vaults`. It also selects the naming rule in `assets/naming-rules.json`. |
| `group` | yes | The id of its resource group. |
| `detail` | no | One short fact: SKU, runtime, schedule or address range. |
| `parent` | no | The id of the resource that hosts it, such as the App Service plan for a web app or the SQL server for a database. The resource is indented under its parent. Put it directly after its parent in the list. |
| `uses` | no | What this resource connects to: `[{ "to": "<resource id>", "label": "secrets" }]`. Keep labels to one or two words. Include every connection, shared ones such as telemetry and private endpoints too. |
| `short` | no | The label used on "uses" tags that point at this resource, when the id is not a good label. |
| `rule` | no | Overrides the naming rule for this resource: `{ "min": 3, "max": 24, "chars": "lower-alnum" }`. Use it for a service that `naming-rules.json` does not cover. |
| `state` | no | `new` for a resource this change creates, `existing` for one that is already deployed. See below. |
| `items` | no | Named things inside the resource that matter to the change: `[{ "name": "cosmos-primary-key", "kind": "secret", "state": "new" }]`. See below. |
| `environments` | no | See above. |

## New and existing

Use this when the doc describes a change to a setup that is partly deployed: a new feature, a new service, a migration. Leave it out for a setup that is all new or all existing, and the page shows no extra controls.

- Set `"state": "new"` on each resource and resource group the change creates, and `"state": "existing"` on the rest. Once any `state` is present, anything without one counts as existing.
- Use `items` for new things inside an existing resource: secrets in a Key Vault, images or repositories in a Container Registry, queues and topics in a Service Bus namespace, containers in a storage account or Cosmos DB account, databases on a server, app settings on an app. Each item has a `name`, an optional `kind` (one or two words, such as "secret" or "image") and an optional `state`. A plain string is an item with only a name. `{env}` works in item names.
- List the existing items too when they give the new ones context, but keep each list short. An item is a name, never a value: do not put secret values, keys or connection strings in the model.
- Items inside a new resource are new without saying so.

On the page, new resources, groups and items have a dashed green outline and a New badge, and an existing resource with new items shows "2 new inside". The All, New and Existing control dims everything else, and "Hide the rest" hides it instead. A resource group with nothing left to show is hidden as well, and a line at the foot says how many. New shows the new resources plus the existing resources that gain new items, with those resources screened back so the new items stand out. The copy buttons include items under their resource and follow what is hidden, so "New" with "Hide the rest" copies exactly what the change adds.

## What the build checks

Errors stop the build: missing title, groups or resources; duplicate ids; a resource in a missing group; a missing `parent` or `uses` target; a name with no value for an environment it exists in; a missing icon set.

Warnings do not stop the build. They are printed, and name problems are also shown in red next to the name on the page:

- A name longer or shorter than its service allows, or using characters it forbids.
- Two resources of the same kind with the same name in one environment.
- A name with no `{env}` when there are several environments.
- An icon key that is not in the icon set, which shows as an empty placeholder.

A name within 10% of its length limit is noted on the page in amber, such as "22 of 24 characters".
