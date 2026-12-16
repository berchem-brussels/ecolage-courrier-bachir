# Reusing and contributing

The French version prevails; this translation is to be proofread.

The application is published under the EUPL-1.2 licence (`LICENCE` file). Another local authority may install it as it is, adapt it and redistribute its changes under the same licence. This document says how to take it over and which rules a contribution must follow.

## Reusing the application

Nothing in the code is specific to one administration. What varies from one instance to another is data or a parameter.

| What varies | Where |
| --- | --- |
| Name of the application and of the administration, colours, time zone | `backend/config/instance.defaut.json`, then "Parameters" |
| Entities and registers of a new database | `backend/config/registres.defaut.json`, then "Entities and registers" |
| Departments, mail types, test contacts | `backend/instance/atelier.exemple.json` gives the shape of a data set; the file of a real instance is never committed to the repository |
| Address, ports, secrets | `.env` file of the server |

Installation is described in `INSTALLATION.md`. The configuration file that an instance exports ("Parameters", "Configuration" card) can be imported into another one: this is the way to go from acceptance to production without entering everything again.

## Development workstation

1. Node 20 or later; npm 10.
2. `cd backend && npm ci && npm run dev`: the API starts on port `3001`, with a local `sql.js` database and ephemeral secrets.
3. `cd frontend && npm ci && npm run dev`: the development interface relays `/api/` to the API.
4. At first launch, the installation screen creates the first administrator.

For a demonstration instance with fictitious data and a ready-made account: `npm run help:demo` in `frontend/`.

## Rules of a contribution

They come from the standard for municipal applications and apply to any change, even of a single line.

| Subject | Rule |
| --- | --- |
| Building blocks | Express 4, React 18, Ant Design 5, TypeScript 5, PostgreSQL 16. No new dependency, no change of major version, without the written agreement of the person responsible for the application |
| Data | Hand-written SQL, bound parameters, no ORM. Every schema change is a numbered migration, without data loss |
| Routes | Every write route has its schema, its role check, its ownership check and its line in the audit log, without mail content |
| API and MCP | What the screen allows can be done through the API and through an MCP tool, under the same rights, by the same service function |
| Languages | Every text served exists in French and in Dutch |
| Help | Every screen has its help sheet; every field has its explanation; `npm run help:audit` compares each sheet with the real screen |
| Portability | No name, address, domain, colour or threshold specific to one administration in the code |
| Secrets | No secret, no real server address, no real data in the repository, the tests, the screenshots or the documents |
| Security | A check is never removed to make a test pass. A new security test comes with the proof that it fails without the check |

## Before proposing a change

| Check | Command |
| --- | --- |
| Server suite | `npm test` in `backend/` |
| Screen suite | `npm test` in `frontend/` |
| Build and accessibility | `npm run build` and `npm run a11y` in `frontend/` |
| Production dependencies | `npm audit --omit=dev` in both folders |
| Reference | `npm run docs:reference` in `backend/`, if a route, a tool, a table or a parameter has changed |

The version number is the same in `backend/package.json` and `frontend/package.json`, and it changes at every delivered change. `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md` and `MANIFESTE.md` are updated together with the code.

## Pull request

1. One branch per version, named `version/vX.Y.Z`.
2. The pull request triggers the suites on GitHub Actions (`.github/workflows/ci.yml`) and the CodeQL analysis.
3. The main branch is protected: the merge waits until the `tests` job is green. A new CodeQL alert is fixed before the merge, or in a following version that replaces it.
4. After the merge: tag `vX.Y.Z` and release with the archive, whose SHA-256 fingerprint is re-read.

Dependabot pull requests that change a major version are not merged without agreement.

## Reporting a defect

A functional defect is reported through an issue of the repository, without real data or a screenshot of a mail. A security defect is not described in public: first warn the IT department that maintains the repository.
