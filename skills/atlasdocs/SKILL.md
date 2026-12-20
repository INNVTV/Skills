---
name: atlasdocs
description: Create an Atlas Doc, a single-file interactive HTML plan of an Azure resource setup that shows resource names, resource groups, resource types and the connections between them through several switchable views. Use when someone asks for an atlas doc, /atlasdocs, a map or plan of Azure resources, help choosing or checking an Azure naming convention, or a picture of how Key Vault, web apps, container apps and data stores relate.
---

# Atlas Docs

> Draft. The naming and environment behavior below is settled. The model schema and build step are still being designed, and `assets/atlas-prototype.html` is a working prototype with a built-in sample, not yet a reusable engine.

An **Atlas Doc** is one self-contained HTML file that lets someone look at a planned or existing Azure setup before they commit to it: what each resource is called, which resource group it lives in, what type it is, and what it connects to. It is a starting point the reader dials in, not a finished report. They adjust the naming convention, the list of environments and how environments are separated in the doc, every view follows, and the result is handed back to the agent.

The views:

1. **Blueprint.** Resource groups as boxes with their resources and connection lines. The default view.
2. **Focus.** One resource and only what it is connected to.
3. **Names.** The naming convention as settings, with every name checked against Azure's length and character rules.
4. **Swimlanes.** One lane per resource group, with scenarios that light up a path step by step.
5. **Tree.** The whole setup as plain text to copy.

## Workflow

### 1. Gather the setup

Find out, or infer and state, which resources exist or are planned, how they are grouped, and how they connect. When a codebase is available, read it before asking: Bicep, Terraform, ARM templates, deployment pipelines, app settings, connection strings in sample config, and any existing resource names in scripts or docs. Ask the user only about what the files can't tell you.

### 2. Settle the naming convention

The doc starts from the user's own convention whenever there is one. Never impose a convention the user did not ask for. Work through these in order.

**Derive first.** Look at everything you have: existing resource names, infrastructure-as-code, pipeline variables, and what the user has said in the conversation. If the names follow a consistent pattern, use it. Break it into ordered parts (for example estate, application, entity, type, environment, region), note the separator, and note the words the user uses for types and environments (such as `prd` rather than `prod`, or `service` rather than a type code). Tell the user in one line what you found, for example: "I picked up `estate-application-entity-type-env` from your existing names."

Treat a pattern as consistent when most names of ordinary resource types follow it. Names for types that forbid hyphens, such as storage accounts and container registries, will look different. That is an Azure rule, not a second convention.

**Otherwise propose.** When there is too little to go on, choose a sensible default, apply it, and show two or three alternatives with the same sample resources named in each, so the user can compare real names rather than abstract patterns. Do not stop and wait for an answer. Build the doc with the default and let the user change it there.

**When the evidence is mixed, ask.** If two or more patterns are each used widely, show them side by side with examples from the user's own resources and ask which one wins. Guessing here causes the most rework, so this is the one case where you wait for the answer.

**Always point to the dial.** Whichever path you took, tell the user that the Names view is where the convention is changed, and that every other view follows it.

**Keep what was decided.** Save the convention with the doc's model: the ordered parts, which parts are on, the separator, the values for each part, and any type or environment words. When the doc is regenerated, start from the saved convention, not from a fresh guess. If the user copies decisions out of the doc and gives them back to you, those decisions replace the saved convention.

### 3. Settle the environments

The list of environments is derived too. Do not assume there are exactly two, or that they are called dev and prod.

**Which environments exist.** Look for them in the same places as the names: environment parts of existing resource names, subscription and resource group names, pipeline stages, parameter files such as `main.staging.bicepparam`, and app settings files. Record each environment with the exact word the user writes in names (`dev`, `test`, `stg`, `uat`, `prd` and so on) and keep them in promotion order, earliest first. If nothing shows which environments exist, default to `dev` and `prd`, say so, and tell the user the list can be changed in the Names view. A setup with a single environment is valid.

**How they are separated.** Apply the same order as for naming.

- **Derive** it from what exists: one subscription per environment, or one subscription with a set of resource groups per environment. Some setups mix the two, for example production in its own subscription and every other environment sharing one. Record what is actually there.
- **Otherwise** default to separating by resource group and offer separation by subscription as the alternative.
- **If the evidence is mixed** in a way you can't explain, show what you found and ask.

Tell the user where to change both the list and the separation (the Names view), and save both with the model.

### 4. Check the names

Check every generated name against the rules for its resource type before you deliver, and report each failure next to the name it applies to:

- Length limits, such as 24 characters for Key Vault and storage accounts and 32 for container apps and jobs.
- Allowed characters, including types that forbid hyphens.
- Types whose names must be globally unique, because they become public hostnames.
- Two resources that end up with the same name.

When a name fails, suggest the smallest change that fixes it, such as a shorter value for one part. Do not quietly rename things.

