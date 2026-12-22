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
| `sections` | no | What sits beside the Azure resources: delivery organizations and systems outside Azure. See "Sections" below. |
| `iconSets` | no | Paths, relative to the model, of extra icon files in the same shape as `assets/azure-icons.json`. Use only when the user asks for another vendor's icons in a section. Their keys can then be used as `icon`. Azure keys win on a clash. |
| `coverage` | yes, or the build warns | The outcome of the sweep for each area. See "Coverage" below. |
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
| `shared` | no | `true` for one resource group that serves every environment. It shows in all of them under its one name. |
| `section` | no | The id of the section this group belongs to, which makes it a project or service and not an Azure resource group. |
| `label` | no | A small caption above the name of a group in a section, such as "Project" or "Service". |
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
| `shared` | no | `true` for one resource that serves every environment, such as a single registry used by dev and production. It keeps one name, shows in every environment and says which ones it serves. |
| `glyph` | no | For a thing in a section with no `icon`: `repo`, `pipeline`, `connection`, `environment`, `variables`, `bucket`, `package`, `project`, `api` or `external`. Without it the glyph is chosen from `kind`. |
| `items` | no | Named things inside the resource that matter to the change: `[{ "name": "cosmos-primary-key", "kind": "secret", "state": "new" }]`. See below. |
| `environments` | no | See above. |

## New and existing

Use this when the doc describes a change to a setup that is partly deployed: a new feature, a new service, a migration. Leave it out for a setup that is all new or all existing, and the page shows no extra controls.

- Set `"state": "new"` on each resource and resource group the change creates, and `"state": "existing"` on the rest. Once any `state` is present, anything without one counts as existing.
- Use `items` for new things inside an existing resource: secrets in a Key Vault, images or repositories in a Container Registry, queues and topics in a Service Bus namespace, containers in a storage account or Cosmos DB account, databases on a server, app settings on an app. Each item has a `name`, an optional `kind` (one or two words, such as "secret" or "image") and an optional `state`. A plain string is an item with only a name. `{env}` works in item names.
- List the existing items too when they give the new ones context, but keep each list short. An item is a name, never a value: do not put secret values, keys or connection strings in the model.
- Items inside a new resource are new without saying so.

On the page, new resources, groups and items have a dashed green outline and a New badge, and an existing resource with new items shows "2 new inside". The All, New and Existing control dims everything else, and "Hide the rest" hides it instead. A resource group with nothing left to show is hidden as well, and a line at the foot says how many. New shows the new resources plus the existing resources that gain new items, with those resources screened back so the new items stand out. The copy buttons include items under their resource and follow what is hidden, so "New" with "Hide the rest" copies exactly what the change adds.

## Sections

A section holds what is part of the setup but is not an Azure resource.

```json
"sections": [
  { "id": "ado", "kind": "delivery", "label": "Azure DevOps organization", "name": "cloudcity", "icon": "azure-devops", "detail": "dev.azure.com/cloudcity" },
  { "id": "out", "kind": "external", "label": "Outside Azure", "name": "Galactic Credit Exchange" }
],
"groups": [
  { "id": "proj", "section": "ado", "label": "Project", "name": "Cloud City Hotel", "purpose": "Code, pipelines and the sign-ins they deploy with" }
],
"resources": [
  { "id": "repo-api", "name": "hotel-api", "kind": "Git repository", "group": "proj" },
  { "id": "pl-api", "name": "hotel-api-deploy", "kind": "Pipeline", "group": "proj", "state": "new",
    "uses": [ { "to": "repo-api", "label": "source" }, { "to": "cr", "label": "pushes image" }, { "to": "api", "label": "deploys" } ] }
]
```

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Short and unique. |
| `kind` | yes | `delivery` for an Azure DevOps or GitHub organization, `external` for a system outside Azure. |
| `name` | yes | The organization or system name. |
| `label` | no | The words before the name on the divider. Defaults to "Delivery" or "Outside Azure". |
| `icon` | no | An Azure icon key when Microsoft's set has one for it, such as `azure-devops`. Otherwise a plain glyph is shown. |
| `detail` | no | One short fact, such as the organization's address. |

Groups and resources in a section work like any others: `state`, `items`, `uses`, `parent` and the copies all apply, and connections can cross between a section and the Azure resources. The differences are that Azure name rules are not checked, an `icon` is optional, and names are the same in every environment unless written with `{env}`. Sections are shown after the Azure resource groups, in the order listed.

## Coverage

`coverage` records what the sweep in the skill's first step found, so that nothing is left out silently and a rebuild knows what was decided.

```json
"coverage": {
  "contents": "included",
  "identity": "included",
  "monitoring": "none",
  "delivery": { "status": "omitted", "note": "Asked to leave pipelines off the page" },
  "external": "unknown"
}
```

| Area | Covers |
|---|---|
| `contents` | What is inside each resource: secrets, images, queues, containers, databases. Shown as `items`. |
| `identity` | Managed identities and role assignments. |
| `monitoring` | Alert rules, action groups, dashboards. |
| `delivery` | Repositories, pipelines, service connections, deployment environments. Shown as a `delivery` section. |
| `external` | Systems outside Azure. Shown as an `external` section. |

| Status | Meaning |
|---|---|
| `included` | Found, and in the model. |
| `none` | Looked for, and there is nothing. |
| `omitted` | The user asked to leave it out. Keep it out on every rebuild. |
| `unknown` | Could not be checked. |

The foot of the page lists the areas that are `omitted`, `none` or `unknown`.

## What the build checks

Errors stop the build: missing title, groups or resources; duplicate ids; a resource in a missing group; a missing `parent` or `uses` target; a name with no value for an environment it exists in; a missing icon set.

Warnings do not stop the build. They are printed, and name problems are also shown in red next to the name on the page:

- A name longer or shorter than its service allows, or using characters it forbids.
- Two resources of the same kind with the same name in one environment.
- A name with no `{env}` when there are several environments, unless it is `shared` or in a section.
- An icon key that is not in the icon set, which shows as an empty placeholder.
- A `coverage` area that is missing or `unknown`, or that says `included` when the model shows nothing of that kind.
- A Key Vault, registry, storage account, Cosmos DB account, Service Bus namespace, Event Hubs namespace or App Configuration store that something uses but that has no `items`. Use `"items": []` to say nothing inside matters here.
- A registry that a new app or job pulls from with no new image listed, and a vault that serves something new with no new secret listed.

A name within 10% of its length limit is noted on the page in amber, such as "22 of 24 characters".
