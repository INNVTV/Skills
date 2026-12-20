---
name: atlasdocs
description: Create an Atlas Doc, a single-file HTML one-pager that maps an Azure resource setup, showing every resource group, each resource's full name with its official Azure icon, and what each resource connects to. Use when someone asks for an atlas doc, /atlasdocs, a map, plan or overview of Azure resources or resource groups, help choosing or checking Azure resource names or a naming convention, or a picture of how Key Vault, web apps, container apps and data stores relate.
---

# Atlas Docs

An **Atlas Doc** is one self-contained HTML page that shows an Azure setup, planned or existing, at a glance:

- Each **resource group** is a colored box.
- Each **resource** is a row with its official Azure icon, its full name, what it is, and one detail.
- **Connections** are small "uses" tags on the row, such as `kv · secrets`. Hovering a resource highlights what it uses and what uses it.
- A name that breaks an Azure rule is flagged in red next to the name. A name close to its length limit is noted.
- Two buttons copy the names as a Markdown tree or a plain text list. The page works in light and dark mode, and has an environment dropdown when there is more than one environment.

The point is to let someone look at the names and the structure before they commit to them. It is a one-page picture, not an application. Everything comes from one JSON **model** that you write. A tested engine in `assets/atlas-template.html` handles the rendering.

## What you produce

- `<name>.atlas.html` is the Atlas Doc. It is one file and works offline. Open it by double-clicking.
- `<name>.atlas.json` is the model. Keep it next to the doc so the doc can be rebuilt and diffed.

Default to putting both in a `docs/architecture/` folder of the user's repository, or wherever they ask.

## Workflow

### 1. Gather the setup

Find out, or infer and state, which resources exist or are planned, how they are grouped, and how they connect. When a codebase is available, read it before asking: Bicep, Terraform, ARM templates, deployment pipelines, app settings, connection strings in sample config, and any existing resource names in scripts or docs. Ask the user only about what the files can't tell you.

Work out whether this is a change to something that already runs. If some resources are already deployed and the work adds to them, note for each resource whether it exists or is new, and note what the change adds inside existing resources: new secrets in a Key Vault, new images in a registry, new queues, containers, databases or app settings. Deployed state, a main branch versus a feature branch, a pull request diff and the user's own description are all evidence. If you cannot tell whether a resource already exists, ask.

### 2. Settle the naming convention

The doc starts from the user's own convention whenever there is one. Never impose a convention the user did not ask for. Work through these in order.

**Derive first.** Look at everything you have: existing resource names, infrastructure-as-code, pipeline variables, and what the user has said in the conversation. If the names follow a consistent pattern, use it. Break it into ordered parts (for example estate, application, entity, type, environment, region), note the separator, and note the words the user uses for types and environments (such as `prd` rather than `prod`, or `service` rather than a type code). Tell the user in one line what you found, for example: "I picked up `estate-application-entity-type-env` from your existing names."

Treat a pattern as consistent when most names of ordinary resource types follow it. Names for types that forbid hyphens, such as storage accounts and container registries, will look different. That is an Azure rule, not a second convention.

**Otherwise propose.** When there is too little to go on, choose a sensible default, apply it, and show two or three alternatives with the same sample resources named in each, so the user can compare real names rather than abstract patterns. Do not stop and wait for an answer. Build the doc with the default so the user can see it, and change it if they ask.

**When the evidence is mixed, ask.** If two or more patterns are each used widely, show them side by side with examples from the user's own resources and ask which one wins. Guessing here causes the most rework, so this is the one case where you wait for the answer.

**Say how to change it.** Whichever path you took, tell the user which convention the doc uses and that they can ask you to change it. The convention lives in the model, so a change is one edit and a rebuild.

**Keep what was decided.** Record the convention in the model's `naming` block, with `source` set to `derived` or `proposed`. When the doc is rebuilt later, start from the saved model and its names, not from a fresh guess.

### 3. Settle the environments

The list of environments is derived too. Do not assume there are exactly two, or that they are called dev and prod.

**Which environments exist.** Look for them in the same places as the names: environment parts of existing resource names, subscription and resource group names, pipeline stages, parameter files such as `main.staging.bicepparam`, and app settings files. Record each environment with the exact word the user writes in names (`dev`, `test`, `stg`, `uat`, `prd` and so on) and keep them in promotion order, earliest first. If nothing shows which environments exist, default to `dev` and `prd`, say so, and tell the user you can change the list. A setup with a single environment is valid.

**How they are separated.** Apply the same order as for naming.

- **Derive** it from what exists: one subscription per environment, or one subscription with a set of resource groups per environment. Some setups mix the two, for example production in its own subscription and every other environment sharing one. Record what is actually there.
- **Otherwise** default to separating by resource group and offer separation by subscription as the alternative.
- **If the evidence is mixed** in a way you can't explain, show what you found and ask.

