# Adding a skill

Each skill is a self-contained folder under `skills/`. An agent that has the folder has everything it needs to do the job.

## 1. Copy the template

```bash
cp -r templates/skill-template skills/<skill-name>
```

Use a short, lowercase name with no spaces. The folder name, the `name:` in `SKILL.md`, and the slash command (`/<skill-name>`) must all match.

## 2. Write `SKILL.md`

This is the file the agent follows.

- **Frontmatter.** `name` and `description` are required. The description is the only part an agent sees before it decides to load the skill, so say what the skill does and list the requests that should trigger it.
- **Body.** Write it for an agent that has never heard of your tool or domain. Give steps in order, say what to produce, and say how to check the result.
- **Keep it lean.** Move long detail into `references/` and point to it, so the agent reads it only when it needs it. Aim for a `SKILL.md` under about 500 lines.
- **Ship the hard parts.** If the output must look or behave a particular way every time, put a tested template in `assets/` and a script in `scripts/`. Don't rely on the agent rewriting it from a description.
- **No secrets, no machine-specific paths.** Refer to files relative to the skill folder.

## 3. Write `README.md`

The README is for people browsing the repo: what the skill is, what it does, what it's for, how to invoke and install it, and pictures of the output. Put images in `skills/<skill-name>/docs/images/`. Follow the house style: dark backgrounds, thin uppercase headings with wide letter spacing, and a blue accent (`#4a9ad8`).

## 4. Register it

- Add a row to the **Skills** table in the root [`README.md`](README.md).
- Add an entry to [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json):

```json
{
  "name": "<skill-name>",
  "description": "One line.",
  "source": "./",
  "strict": false,
  "skills": ["./skills/<skill-name>"]
}
```

## 5. Test it

Install it locally (`cp -r skills/<skill-name> ~/.claude/skills/`), start a fresh agent session, and ask for the skill's output the way a user would, both with `/<skill-name>` and in plain words. Check that the skill loads, follows its steps, and produces the right result without any extra help from you.