### 5. Use Microsoft's Azure icons

Every resource, resource group and subscription is shown with its official Azure architecture icon. Never draw your own icon, substitute a letter badge when an icon exists, or reuse an icon for a service it does not belong to.

**Get the current set.** Microsoft publishes the icons as a zip on Microsoft Learn and adds to it several times a year. Before building a doc, refresh the local copy when the network allows:

```bash
node <skill-dir>/scripts/update-icons.mjs --max-age 30   # refresh if the cached set is older than 30 days
node <skill-dir>/scripts/update-icons.mjs --zip <file>   # use a zip the user downloaded by hand
```

The script finds the current download on `https://learn.microsoft.com/en-us/azure/architecture/icons/`, reads every SVG, and writes `assets/azure-icons.json` as `{ source, version, fetched, icons: { "<key>": { viewBox, body } } }`. Keys come from the file names, so `10245-icon-service-Key-Vaults.svg` becomes `key-vaults`. The script fetches from Microsoft only. Do not take icons from third-party mirrors. Behind a proxy, run it with `NODE_USE_ENV_PROXY=1` set (Node 22.21 or later, or Node 24), or download the zip another way and pass `--zip`. The icon set is a local cache and is not committed to the skill's repository.

If the refresh fails because there is no network or the page has changed, use the cached `assets/azure-icons.json` and say in your handover how old it is. If there is no cached set at all, say so and ask the user to download the zip from the page above and pass it with `--zip`.

**Match each resource to an icon.** Look the icon up by the service's name in the current set, not from a fixed table, because names change between releases. Useful starting points: `key-vaults`, `app-services`, `app-service-plans`, `container-apps-environments`, `worker-container-app` (Container Apps), `container-registries`, `sql-server`, `sql-database`, `storage-accounts`, `azure-cosmos-db`, `azure-service-bus`, `cache-redis`, `managed-identities`, `application-insights`, `log-analytics-workspaces`, `virtual-networks`, `front-door-and-cdn-profiles`, `resource-groups`, `subscriptions`. If a key is missing, search the set for the nearest name for the same service. If the service has no icon of its own, use the icon of its parent service and note that in the handover.

**Embed, don't link.** The doc is one file that works offline, so place only the icons the doc uses inline, each once as an SVG `<symbol>`, and reference them with `<use>`. The script already makes the ids inside each icon unique.

**Leave the artwork alone.** Microsoft's terms allow the icons in architecture diagrams and documentation, and ask that they are not cropped, flipped, rotated, distorted or recolored. Scale them uniformly and keep them legible in both light and dark mode by giving them enough contrast with the surface behind them, not by changing their colors.

### 6. Keep the page simple

The doc is a one-page picture, not an application. Follow `assets/atlas-onepager-prototype.html`.

- **Resource groups must be easy to tell apart.** Give each one its own color, used for its border, a tinted header band and a light tint behind its resources. Check that the groups are distinct in both light and dark mode. Light mode needs noticeably stronger tints and borders than feel natural, or the groups wash out on white.
- **Use the width.** Lay resource groups out in columns that fill the page: one on a phone, two on a laptop, and three or four on a wide screen.
- **Controls are few and small.** The only controls are the two copy buttons, the light and dark switch, and the environment dropdown. Keep them compact so they do not compete with the content.
- **Show the environment dropdown only when it makes sense.** Include it when the setup has more than one environment, and leave it out when there is one.
- **One interaction, explained on the page.** Hovering a resource highlights what it uses and what uses it, and fades the rest. Clicking keeps the highlight until the reader clicks again, clicks elsewhere or presses Escape. Resources show a pointer cursor, and one line under the title tells the reader this.
- **Say what the tags leave out.** When a connection applies to nearly every resource, such as telemetry or private endpoints, leave it out of the "uses" tags and state it once in a note at the foot of the page. Word the note so it is clear the resources themselves are still shown.
- **Copies are names only.** "Copy Markdown tree" gives subscription, resource groups and resource names as a tree in a fenced block. "Copy text list" gives each resource group followed by its resource names. Neither includes types, details or what a resource uses. Both cover the environment being viewed.

### 7. Build, verify and deliver

Still being designed. Until the engine exists, use `assets/atlas-prototype.html` as the reference for how each view looks and behaves.

When you deliver, say which convention, environments and environment separation the doc uses, whether you derived them or proposed them, and where the user can change them.

## Reference files

- `scripts/update-icons.mjs` refreshes `assets/azure-icons.json` from Microsoft's official icon download.
- `assets/atlas-onepager-prototype.html` is the simplified one-page prototype with Azure icons: resource groups as boxes, resources as rows, relationships as "uses" tags.
- `assets/atlas-prototype.html` is the earlier working prototype of all five views, with a sample setup built in. It supports light and dark mode, switched with the sun and moon toggle, and follows the viewer's system theme until they choose.
