<p align="center">
  <img src="assets/header-light.png#gh-light-mode-only" alt="INNVTV Skills" width="520">
  <img src="assets/header-dark.png#gh-dark-mode-only" alt="INNVTV Skills" width="520">
</p>

<p align="center">
  <b>A library of reusable skills for AI agents.</b><br>
  Each skill packages instructions, templates and tools so that any capable agent can do a specialized job the same way every time.
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/stratadocs/"><img src="skills/stratadocs/docs/images/hero.png" alt="A Strata Doc in dark and light themes" width="100%"></a>
      <h3><a href="skills/stratadocs/">Strata Docs</a></h3>
      <p><code>/stratadocs</code></p>
      <p>Interactive, zoomable architecture documents built on the <b>C4 model</b>, in one HTML file. Zoom from system context into apps and stores, then components, then code. Hover to focus on what connects, play flows step by step with reads and writes shown apart, switch on overlays by team or data sensitivity, search, and share a link to any level. Light and dark themes, works offline.</p>
    </td>
    <td width="50%" valign="top">
      <a href="skills/atlasdocs/"><img src="skills/atlasdocs/docs/images/hero.png" alt="An Atlas Doc in dark and light themes" width="100%"></a>
      <h3><a href="skills/atlasdocs/">Atlas Docs</a></h3>
      <p><code>/atlasdocs</code></p>
      <p>A one-page map of an Azure setup, in one HTML file. Every resource group and every resource by its full name with its official Azure icon, what each one connects to, and every name checked against Azure's rules. Follows your naming convention, switches between environments, marks what a change adds to what already exists, and copies the lot as a tree or a list.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/schemadocs/"><img src="skills/schemadocs/docs/images/hero.png" alt="A Schema Doc in dark and light themes" width="100%"></a>
    </td>
    <td width="50%" valign="top">
      <h3><a href="skills/schemadocs/">Schema Docs</a></h3>
      <p><code>/schemadocs</code></p>
      <p>The exact tables and endpoints a feature adds, in two plain black and white pages. New tables are drawn with every column, key and rule. New routes say what they do, who calls them and who may. What already exists stays in gray beside them, so the change stands out. Checks that the tables and routes agree. Light and dark themes, and prints cleanly.</p>
    </td>
  </tr>
</table>

---

## What's a skill?

A **skill** is a folder that teaches an agent how to do one job well. It holds:

| File | Purpose |
|---|---|
| `SKILL.md` | The instructions the agent follows. A short frontmatter block (`name`, `description`) tells the agent when to use the skill. |
| `references/` | Detail the agent reads only when it needs it, such as specs, schemas and primers. |
| `assets/` | Templates and files the agent copies into its output. |
| `scripts/` | Tools the agent runs, such as builders and validators. |
| `README.md` | Documentation for people: what it is, what it does, and how it looks. |

Because everything the skill needs is inside its folder, it travels: install it in Claude Code, upload it to the Claude apps, or point any other agent at its `SKILL.md`.

## Skills

| Skill | Invoke | What it does |
|---|---|---|
| [**Strata Docs**](skills/stratadocs/) | `/stratadocs` | Builds interactive, zoomable architecture documents as one HTML file, based on the C4 model: four levels from context to code, hover focus, playable flows that show reads and writes apart, tag overlays, search and deep links. |
| [**Atlas Docs**](skills/atlasdocs/) | `/atlasdocs` | Maps an Azure resource setup on one HTML page: every resource group, each resource's full name with its official Azure icon, and what it connects to, with names checked against Azure's rules. Also shows what is inside each resource, what a change adds, and the pipelines that deploy it. |
| [**Schema Docs**](skills/schemadocs/) | `/schemadocs` | Shows the exact tables and endpoints a feature adds, in black, beside the ones that already exist, in gray: every column, key and rule, and every route with what it does and who may call it. |

## Install

### Claude Code, one skill

```bash
git clone https://github.com/INNVTV/Skills.git
cp -r Skills/skills/<skill-name> ~/.claude/skills/        # personal: available in every project
cp -r Skills/skills/<skill-name> .claude/skills/          # project: shared with your team via git
```

On Windows (PowerShell): `Copy-Item -Recurse Skills\skills\<skill-name> $HOME\.claude\skills\`

Then type `/<skill-name>`, or just ask for what the skill makes.

### Claude Code, the whole library as a marketplace

```text
/plugin marketplace add INNVTV/Skills
/plugin install <skill-name>@innvtv-skills
```

### Claude apps

Zip a skill's folder and upload it under **Settings → Capabilities → Skills**.

### Other agents

Copy the skill's folder into the agent's skills directory if it supports the `SKILL.md` format. Otherwise, add a line to its instructions file, such as `AGENTS.md`: *"When asked for X, follow `path/to/skill/SKILL.md`."*

## Repository layout

```text
.
├── README.md                     You are here
├── CONTRIBUTING.md               How to add a skill
├── .claude-plugin/
│   └── marketplace.json          Lists the skills for Claude Code's plugin marketplace
├── assets/                       Shared images for the READMEs
├── templates/
│   └── skill-template/           Starter SKILL.md and README.md for new skills
└── skills/
    ├── stratadocs/               One folder per skill
    ├── atlasdocs/
    └── schemadocs/
```

## Adding a skill

```bash
cp -r templates/skill-template skills/<skill-name>
```

Then fill in `SKILL.md` and `README.md`, add a row to the table above, and register the skill in `.claude-plugin/marketplace.json`. See [CONTRIBUTING.md](CONTRIBUTING.md) for the details.

---

<p align="center"><sub>INNVTV · Innovative Cloud Solutions · <a href="https://innvtv.com">innvtv.com</a></sub></p>
