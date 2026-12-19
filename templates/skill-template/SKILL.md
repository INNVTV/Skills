---
name: skill-name
description: One sentence on what this skill does, then "Use when ..." listing the phrases and situations that should trigger it. This is what an agent reads to decide whether to load the skill, so be specific.
---

# Skill Name

One paragraph: what this skill produces and why it exists.

## What you produce

- The deliverable, its format, and where it goes by default.

## Workflow

### 1. Understand the request
What to find out or infer before starting. Prefer discovering facts from files over asking.

### 2. Do the work
Concrete, ordered steps. Point to files in this folder instead of repeating them:
- `references/...` for detail the agent reads only when needed
- `assets/...` for templates the agent copies
- `scripts/...` for tools the agent runs

### 3. Verify
How the agent checks its own output before handing it over.

### 4. Deliver
What to hand back, and what to tell the user.

## Reference files

- `references/example.md` covers when to read it.
