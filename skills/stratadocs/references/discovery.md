# Discovering a system for a Strata Doc

## From a codebase

Work outside-in and build up the model as you go.

| Look at | To find |
|---|---|
| README, `/docs`, ADRs | The system's purpose, users and names people actually use |
| IaC: Terraform, Bicep, ARM, CloudFormation, Pulumi, CDK | Apps (compute resources) and stores (databases, buckets, queues, caches), plus regions for tags |
| `docker-compose.yml`, Helm charts, k8s manifests, Procfiles | Each runnable app, and the stores it depends on |
| CI/CD pipelines | Which folders deploy separately. Each one is an app. |
| Package manifests (`package.json`, `.csproj`, `go.mod`, `pyproject.toml`) | Technology for each app, and client SDKs that reveal stores and external systems |
| Config samples (`appsettings.json`, `.env.example`) | Connection strings and URLs. These are connections, and outside hosts are external systems. Never copy secrets into the model. |
| HTTP routes, controllers, gRPC protos, GraphQL schemas | Components, and the connections people or other apps use |
| Queue and topic names, event classes | Asynchronous connections. Model the queue as a store, or use `via`. |
| Auth setup (OIDC, SAML, API keys) | The identity provider as an external system, and roles as people |
| CODEOWNERS, team docs | `owner` values and team tags |

Rules of thumb:
- One deployable unit is one `app`. A monorepo with three deploy targets has three apps.
- Shared libraries are components inside the app that owns them, or are left out. They are not apps.
- If an outside service only matters to one component, connect it from that component. It still shows correctly at every higher level.

## Interview checklist

Ask in small batches, and make reasonable assumptions in the meantime.

1. **Purpose.** In one sentence, what does the system do, and for whom?
2. **People.** Who uses it, and which roles behave differently?
3. **Neighbors.** Which systems does it call, and which call it? Which of those does your team own?
4. **Pieces.** What gets deployed? List every web app, API, worker, function, scheduled job and mobile app.
5. **Data.** Where does data live? Databases, buckets, queues, caches, search, analytics.
6. **Links.** For each pair that talks: who calls whom, what for, and over what protocol?
7. **Inside the important apps.** What are the three to six main modules in each?
8. **Flows.** Which two to four journeys should a newcomer understand first?
9. **Status.** Is anything being built, migrated or retired?
10. **Tags.** How should readers slice the doc? By team, exposure, data sensitivity, cost or cloud?
11. **Links out.** Repos, runbooks, dashboards and ADRs for the main pieces.

## Choosing flows

Good flows:
- Cross at least two apps or systems, which is where confusion lives.
- Are told as a story in 3 to 9 steps, with one plain sentence per step.
- Include the response path with `reverse: true` when the round trip matters.
- Cover a happy path, plus one failure or asynchronous path, such as a retry, dead-letter queue or nightly job.