Tell the user which environments and which separation the doc shows, and record both in the model (`environments`, `environmentSeparation`, and the `subscriptions` and `groups` themselves).

### 4. Get Microsoft's Azure icons

Every resource, resource group and subscription is shown with its official Azure architecture icon. Never draw your own icon, substitute a letter badge when an icon exists, or reuse an icon for a service it does not belong to.

**Get the current set.** Microsoft publishes the icons as a zip on Microsoft Learn and adds to it several times a year. Before building a doc, refresh the local copy when the network allows:

```bash
node <skill-dir>/scripts/update-icons.mjs --max-age 30   # refresh if the cached set is older than 30 days
node <skill-dir>/scripts/update-icons.mjs --zip <file>   # use a zip the user downloaded by hand
```

The script finds the current download on `https://learn.microsoft.com/en-us/azure/architecture/icons/`, reads every SVG, and writes `assets/azure-icons.json` as `{ source, version, fetched, icons: { "<key>": { viewBox, body } } }`. Keys come from the file names, so `10245-icon-service-Key-Vaults.svg` becomes `key-vaults`. The script fetches from Microsoft only. Do not take icons from third-party mirrors. Behind a proxy, run it with `NODE_USE_ENV_PROXY=1` set (Node 22.21 or later, or Node 24), or download the zip another way and pass `--zip`. The icon set is a local cache and is not committed to the skill's repository.

If the refresh fails because there is no network or the page has changed, use the cached `assets/azure-icons.json` and say in your handover how old it is. If there is no cached set at all, say so and ask the user to download the zip from the page above and pass it with `--zip`.

**Match each resource to an icon.** Look the icon up by the service's name in the current set, not from a fixed table, because names change between releases. Useful starting points: `key-vaults`, `app-services`, `app-service-plans`, `container-apps-environments`, `worker-container-app` (Container Apps), `container-registries`, `sql-server`, `sql-database`, `storage-accounts`, `azure-cosmos-db`, `azure-service-bus`, `cache-redis`, `managed-identities`, `application-insights`, `log-analytics-workspaces`, `virtual-networks`, `front-door-and-cdn-profiles`, `resource-groups`, `subscriptions`. If a key is missing, search the set for the nearest name for the same service. If the service has no icon of its own, use the icon of its parent service and note that in the handover.

**Set the key on each resource.** Put the key in the resource's `icon` field. The build embeds only the icons the doc uses, so the file stays small and works offline. The key also selects the naming rule for that service.

**Leave the artwork alone.** Microsoft's terms allow the icons in architecture diagrams and documentation, and ask that they are not cropped, flipped, rotated, distorted or recolored. Scale them uniformly and keep them legible in both light and dark mode by giving them enough contrast with the surface behind them, not by changing their colors.

### 5. Write the model

Write the model as JSON that follows `references/model-schema.md`. The essentials:

```json
{
  "meta": { "title": "Cloud City Hotel", "updated": "2026-12-20" },
  "naming": { "pattern": ["estate", "application", "entity", "type", "env"], "source": "derived" },
  "environments": ["dev", "prd"],
  "subscriptions": [ { "id": "main", "name": "cloudcity-hotel-sub" } ],
  "groups": [ { "id": "shared", "name": "cloudcity-hotel-shared-rg-{env}", "purpose": "Secrets and telemetry used by all" } ],
  "resources": [
    { "id": "kv", "name": "cloudcity-hotel-kv-{env}", "kind": "Key Vault", "icon": "key-vaults", "group": "shared", "detail": "Standard, RBAC" },
    { "id": "api", "name": "cloudcity-hotel-api-ca-{env}", "kind": "Container App", "icon": "worker-container-app", "group": "apps",
      "parent": "cae", "uses": [ { "to": "kv", "label": "secrets" } ] }
  ]
}
```

Modeling rules:
- **Write every name in full**, exactly as it will be deployed. Use `{env}` where the environment word goes, or give a name per environment when names do not follow a simple pattern. The engine never invents or rewrites a name, which is what lets the doc follow any convention.
- **Order groups the way a request travels**, entry point first, then compute, then data, then shared services and network. Order resources inside a group so a hosted resource follows its host.
- **Use `parent` for hosting**: a web app on its App Service plan, a container app in its environment, a database on its server.
- **Show every connection.** Give each resource a `uses` entry for everything it connects to, including shared ones such as telemetry and private endpoints. The highlight only works for connections that are listed.
- **Keep labels short.** A `uses` label is one or two words, such as "secrets", "reads and writes" or "image". `detail` is one fact.
- **Keep ids short and readable**, such as `kv`, `api` or `sqldb`, because they appear on the "uses" tags.
- **Mark what is new when the setup is partly deployed.** Set `"state": "new"` on resources and groups the change creates and `"state": "existing"` on the rest. List new things inside an existing resource as `items`, such as `{ "name": "cosmos-primary-key", "kind": "secret", "state": "new" }`, with a few existing items for context. Items are names only: never put a secret value, key or connection string in the model. Leave `state` out entirely when everything is new or everything exists.
- **Describe the environment separation with structure.** One subscription holding a set of groups per environment needs nothing extra. One subscription per environment is a subscription whose name contains `{env}`, or one subscription entry per environment with `environments` set.

