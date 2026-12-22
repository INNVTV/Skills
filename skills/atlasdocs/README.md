<p align="center">
  <img src="docs/images/header-light.png#gh-light-mode-only" alt="Atlas Docs" width="520">
  <img src="docs/images/header-dark.png#gh-dark-mode-only" alt="Atlas Docs" width="520">
</p>

<p align="center">
  <b>Your Azure resource names, groups and connections on one page, before you deploy.</b><br>
  <code>/atlasdocs</code> · Official Azure icons · One HTML file · Works offline
</p>

<p align="center">
  <img src="docs/images/hero.png" alt="An Atlas Doc of the Cloud City Hotel setup, shown in dark mode and light mode" width="100%">
</p>

---

## What it is

An **Atlas Doc** is a one-page map of an Azure setup, planned or already running. It answers three questions at a glance:

- **What is everything called?** Every resource is shown by its full name, exactly as it will be deployed.
- **Where does it live?** Each resource group is a colored box, and each resource sits inside its group with its official Azure icon.
- **What is inside, and what is around it?** Secrets in a Key Vault, images in a registry, queues and containers are listed under their resource. The Azure DevOps or GitHub organization that deploys it all, and any system outside Azure, get their own sections.
- **What depends on what?** Each resource lists what it uses as small tags, such as `kv · secrets`. Hover a resource and everything unrelated fades.

It is one `.html` file. Commit it next to your infrastructure code, attach it to a pull request, or double-click to open it. Nothing to install.

**`/atlasdocs`** is the agent skill that makes them. Describe what you're planning, or point it at your Bicep, Terraform or existing names, and it works out the structure, follows your naming convention, checks every name against Azure's rules, builds the doc and hands it to you.

It is a sister to [Strata Docs](../stratadocs/). Strata explains how a system works, layer by layer. Atlas shows what gets created in Azure and what it's called.

## What it's for

| Use it for | Because |
|---|---|
| **Agreeing on names before you deploy** | Many Azure names can't be changed later. Seeing all of them together is the quickest way to spot the one that doesn't fit. |
| **Catching names Azure will reject** | A Key Vault name over 24 characters or a storage account with a hyphen fails at deploy time. Atlas flags it on the page. |
| **Reviewing a planned setup** | Reviewers see the resource groups, what's in them and what depends on Key Vault or the database, without reading the Bicep. |
| **Showing what a change adds** | Mark what is new and what already exists, down to new secrets and images, and hide the rest to see only the change. |
| **Planning environments** | Switch between dev, test, staging and production to see the names in each. |
| **Handing a setup to someone else** | Copy the whole thing as a tree or a list and paste it into a pull request, a ticket or a chat. |

## What the skill does

1. **Gathers the setup.** It reads your infrastructure-as-code, pipelines and config to find resources, resource groups and connections, and asks only about what the files can't tell it. Every time, without being asked, it also sweeps for what is inside each resource, identities, alerts, the repositories and pipelines that deliver the code, and systems outside Azure. Each of those ends up on the page or is noted as checked, so nothing is left out silently. Ask it to take any of them off and it stays off.
2. **Follows your naming convention.** If your existing names follow a pattern, it uses that pattern and tells you what it found. If there is nothing to go on, it proposes a convention, shows a couple of alternatives, and builds with its pick so you can see it. If your names follow two patterns, it asks which one wins.
3. **Works out your environments.** It finds which environments you have and what you call them, and whether you separate them by resource group or by subscription.
4. **Fetches the current Azure icons** from Microsoft's official download, so new and redesigned icons arrive without updating the skill.
5. **Builds and checks.** It writes a small JSON model (`*.atlas.json`), checks every name in every environment against Azure's length and character rules, and builds one `*.atlas.html` file.
6. **Delivers** the doc, the model, and a note on the convention it used, any names that need attention, and anything it assumed.

The skill never hand-writes the page. Every Atlas Doc runs on the same engine, so every doc looks and behaves the same.

## What an Atlas Doc looks like

