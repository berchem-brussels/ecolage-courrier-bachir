# Courrier

Version 0.11.3 of 17/12/2026. The French version prevails; this translation is to be proofread. Web application for managing the incoming and outgoing mail of two entities, the municipal administration and the CPAS (public social welfare centre). It is built to replace the commercial tool used until now, and to be taken over by another local authority. EUPL-1.2 licence.

This repository is a training exercise. The application runs on an acceptance instance, with fictitious data: it is not in production. What remains to be done before putting it there is in `ETAT.md`.

Nederlands: `docs/nl/README.md` · English: `docs/en/README.md`

## What the application does

- Incoming mail: upload and collection of files, registration, numbering per register and per year, cancellation with a reason.
- Two separated entities, each with its registers, its mail types and its roles; a mail registered in the wrong entity is transferred to the other one.
- Assignment to a department and to an agent, copies, mail trays, taking in charge, comments, tasks, closing and reopening.
- Three confidentiality levels, including the sealed envelope handed over.
- Deadlines per type, public holidays, reminders, escalations, notifications on screen and by email.
- Approval circuits, rules proposing the type and the department.
- Outgoing mail: draft, validation, outgoing number, PDF letter, sending, bulk sending, postal deposit list.
- Search, saved filters, favourites, exports, dashboard, statistics.
- GDPR screen: retention periods applied, export of a person's data, consultation log.
- Microsoft sign-in, documented API, MCP connector for an AI assistant, application tokens and webhooks for business applications.
- Interface in French and Dutch, menu specific to each role (by theme or by journey, with "Find a screen"), user guide with step-by-step journeys and help per screen, defect report from every screen.

## Repository structure

| Folder | Content |
| --- | --- |
| `backend/` | API: Node 20, Express 4, hand-written SQL; `sql.js` database for the mock-up, PostgreSQL 16 for real data |
| `frontend/` | Interface: React 18, Ant Design 5, TypeScript, built by Vite and served by nginx |
| `docs/` | Technical documentation in three languages, functional sheets, security log, deployment log |
| `docker-compose.yml`, `backup.sh`, `verifier-ports.sh` | Deployment, daily backup, port check before installation |
| `.github/workflows/ci.yml` | Suites replayed at every pull request |

## Documentation

The technical documentation is kept in French in `docs/fr/`, in Dutch in `docs/nl/` and in English in `docs/en/`. The French text is the reference.

| Document | Content |
| --- | --- |
| `ARCHITECTURE.md` | Containers, data, server layers, roles, functional domains |
| `REFERENCE.md` | Migrations, tables, routes, MCP tools and parameters, written by the code |
| `INSTALLATION.md` | From an empty server to the first screen |
| `EXPLOITATION.md` | Secrets, update, backup, restore, certificate, PostgreSQL database |
| `MCP.md` | Connector for an AI assistant, integration routes, webhooks |
| `SSO.md` | Microsoft sign-in |
| `SECURITE.md` | Method and status of the security grid |
| `RETENTION.md` | Retention periods and rights of the persons |
| `ACCESSIBILITE.md` | Status and limits |
| `PIEGES.md` | Errors encountered and remedies |
| `CONTRIBUTING.md` | Reusing the application, proposing a change |

In French only: the functional sheets of `docs/fonctionnel/`, the security log `docs/SECURITE.md`, the deployment log `docs/APRES-DEPLOIEMENT.md`, the switch to PostgreSQL `docs/POSTGRESQL.md`, and at the root `ETAT.md`, `CHANGELOG.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `MANIFESTE.md` and the delivery notes of each version.

## Starting in development

```
cd backend && npm ci && npm run dev
cd frontend && npm ci && npm run dev
```

At first launch, the installation screen creates the first administrator. The administrator manages the accounts and their roles; they do not read the content of the mail without a secretariat or register-manager role.

## Tests

| Command | Folder |
| --- | --- |
| `npm test` | `backend/` and `frontend/` |
| `npm run build`, `npm run a11y`, `npm run help:check` | `frontend/` |
| `npm run help:contrast` (demonstration instance) | `frontend/` |
| `npm audit --omit=dev` | `backend/` and `frontend/` |

The counts of each version are in `MANIFESTE.md`. The server suite is replayed on PostgreSQL 16 with `DB_ENGINE=postgres`.

## Installation

See `INSTALLATION.md`. The addresses, ports and folders quoted in this repository are examples: those of a real server never appear in it.
