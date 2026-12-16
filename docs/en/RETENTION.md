# Data retention

The French version prevails; this translation is to be proofread.

What the application keeps, for how long, and what it deletes by itself. The application applies the periods it is given; it does not choose them. Legal periods are decided with the data protection officer and the archivist, then entered in the "GDPR" screen. At installation, no period is set: nothing is anonymised as long as nobody has decided.

## Principle

The application anonymises rather than deletes: the register keeps the number, the dates, the type and the department, to stay continuous and for statistics; what identifies a person or describes their case is erased. An anonymisation cannot be undone. Only an earlier backup still contains the data, until its own expiry.

## Adjustable periods

| Period | Where to set it | Unit | Default |
| --- | --- | --- | --- |
| Incoming mail, per mail type | "GDPR", "Retention" tab; fields `retention_years` and `retention_ref` of the type | Years | Empty |
| Outgoing mail | Same tab, "General periods"; parameter `retention.outgoing_years` | Years | Empty |
| Log | Parameter `retention.journal_years` | Years | Empty |
| Finished tickets | Parameter `retention.tickets_years` | Years | Empty |
| "To register" queue and rejected files | "Parameters", mail collection; parameter `intake.purge_days` | Days | `31` |
| Duplicate search of the mail collection | Parameter `intake.dedup_days` | Days | `30` |

The reference of a type (`retention_ref`) is used to note the rule that justifies the period, for example the line of the archive retention schedule. The general periods apply to the whole instance, not per entity.

## What the retention job does

It runs once a day. The administrator can also start it in the "GDPR" screen: "Simulate" counts what would be affected without changing anything, "Apply now" asks for a confirmation.

| Data | When | What is erased | What remains |
| --- | --- | --- | --- |
| Incoming mail | Reception date plus the period of its type | Subject, sender, notes, comments, tasks, approval remarks, original email; the files are deleted from disk | Number, dates, type, department, status |
| Outgoing mail | Sent or abandoned, and either its period has passed, or the mail it answers is anonymised | Subject, text, reference, signatory, tracking number, reasons; the final document is deleted from disk | Outgoing number, dates, department, sending mode |
| Log | Past the log period | Lines of the audit log, of the consultation log, of the calls from business applications and of the security alerts (0.10.0) | The more recent lines |
| Ticket | Resolved, closed, rejected or cancelled for longer than the period | Title, texts, context, screenshot, messages | Reference, type, priority, status, dates |
| Contact of the "person" kind | All their mail, incoming and outgoing, is anonymised | Name, contact details, company number | The row, marked |

A draft, an outgoing mail under validation and an open ticket are never touched. A mail type without a period is never anonymised. Each run is recorded in the history of the "GDPR" screen and in the audit log, with numbers, never contents.

## What expires without any setting

| Data | Period |
| --- | --- |
| Session of a person | 8 hours |
| Microsoft sign-in in progress (`auth_pending`) | 10 minutes |
| File of an interrupted upload | 1 hour |
| Confirmation token of a two-step tool | 5 minutes |
| OAuth authorization code | 1 minute |
| OAuth access token, refresh token | 1 hour, 30 days |
| History of webhook deliveries | 30 days |
| Backups kept by `backup.sh` | 30 days |

## Rights of the persons

- Access: on a contact's record, "Export their data" produces a workbook of everything the application keeps about that person; the export is written to the log.
- Rectification: a contact is corrected in the "Contacts" screen; two duplicate records are merged.
- Erasure: it goes through the anonymisation of the person's mail, hence through the periods above. There is no button for the immediate erasure of a person: a retention obligation may oppose it, and the decision belongs to the data protection officer.

The procedure of the administration and the record of processing activities are written in the "GDPR" screen, in French and Dutch.

## Known limits

- No deletion instead of anonymisation.
- The expired log is deleted, not anonymised.
- The author of an anonymised ticket stays linked to their account.
- The local FAQ has no period: it must carry no personal data, and the screen says so.
- No role specific to the data protection officer: they read the "GDPR" screen with the auditor role.
- Backups contain the data as it was on the day of the backup, for thirty days.
