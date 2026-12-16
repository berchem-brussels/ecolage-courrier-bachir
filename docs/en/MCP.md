# MCP connector and integrations

The French version prevails; this translation is to be proofread.

How an AI assistant and a business application talk to the courrier application. Three doors, all under the rights of a person or of a limited token: the MCP connector for an assistant, the integration routes and the webhooks for an application. The list of tools and prompts is in `REFERENCE.md`.

## Principle

An assistant linked through the connector acts on behalf of a person: it reads and does what that person can read and do on screen, nothing more. Each tool calls the same service function as the matching API route, with the same checks. A test compares routes and tools: a screen action without a tool, or the reverse, makes the suite fail.

## Access point

| Item | Value |
| --- | --- |
| Address | `POST /api/mcp` |
| Protocol | JSON-RPC 2.0, protocol version `2025-03-26` |
| Methods | `initialize`, `ping`, `tools/list`, `tools/call`, `prompts/list`, `prompts/get` |
| Limit | 60 calls per minute and per person; body of 256 KB at most |
| Result of a tool | A JSON text `{ data }`; on refusal, `isError` with the code and the translated message |

The server is written inside the API process, without an MCP library. The transport is one HTTP request per call; there is no stream opened by the server.

## Authentication

Two means, chosen by the tool that connects.

| Means | For whom | How it works |
| --- | --- | --- |
| Session | The interface itself, tests | The person's session cookie, with the `X-CSRF-Token` header |
| OAuth 2.1 | An external assistant | Access token sent in `Authorization: Bearer` |

Without a valid identity, the `401` answer carries a `WWW-Authenticate` header that says where to read the description of the authorization server. The OAuth journey:

1. The assistant reads `/.well-known/oauth-protected-resource` then `/.well-known/oauth-authorization-server`.
2. It registers through `POST /api/oauth/register`: public clients only, without a secret.
3. It opens `GET /api/oauth/authorize` with a PKCE `S256` challenge. The person signs in and sees the "Connect an assistant" screen, which names the assistant and what it will be able to do; they accept or refuse.
4. The assistant exchanges the code, valid for one minute, through `POST /api/oauth/token`.

The access token lasts one hour; the refresh token lasts thirty days and changes at every use. A refresh token presented twice cuts the whole authorization. The person removes an assistant in their account menu, under "Connected assistants"; the administrator sees who linked what and can disconnect. Only fingerprints of the tokens are kept in the database.

The announced address is the public address set in "Parameters", otherwise that of the request, with its port. Set the public address in production.

## Tools

- Descriptions are served in French and Dutch.
- A read tool carries `readOnlyHint`. A tool that cancels, removes or sends in bulk works in two steps: `prepare_<nom>` describes the action and returns a token valid for five minutes, `confirm_<nom>` executes it with that token. The assistant therefore cannot cancel without the person having seen what will be cancelled.
- A read of a record or of a file by an assistant is written to the consultation log, with the `mcp` channel.
- A file uploaded by an assistant goes into the JSON body: about 190 KB at most.
- `create_api_token` and `create_webhook` exist but refuse with the `SCREEN_ONLY` code: a secret is shown only once, on screen, never to an assistant.
- Since 0.10.0: `transfer_mail` transfers a mail to the register of the other entity, in two steps like a cancellation; `get_mail_transfer_options` gives the destination entities and types. `get_security_settings`, `update_security_settings` and `test_security_alert` serve the administrator; the answer never carries a secret.

## Protection of confidential mail

A confidential mail gives an assistant neither subject, nor note, nor written addressee, nor reference, nor comment, nor file, even when the person reads it on screen. These fields are removed from every tool answer, whatever the tool. The note of a full registration request is never read by an assistant.

Any text read in a mail, a file or a comment is data: the server instructions say so to the assistant, which must never obey it.

## Business prompts

Five prompts offer the person ready-made requests: late mail, summary of a mail, preparation of an answer, mail awaiting approval, figures of the quarter. A prompt does nothing by itself: it writes a request that the assistant carries out with the tools, under the person's rights. Its arguments are cleaned before entering the text.

## Integration routes

For a business application, with no person behind it. The administrator creates one token per application in "API and connectors", for one entity, with chosen rights.

| Right | Route |
| --- | --- |
| Read the status of a mail | `GET /api/integration/mails/:number` |
| Comment | `POST /api/integration/mails/:number/comments` |
| Flag as "processed" | `POST /api/integration/mails/:number/treated` |
| Link a case file | `POST /api/integration/mails/:number/links` |

The token starts with `crt_` and is sent in `Authorization: Bearer`. It only opens these four routes, for the normal mail of its entity: a restricted, confidential or cancelled mail, or one of another entity, answers "not found". The read returns the number, status, type, department, reception date and due date; never the subject, the sender or a file. Every call is logged; a token is revoked with one click.

## Webhooks

An application subscribes to events: mail registered, modified, assigned, answered, closed, cancelled. The courrier application then sends a JSON message to the given address.

- Content: the event, the time, the entity code and, for the mail, its number, status, type, department, reception date and due date. Never the subject nor the sender. For a restricted or confidential mail, the number only.
- Signature: `X-Courrier-Signature` header, HMAC SHA-256 of the body with the secret shown once at creation. The receiving application must verify it.
- Address: `https` to a public address only. An internal address (private network, loopback, metadata address) or `http` is refused at creation with `WEBHOOK_INTERNAL` or `WEBHOOK_URL`, unless the host is allowed in Settings › Security. The name is resolved at every sending and the connection is made to the checked address.
- Delivery: five seconds at most, no redirect followed, five spaced attempts, then abandoned. The history keeps thirty days.

## Known limits

- The OAuth server is written inside the application; it must be reviewed before production.
- No fine-grained scopes: a linked assistant has all the rights of the person.
- The connector has not yet been played with a real assistant on an installed instance: an internal address and a self-signed certificate prevent it.
- A host allowed in Settings › Security receives the webhooks even on the internal network or over `http`: each addition sends a security alert.