### 6. Build and check the names

```bash
node <skill-dir>/scripts/build.mjs model.atlas.json out.atlas.html   # validates, checks names, then builds
node <skill-dir>/scripts/build.mjs --check model.atlas.json          # validates and checks names only
```

The build checks every name in every environment against the rules in `assets/naming-rules.json`: length limits (such as 24 characters for Key Vault and storage accounts, and 32 for container apps and jobs), allowed characters (including services that forbid hyphens), and two resources of one kind with the same name. Problems are printed as warnings and shown in red on the page.

When a name fails, suggest the smallest change that fixes it, such as a shorter value for one part, and let the user decide. Do not quietly rename things. For a service the rules file does not cover, look up its limits in Microsoft's "Naming rules and restrictions for Azure resources" and set `rule` on the resource. Tell the user which names must be globally unique, because those become public hostnames and should be checked for availability before deploying.

Never edit the engine code to author a doc. If the engine lacks something the user needs, say so, and change the template in the skill so that every future doc benefits.

### 7. Verify

If a browser is available (Playwright, a headless Chromium or a browser tool), open the file and check:
- No red banner at the top and no console errors.
- Every resource shows an icon, not an empty dashed placeholder.
- Resource groups are easy to tell apart in both light and dark mode.
- With several environments, the dropdown is present and switching it changes the names.

Take a screenshot and look at it before you deliver. If no browser is available, run the `--check` build and say that you didn't verify visually.

### 8. Deliver

Give the user the `.atlas.html` file, the `.atlas.json` model, and a short note that covers:
- Which naming convention the doc uses, and whether you derived it or proposed it.
- Which environments it shows and how they are separated.
- Any name that fails a rule or sits close to a limit, with your suggested fix.
- Anything you assumed, so they can correct it.
- How to use it: "Hover a resource to see what it's connected to, click to keep the highlight, and use the buttons at the top right to copy the names."

## Design rules for the engine

These describe how `assets/atlas-template.html` behaves. Keep to them if you ever change the template.

- **One page, one visual system.** Resource groups as boxes, resources as rows, connections as "uses" tags. No tabs, settings panels or connection lines.
- **Resource groups must be easy to tell apart.** Each has its own color for its border, a tinted header band and a light tint behind its resources. Light mode needs noticeably stronger tints and borders than feel natural, or the groups wash out on white.
- **Use the width.** Resource groups flow into columns: one on a phone, two or three on a laptop, four on a wide screen.
- **Controls are few and small.** Two copy buttons, the light and dark switch, and two that appear only when they apply: the environment dropdown when there is more than one environment, and the All, New and Existing control with its "Hide the rest" switch when the model marks anything as new.
- **New is dotted.** New resources, groups and items have a dotted green outline and a New badge. Existing ones keep a solid outline, and an existing resource that gains items says how many are new inside, and steps back in the New view so the new items stand out. The filter dims the other kind by default and hides it only when the reader asks. When hiding, a resource group with nothing left to show disappears too, but an existing group or resource that gains something new stays.
- **One interaction, explained on the page.** Hover highlights a resource's connections and fades the rest. Click keeps the highlight until the reader clicks again, clicks elsewhere or presses Escape. Resources show a pointer cursor, and a line under the title says all this.
- **Copies are names only.** The Markdown tree and the text list contain subscription, resource group, resource and item names for the environment being viewed, with no types, details or connections. They leave out whatever "Hide the rest" is hiding.
- **Theme follows the reader.** The page opens in the reader's system theme and remembers their choice once they use the switch.
- **Icons are Microsoft's, unmodified.** See step 4.

## Updating an existing Atlas Doc

Read the `.atlas.json` next to the doc. If it's missing, extract the JSON from the doc's `atlas-model` script block. Edit the model, refresh the icons, and rebuild with the current template so the doc picks up engine improvements. Keep the saved naming convention and environments unless the user asks to change them.

## Reference files

- `references/model-schema.md` is the full model schema, with every field and what the build checks.
- `assets/atlas-template.html` is the engine. Never hand-write one.
- `assets/naming-rules.json` holds Azure's naming limits for common services, keyed by icon.
- `scripts/build.mjs` validates a model, checks its names and builds the doc.
- `scripts/update-icons.mjs` refreshes `assets/azure-icons.json` from Microsoft's official icon download.
- `examples/cloud-city-hotel.atlas.json` and `examples/cloud-city-hotel.atlas.html` are a complete worked example: 21 resources in 6 resource groups across two environments.
