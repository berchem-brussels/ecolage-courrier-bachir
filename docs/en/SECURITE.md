# Security

The French version prevails; this translation is to be proofread.

How the security of the application is checked, and where to read the result. The complete log, version by version, with the proof of each check, is in `docs/SECURITE.md`, in French. This document gives the method and the status at the last complete review.

## Method

The security grid of the standard has 53 lines in eleven families. Each line names a flaw to exclude, the rule that excludes it and the check that proves it.

- A check is an automatic test whenever possible. It runs at every `npm test`, on the workstation and on GitHub Actions.
- A security test must fail when the check it covers is removed. This proof is played when the test is created by `docs/essais/preuves-echec.mjs`, which neutralises the check in the real code, runs the suite, then restores the file.
- What can only be seen by listening to the server (headers, hidden files, cookie, redirect) is checked on the installed instance, by `frontend/help-capture/recette-v093.mjs` and `frontend/help-capture/recette-v0100.mjs`.
- A check that did not run is written "not played", never "compliant".
- Three checks never stay unplayed: secrets committed to the repository, server-side access control, access to someone else's object.
- GitHub analyses every pull request with CodeQL and follows the dependencies with Dependabot. A new CodeQL alert is fixed before the merge.

## Where the checks are

| Subject | File |
| --- | --- |
| Session, CSRF, headers, errors, SQL without interpolation | `backend/tests/securite.test.js` |
| Public repository without secret, without real address | `backend/tests/depot.test.js`, `backend/tests/portabilite.test.js` |
| Separation of entities, rights per role | `backend/tests/courrier.test.js`, `backend/tests/attribution.test.js`, `backend/tests/traitement.test.js` |
| Confidentiality, protection of the assistant | `backend/tests/confidentialite.test.js` |
| Uploaded files: real type, size, path | `backend/tests/pieces.test.js`, `backend/tests/defense-e100.test.js` |
| Microsoft sign-in | `backend/tests/sso.test.js` |
| Parity of the API and the MCP tools, two-step confirmation | `backend/tests/mcp.test.js` |
| Tokens, webhooks, OAuth of the connector | `backend/tests/connecteurs.test.js` |
| Closed schemas, exposure of answers, connector limit, image build | `backend/tests/grille.test.js` |
| Mounted routes equal to the written reference | `backend/tests/documentation.test.js` |
| Access to someone else's object, route by route | `backend/tests/idor.test.js` |
| Security alerts, restricted webhooks, transfer between entities | `backend/tests/transfert-securite.test.js` |

## Status at the complete review

The grid was replayed in full for version 0.9.3. The detail of each line is in `docs/SECURITE.md`.

| Result | Lines |
| --- | --- |
| Compliant | 46, of which 7 with a reservation |
| Recorded deviation | 3 |
| Rule in place, check not played | 1 |
| Not played | 1 |
| Not applicable | 2 |

Since version 0.10.0, five reservations or deviations are lifted: SSRF of the webhooks, security alerts, generated test of access to someone else's object, test of the algorithm of the identity token, alerts on development tools (full audit at 0 in both folders). The count becomes 48 compliant, of which 4 with a reservation, and 1 recorded deviation (dependencies outside the list).

## What remains open

These points are gathered in a numbered deviation (`ECARTS-CDC.md`, E115) and are dealt with before going to production. The first four are closed since version 0.10.0.

1. Closed in 0.10.0: a webhook only leaves over `https` to a public address; the address is checked at creation and at every sending, after the name is resolved. An exception is set per host, in Settings › Security.
2. Closed in 0.10.0: an alert leaves by email on a burst of refused sign-ins, an administrator right granted, a sign-in, collection or security setting changed, a token or webhook created.
3. Closed in 0.10.0: `backend/tests/idor.test.js` goes through every route with an identifier and checks that a person of another entity reads and changes nothing.
4. Closed in 0.10.0: an identity token without signature, signed by HMAC with the public key, or whose published key is not RSA, is refused by a test of its own.
5. No AI assistant has yet been linked to an instance: the set of crafted texts has not been played.
6. The restore of a backup is written, not yet played.
7. The code review by the person responsible for the application remains to be done, first for the OAuth server and the configuration import.
8. The HSTS header waits for a recognised certificate; two-factor authentication waits for the Microsoft sign-in.

## Reporting a flaw

A flaw is not described in a public issue. Warn the IT department that maintains the repository; the fix comes out in a new version, with its test and its proof of failure.