All of these come from the [worked example](examples/cloud-city-hotel.atlas.html), a hotel booking system for Cloud City with 23 resources in 6 resource groups, the Azure DevOps project that deploys it, and the payments service it calls. Download it and open it in a browser to try it.

The same system is documented as a [Strata Doc](../stratadocs/examples/cloud-city-hotel.html), which shows how it works: who uses it, how a booking flows through it, and what the worker and the reports job do.

### Highlight what's connected
Hover any resource to light up what it uses and what uses it. Click to keep the highlight. Here Key Vault is selected, and the five apps that read secrets from it stay lit along with the network it sits on.

<img src="docs/images/highlight.png" alt="Key Vault hovered in dark mode: the apps that use it stay bright and everything else fades" width="100%">

### Light and dark
The page opens in your system's theme, and the switch at the top right changes it. Each resource group keeps its own color in both.

<img src="docs/images/dark.png" alt="The same Atlas Doc in dark mode" width="100%">

### New and existing
When a change adds to a setup that already runs, new resources get a dashed green outline and a New badge. New things inside an existing resource are listed too, such as new secrets in a Key Vault or new images in a container registry, and the resource says how many are new inside. Switch between All, New and Existing, and turn on "Hide the rest" to see only what the change creates.

<img src="docs/images/new-only.png" alt="The New view with the rest hidden: two new container apps, three new data services, and the new secrets and images inside the existing Key Vault and registry" width="100%">

### Delivery and outside systems
Below the resource groups, the page shows what sits beside Azure: the organization and project, its repositories, pipelines, service connections and deployment environments, and any system outside Azure. They connect like everything else, so a pipeline shows the registry it pushes to and the app it deploys.

<img src="docs/images/delivery.png" alt="The Azure DevOps section: one project with three repositories, four pipelines, two service connections and a deployment environment, with the new ones outlined" width="100%">

### Name checks
A name close to its limit is noted in amber, such as "31 of 32 characters". A name that breaks a rule is flagged in red, right next to the name.

### Copy the names
Two buttons copy the setup for the environment you're viewing, as a Markdown tree or a plain list:

```text
cloudcity-hotel-sub
├── cloudcity-hotel-edge-rg-prd
│   ├── cloudcity-hotel-afd-prd
│   └── cloudcityhotelwafprd
├── cloudcity-hotel-web-rg-prd
│   ├── cloudcity-hotel-asp-prd
│   ├── cloudcity-hotel-web-app-prd
│   └── cloudcity-hotel-admin-app-prd
…
```

### Any width
Resource groups flow into as many columns as fit: four on a wide screen, one on a phone.

<p align="center"><img src="docs/images/mobile.png" alt="An Atlas Doc on a phone, in one column" width="320"></p>

## Use it

```text
/atlasdocs
```

or just ask: *"Make an atlas doc of the Azure resources for this project"*, *"Show me what the resource names would look like for dev and prod"*, *"Check my Azure names against the naming rules."*

The build step needs Node.js 18 or later. The first run downloads Microsoft's icon set, so it needs network access once.

Install instructions are in the [repository README](../../README.md#install).

## What's in this folder

| Path | What it is |
|---|---|
| `SKILL.md` | The instructions the agent follows. |
| `references/model-schema.md` | The model format, field by field. |
| `assets/atlas-template.html` | The engine that renders every Atlas Doc. |
| `assets/naming-rules.json` | Azure's naming limits for common services. |
| `scripts/build.mjs` | Validates a model, checks its names and builds the doc. |
| `scripts/update-icons.mjs` | Downloads Microsoft's current Azure icon set. |
| `examples/` | The Cloud City Hotel model and the doc built from it. |

## Azure icons

Atlas Docs uses Microsoft's [Azure architecture icons](https://learn.microsoft.com/azure/architecture/icons/). The skill downloads them from Microsoft when it runs and does not include the icon set in this repository. Microsoft permits their use in architecture diagrams and documentation, and asks that they are not altered. The icons are Microsoft's property, and Atlas Docs is not affiliated with or endorsed by Microsoft.
