# C4 primer for Strata Docs

The **C4 model** is a lightweight way to diagram software architecture, created by Simon Brown (see c4model.com, whose content is licensed CC BY 4.0). Its idea is simple: draw software the way an online map works. You start zoomed out with the whole world, then zoom into a country, a city and a street. Each level has a different audience and a different amount of detail, but they all describe the same territory.

C4 is named after its four levels of diagram: **C**ontext, **C**ontainers, **C**omponents and **C**ode.

## The abstractions

C4 uses a small, fixed vocabulary. This is what makes the diagrams consistent between teams.

| Abstraction | What it is | Examples |
|---|---|---|
| **Person** | A human who uses the software. | Customer, admin, support agent |
| **Software system** | The highest-level thing that delivers value. Usually one team owns it. | "Payments", "Photo Platform", a SaaS you depend on |
| **Container** | A separately runnable or deployable unit, or a data store, inside a system. This has nothing to do with Docker. | Web app, API, serverless function, mobile app, database, blob bucket, queue |
| **Component** | A grouping of related code behind an interface, inside one container. | Auth middleware, Orders controller, Billing service class |
| **Code** | Classes, functions and tables. | Usually generated or linked, rarely drawn by hand |

Strata Docs splits C4's *container* into two types, because readers care about the difference: an **app** runs code, and a **store** holds data.

## The four levels

### Level 1: System context
*Audience: everyone, including non-technical people.*
Shows the system being documented as one box, the people who use it, and the other systems it depends on or feeds. It answers: what is this, who uses it, and what does it talk to?

### Level 2: Containers (Strata calls these apps and stores)
*Audience: engineers, architects, operations.*
Zooms into one system to show its apps and data stores and how they communicate, including protocols. It answers: what are the deployable pieces, and how do they fit together?

### Level 3: Components
*Audience: engineers working on that app.*
Zooms into one app to show its main internal building blocks and their responsibilities. It answers: how is this app organized, and where would I make a change?

### Level 4: Code
*Audience: engineers in the code.*
Class diagrams, entity relationships and similar. C4 itself recommends drawing this level only when it adds value. Strata Docs handles it with **links** on components that point to source folders, generated diagrams, runbooks and dashboards.

## Supplementary diagrams

C4 also describes **system landscape** diagrams (many systems across an organization), **dynamic** diagrams (numbered interactions for one scenario) and **deployment** diagrams (how containers map to infrastructure). In a Strata Doc:
- A **landscape** is a model whose Context level holds several internal systems.
- A **dynamic diagram** is a **flow**. It plays step by step, with a numbered badge and an animated dot.
- **Deployment** detail goes in tags (region, cloud, cluster) and in each app's `technology`.

## The rules that keep C4 diagrams good

1. **Every element has a name, a type, a technology where it applies, and a short description.**
2. **Every relationship is a labeled, one-way arrow.** Use a verb phrase ("Sends invoices to"), and add the protocol where it helps.
3. **One diagram, one level of abstraction.** Don't mix components into a context view.
4. **The notation is up to you, but it must be explained.** Strata Docs always shows a legend.
5. **A model, not a drawing.** Each element is defined once and appears in every diagram where it's relevant. Strata Docs does this for you: each object lives in the model once, and its connections are lifted to every level automatically.

## How Strata maps to C4

| C4 | Strata model | In the doc |
|---|---|---|
| Person | `type: "person"` | Person card with a head-and-shoulders icon |
| Software system | `type: "system"` (`external: true` for systems you don't own) | System card. Zoom in if it has children. |
| Container | `type: "app"` or `type: "store"`, with `parent` set to a system | Level 2 diagram |
| Component | `type: "component"`, with `parent` set to an app | Level 3 diagram |
| Code | `links` on components | Links list in the drawer |
| Relationship | `connections[]` | Arrows, with a label and `[technology]` |
| Dynamic diagram | `flows[]` | Flow player |
| System boundary | automatic | Dashed frame labeled `Name [System]` around the inside of a zoomed object |
