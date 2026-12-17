/** Un schéma par corps ou requête (patron SAGA schemas.js). Sert aussi au contrat OpenAPI. */
const { T, obj } = require('./validation');

const DEADLINE_FIELDS = {
  deadline_days: { type: ['integer', 'null'], minimum: 1, maximum: 3650 }, deadline_kind: T.en('calendrier', 'ouvrable'),
  legal_ref: T.str(300), ack_required: T.bool(),
};

const listQuery = (extra = {}) => obj({
  limit: { ...T.int(1, 200), default: 50 },
  offset: { ...T.int(0), default: 0 },
  q: T.str(100),
  ...extra,
});

/** Rôles par entité : au plus un rôle par entité (CDC CE-001). */
const ENTITY_ROLES = {
  type: 'array', maxItems: 20,
  items: obj({
    entity_id: T.int(1), role: T.en('agent', 'chef_service', 'secretariat', 'gestionnaire', 'auditeur'),
    // Services de l'agent ou du responsable dans cette entité ; absent : les services déjà rattachés sont conservés.
    service_ids: { type: 'array', items: T.int(1), maxItems: 50, uniqueItems: true },
  }, ['entity_id', 'role']),
};

module.exports = {
  login: obj({ email: T.reqStr(200), password: T.reqStr(200) }, ['email', 'password']),
  installation: obj({
    email: T.email(), first_name: T.reqStr(100), last_name: T.reqStr(100),
    password: { type: 'string', minLength: 12, maxLength: 200 },
  }, ['email', 'first_name', 'last_name', 'password']),
  changePassword: obj({ current_password: T.reqStr(200), new_password: { type: 'string', minLength: 12, maxLength: 200 } }, ['current_password', 'new_password']),
  preferences: obj({ preferred_lang: T.en('fr', 'nl'), ui_mode: T.en('simple', 'complet'), theme: T.en('clair', 'sombre'), ui_menu_view: T.en('themes', 'journey'), notify_email: T.en('aucune', 'immediate', 'quotidien') }),

  // Connexion Microsoft (standard v3.3, section 8.6) : le secret n'est jamais renvoyé, l'adresse publique est en HTTPS.
  authSettings: obj({
    mode: T.en('local', 'sso', 'sso_optional'),
    tenant: T.str(100), client_id: T.str(100), client_secret: { type: 'string', maxLength: 500 },
    public_url: { type: 'string', maxLength: 300, pattern: '^(https://[^\\s/]+(/[^\\s]*)?)?$' },
    domains: T.str(500),
  }),
  authTest: obj({ tenant: T.str(100) }),

  ticketList: listQuery({
    status: T.en('new', 'in_progress', 'waiting_requester', 'resolved', 'rejected', 'cancelled', 'closed'),
    type: T.en('incident', 'bug', 'question', 'wish'), queue: T.en('business', 'it'),
    open_only: { type: 'boolean' }, mine: { type: 'boolean' },
  }),
  ticketCreate: obj({
    type: T.en('incident', 'bug', 'question', 'wish'), title: T.reqStr(200),
    description: T.text(8000), expected: T.text(4000), actual: T.text(4000),
    impact: T.en('person', 'service', 'organisation'), urgency: T.en('blocking', 'annoying', 'comfort'),
    entity_id: T.int(1), screen: T.str(200), context: { type: 'object' }, screenshot: { type: 'string', maxLength: 2900000 },
  }, ['type', 'title']),
  ticketUpdate: obj({
    title: T.reqStr(200), description: T.text(8000), expected: T.text(4000), actual: T.text(4000),
    assignee_id: { type: ['integer', 'null'], minimum: 1 }, impact: T.en('person', 'service', 'organisation'),
    urgency: T.en('blocking', 'annoying', 'comfort'), priority: T.en('P1', 'P2', 'P3', 'P4'),
    wish_status: T.en('study', 'planned', 'delivered', 'refused'), fixed_version: T.str(30),
    queue: T.en('business', 'it'), reason: T.str(2000),
  }),
  ticketStatus: obj({ to: T.en('in_progress', 'waiting_requester', 'resolved', 'rejected', 'cancelled', 'closed', 'reopen'), reason: T.str(4000) }, ['to']),
  ticketMessage: obj({ body: T.reqStr(8000), is_internal: { type: 'boolean' } }, ['body']),
  // Réglages des tickets : délais en heures [prise en charge, résolution] par priorité, rôles de chaque file (codes de rôle, au moins un).
  ticketSettings: (() => {
    const hours = { type: 'array', minItems: 2, maxItems: 2, items: T.int(1, 8760) };
    const roles = { type: 'array', minItems: 1, maxItems: 6, uniqueItems: true, items: T.en('admin', 'agent', 'chef_service', 'secretariat', 'gestionnaire', 'auditeur') };
    return obj({ sla: obj({ P1: hours, P2: hours, P3: hours, P4: hours }, ['P1', 'P2', 'P3', 'P4']), reopen_days: T.int(1, 90), business_roles: roles, it_roles: roles });
  })(),

  faqList: listQuery({ topic_id: { type: 'string', maxLength: 60, pattern: '^[a-z-]+$' } }),
  faqCreate: obj({ topic_id: { type: 'string', maxLength: 60, pattern: '^[a-z-]*$' }, question_fr: T.reqStr(300), question_nl: T.reqStr(300), answer_fr: T.reqStr(4000), answer_nl: T.reqStr(4000) }, ['question_fr', 'question_nl', 'answer_fr', 'answer_nl']),
  faqUpdate: obj({ topic_id: { type: 'string', maxLength: 60, pattern: '^[a-z-]*$' }, question_fr: T.reqStr(300), question_nl: T.reqStr(300), answer_fr: T.reqStr(4000), answer_nl: T.reqStr(4000), is_active: { type: 'integer', enum: [0, 1] } }),

  entityList: listQuery({ is_active: { type: 'integer', enum: [0, 1] } }),
  entityCreate: obj({ code: { type: 'string', pattern: '^[A-Z0-9-]{1,20}$' }, name_fr: T.reqStr(200), name_nl: T.reqStr(200) }, ['code', 'name_fr', 'name_nl']),
  entityUpdate: obj({ name_fr: T.reqStr(200), name_nl: T.reqStr(200), contact: T.str(300), is_active: { type: 'integer', enum: [0, 1] } }),

  registerList: listQuery({ entity_id: T.int(1), direction: T.en('entree', 'depart') }),
  registerCreate: obj({ entity_id: T.int(1), direction: T.en('entree', 'depart'), prefix: { type: 'string', pattern: '^[A-Z0-9-]{1,20}$' }, digits: T.int(3, 9) }, ['entity_id', 'direction', 'prefix']),
  registerUpdate: obj({ prefix: { type: 'string', pattern: '^[A-Z0-9-]{1,20}$' }, digits: T.int(3, 9), is_active: { type: 'integer', enum: [0, 1] } }),

  serviceList: listQuery({ entity_id: T.int(1), is_active: { type: 'integer', enum: [0, 1] } }),
  serviceCreate: obj({
    name_fr: T.reqStr(200), name_nl: T.str(200), nl_to_validate: T.bool(), parent_id: { type: ['integer', 'null'], minimum: 1 }, contact: T.str(300),
    entity_ids: { type: 'array', items: T.int(1), minItems: 1, maxItems: 20 },
  }, ['name_fr', 'entity_ids']),
  serviceUpdate: obj({
    name_fr: T.reqStr(200), name_nl: T.str(200), nl_to_validate: T.bool(), parent_id: { type: ['integer', 'null'], minimum: 1 }, contact: T.str(300),
    entity_ids: { type: 'array', items: T.int(1), minItems: 1, maxItems: 20 },
  }),

  typeList: listQuery({ entity_id: T.int(1), is_active: { type: 'integer', enum: [0, 1] } }),
  // Délai de réponse (CE-074) : jours calendrier ou ouvrables, avec sa référence légale ; accusé de réception (CE-090).
  typeCreate: obj({ entity_id: T.int(1), label_fr: T.reqStr(200), label_nl: T.str(200), nl_to_validate: T.bool(), ...DEADLINE_FIELDS }, ['entity_id', 'label_fr']),
  typeUpdate: obj({ label_fr: T.reqStr(200), label_nl: T.str(200), nl_to_validate: T.bool(), ...DEADLINE_FIELDS }),
  holidayList: obj({ entity_id: T.int(1), year: T.int(2000, 2999) }, ['entity_id']),
  holidayCreate: obj({ entity_id: T.int(1), day: T.date(), label_fr: T.reqStr(200), label_nl: T.str(200), kind: T.en('ferie', 'fermeture') }, ['entity_id', 'day', 'label_fr']),
  deadlineSettingsGet: obj({ entity_id: T.int(1) }, ['entity_id']),
  deadlineSettingsUpdate: obj({ reminder_days: T.int(0, 60), escalation_days: T.int(0, 60), escalation2_days: T.int(0, 120), rollover: T.bool() }),
  mailDue: obj({ due_date: T.date(), reason: T.reqStr(500) }, ['due_date', 'reason']),

  contactList: listQuery({ is_active: { type: 'integer', enum: [0, 1] }, kind: T.en('personne', 'organisation') }),
  contactCreate: obj({
    kind: T.en('personne', 'organisation'), name: T.reqStr(200), first_name: T.str(100), organisation: T.str(200),
    email: { type: ['string', 'null'], maxLength: 200, anyOf: [{ format: 'email' }, { maxLength: 0 }, { type: 'null' }] },
    phone: T.str(50), street: T.str(200), postal_code: T.str(20), city: T.str(100), country: T.str(100),
    lang: T.en('fr', 'nl', 'autre'), company_number: T.str(20), organisation_id: { type: ['integer', 'null'], minimum: 1 },
  }, ['kind', 'name']),
  contactUpdate: obj({
    kind: T.en('personne', 'organisation'), name: T.reqStr(200), first_name: T.str(100), organisation: T.str(200),
    email: { type: ['string', 'null'], maxLength: 200, anyOf: [{ format: 'email' }, { maxLength: 0 }, { type: 'null' }] },
    phone: T.str(50), street: T.str(200), postal_code: T.str(20), city: T.str(100), country: T.str(100),
    lang: T.en('fr', 'nl', 'autre'), company_number: T.str(20), organisation_id: { type: ['integer', 'null'], minimum: 1 },
  }),
  contactMerge: obj({ into_id: T.int(1), reason: T.reqStr(500) }, ['into_id', 'reason']),
  // Version 0.6.7 : traitement en lot (CE-154), favoris et filtres enregistrés (CE-155), écran RGPD (CG-014).
  mailBatch: obj({
    action: T.en('attribute', 'take', 'close'),
    ids: { type: 'array', items: T.int(1), minItems: 1, maxItems: 100, uniqueItems: true },
    service_id: T.int(1), reason: T.str(500), close_reason_id: T.int(1), note: T.str(1000),
  }, ['action', 'ids']),
  mailFavorite: obj({ favorite: T.bool() }, ['favorite']),
  savedFilterList: obj({ screen: T.en('registre', 'bannettes', 'sortant') }),
  savedFilterCreate: obj({ screen: T.en('registre', 'bannettes', 'sortant'), name: T.reqStr(80), query: { type: 'string', maxLength: 1000 } }, ['screen', 'name', 'query']),
  gdprTexts: obj({
    register_fr: T.text(20000), register_nl: T.text(20000), rights_fr: T.text(20000), rights_nl: T.text(20000),
    dpo_contact: T.str(500), aipd_status: T.en('a_faire', 'en_cours', 'validee'), aipd_ref: T.str(500),
    // 0.9.0 : durées générales de conservation en années (courrier sortant, journal, tickets) ; null pour ne rien fixer.
    retention_outgoing_years: { type: ['integer', 'null'], minimum: 1, maximum: 100 }, retention_journal_years: { type: ['integer', 'null'], minimum: 1, maximum: 100 },
    retention_tickets_years: { type: ['integer', 'null'], minimum: 1, maximum: 100 },
  }),
  // Version 0.7.0, étape 14 : circuits de visa (CE-064, CE-065), règles de proposition (CE-047).
  circuitList: obj({ entity_id: T.int(1), is_active: { type: 'integer', enum: [0, 1] } }),
  circuitCreate: obj({ entity_id: T.int(1), name_fr: T.reqStr(120), name_nl: T.str(120), type_id: T.int(1), service_id: T.int(1),
    steps: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'object', additionalProperties: false, required: ['kind', 'actor', 'label_fr'],
      properties: { kind: { type: 'string', enum: ['visa', 'connaissance', 'validation'] }, actor: { type: 'string', enum: ['user', 'secretariat', 'chef_service'] }, actor_user_id: { type: 'integer', minimum: 1 }, label_fr: { type: 'string', minLength: 1, maxLength: 120 }, label_nl: { type: 'string', maxLength: 120 } } } } }, ['entity_id', 'name_fr', 'steps']),
  circuitUpdate: obj({ name_fr: T.reqStr(120), name_nl: T.str(120), type_id: { type: ['integer', 'null'], minimum: 1 }, service_id: { type: ['integer', 'null'], minimum: 1 },
    steps: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'object', additionalProperties: false, required: ['kind', 'actor', 'label_fr'],
      properties: { kind: { type: 'string', enum: ['visa', 'connaissance', 'validation'] }, actor: { type: 'string', enum: ['user', 'secretariat', 'chef_service'] }, actor_user_id: { type: 'integer', minimum: 1 }, label_fr: { type: 'string', minLength: 1, maxLength: 120 }, label_nl: { type: 'string', maxLength: 120 } } } } }),
  circuitAct: obj({ action: T.en('vise', 'vise_remarque', 'reoriente'), remark: T.str(1000) }, ['action']),
  ruleList: obj({ entity_id: T.int(1) }),
  ruleCreate: obj({ entity_id: T.int(1), position: T.int(1), match_kind: T.en('sender', 'subject', 'mailbox'), match_value: T.str(200), sender_contact_id: T.int(1), type_id: T.int(1), service_id: T.int(1) }, ['entity_id', 'match_kind']),
  ruleUpdate: obj({ position: T.int(1), match_kind: T.en('sender', 'subject', 'mailbox'), match_value: T.str(200), sender_contact_id: T.int(1), type_id: { type: ['integer', 'null'], minimum: 1 }, service_id: { type: ['integer', 'null'], minimum: 1 }, is_active: { type: 'integer', enum: [0, 1] } }),
  proposal: obj({ entity_id: T.int(1), sender_contact_id: T.int(1), subject: T.str(500), mailbox: T.str(200) }, ['entity_id']),
  // Version 0.7.0, étape 12 : relève (CE-022 à CE-027) ; étape 20 : statistiques (CE-126), rapport (CE-128), conservation (CG-010).
  intakeSettings: obj({
    enabled: T.bool(), tenant_id: T.str(100), client_id: T.str(100), client_secret: T.str(500), depot_enabled: T.bool(),
    dedup_days: { type: 'integer', minimum: 1, maximum: 365 }, purge_days: { type: 'integer', minimum: 7, maximum: 365 },
    mailboxes: { type: 'array', maxItems: 20, items: { type: 'object', additionalProperties: false, required: ['address', 'entity_id', 'kind'],
      properties: { address: { type: 'string', maxLength: 200 }, entity_id: { type: 'integer', minimum: 1 }, kind: { type: 'string', enum: ['courrier', 'transfert', 'copieur'] }, folder: { type: 'string', maxLength: 100 } } } },
  }),
  statsQuery: obj({ entity_id: T.int(1), from: T.date(), to: T.date(), group: T.en('service', 'type', 'channel', 'lang', 'month') }, ['entity_id']),
  reportSettings: obj({ enabled: T.bool() }, ['enabled']),
  // Version 0.8.0, étapes 18, 19 et 21 : webhooks (CI-024), jetons d'application (CA-008, CI-025), liens (CI-021 à CI-023), liste du Collège (CE-066), OAuth du MCP.
  webhookCreate: obj({ name: T.reqStr(80), url: T.reqStr(500), entity_id: { type: ['integer', 'null'], minimum: 1 },
    events: { type: 'array', minItems: 1, maxItems: 10, uniqueItems: true, items: { type: 'string', maxLength: 40 } } }, ['name', 'url', 'events']),
  webhookUpdate: obj({ name: T.reqStr(80), url: T.reqStr(500), is_active: { type: 'integer', enum: [0, 1] },
    events: { type: 'array', minItems: 1, maxItems: 10, uniqueItems: true, items: { type: 'string', maxLength: 40 } } }),
  apiTokenCreate: obj({ name: T.reqStr(80), entity_id: T.int(1), scopes: { type: 'array', minItems: 1, maxItems: 10, uniqueItems: true, items: { type: 'string', maxLength: 40 } } }, ['name', 'entity_id', 'scopes']),
  linkCreate: obj({ kind: T.en('courrier', 'bos', 'stega', 'saga', 'population', 'finances', 'autre'), reference: T.reqStr(120), label: T.str(200), url: T.str(500) }, ['kind', 'reference']),
  linkParams: obj({ id: T.int(1), linkId: T.int(1) }, ['id', 'linkId']),
  collegeSet: obj({ status: T.en('a_soumettre', 'soumis', 'retire'), session_date: T.nullDate(), note: T.str(1000), bos_ref: T.str(80) }),
  collegeList: obj({ entity_id: T.int(1), status: T.en('a_soumettre', 'soumis', 'retire'), session_date: T.date() }, ['entity_id']),
  importResource: obj({ resource: T.en('services', 'agents') }, ['resource']),
  importRows: obj({ resource: T.en('services', 'agents'), rows: { type: 'array', minItems: 1, maxItems: 5000, items: { type: 'object', maxProperties: 10, additionalProperties: { type: ['string', 'null'], maxLength: 500 } } } }, ['resource', 'rows']),
  oauthRequest: obj({ client_id: T.reqStr(100), redirect_uri: T.reqStr(500), response_type: T.reqStr(20), code_challenge: T.reqStr(200), code_challenge_method: T.reqStr(10),
    state: { type: 'string', maxLength: 500 }, scope: { type: 'string', maxLength: 200 }, resource: { type: 'string', maxLength: 500 } }, ['client_id', 'redirect_uri', 'response_type', 'code_challenge', 'code_challenge_method']),
  oauthDecision: obj({ client_id: T.reqStr(100), redirect_uri: T.reqStr(500), response_type: T.reqStr(20), code_challenge: T.reqStr(200), code_challenge_method: T.reqStr(10),
    state: { type: 'string', maxLength: 500 }, approve: T.bool() }, ['client_id', 'redirect_uri', 'response_type', 'code_challenge', 'code_challenge_method', 'approve']),
  grantParams: obj({ clientId: { type: 'string', pattern: '^mcpc_[A-Za-z0-9_-]{10,60}$' } }, ['clientId']),
  grantAnyParams: obj({ clientId: { type: 'string', pattern: '^mcpc_[A-Za-z0-9_-]{10,60}$' }, userId: T.int(1) }, ['clientId', 'userId']),
  integrationNumber: obj({ number: { type: 'string', pattern: '^[A-Za-z0-9-]{3,60}$' } }, ['number']),
  integrationComment: obj({ text: T.reqStr(2000) }, ['text']),
  integrationTreated: obj({ note: T.str(1000) }),
  integrationLink: obj({ kind: T.en('bos', 'stega', 'saga', 'population', 'finances', 'autre'), reference: T.reqStr(120), label: T.str(200), url: T.str(500) }, ['kind', 'reference']),
  empty: obj({}),
  // Version 0.9.0 : fichier de configuration (CP-005). Mêmes bornes que les colonnes de la base ; un champ inconnu est refusé.
  ...(() => {
    const name = (max) => ({ type: 'string', minLength: 1, maxLength: max, pattern: '\\S' });
    const ent = { type: 'string', minLength: 1, maxLength: 20 };
    const opt = (max) => ({ type: ['string', 'null'], maxLength: max });
    const b = { type: 'boolean' };
    const list = (properties, required, max = 2000) => ({ type: 'array', maxItems: max, items: { type: 'object', additionalProperties: false, required, properties } });
    const configFile = {
      type: 'object', additionalProperties: false, required: ['format', 'format_version'],
      properties: {
        format: { type: 'string', maxLength: 40 }, format_version: { type: 'integer', minimum: 1, maximum: 99 }, app_version: { type: 'string', maxLength: 20, pattern: '^[0-9]+\\.[0-9]+\\.[0-9]+$' },
        exported_at: { type: 'string', maxLength: 40 },
        entities: list({ code: ent, name_fr: name(200), name_nl: name(200), contact: opt(300), is_active: b }, ['code', 'name_fr', 'name_nl'], 20),
        registers: list({ entity: ent, direction: { enum: ['entree', 'depart'] }, prefix: { type: 'string', minLength: 1, maxLength: 20, pattern: '^[A-Za-z0-9][A-Za-z0-9-]*$' }, digits: { type: 'integer', minimum: 3, maximum: 9 }, is_active: b }, ['entity', 'direction', 'prefix', 'digits'], 40),
        services: list({ name_fr: name(120), name_nl: opt(120), nl_to_validate: b, parent: opt(120), contact: opt(300), is_active: b, entities: { type: 'array', maxItems: 20, items: ent } }, ['name_fr']),
        mail_types: list({ entity: ent, label_fr: name(200), label_nl: opt(200), nl_to_validate: b, is_demo: b, is_active: b, deadline_days: { type: ['integer', 'null'], minimum: 1, maximum: 3650 },
          deadline_kind: { enum: ['calendrier', 'ouvrable'] }, legal_ref: opt(300), ack_required: b, retention_years: { type: ['integer', 'null'], minimum: 0, maximum: 100 }, retention_ref: opt(300) }, ['entity', 'label_fr']),
        close_reasons: list({ entity: ent, label_fr: name(200), label_nl: opt(200), sort_order: { type: 'integer', minimum: 0, maximum: 10000 }, is_active: b }, ['entity', 'label_fr']),
        holidays: list({ entity: ent, day: { type: 'string', pattern: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$', format: 'date' }, label_fr: name(200), label_nl: opt(200), kind: { enum: ['ferie', 'fermeture'] } }, ['entity', 'day', 'label_fr'], 5000),
        holiday_years: list({ entity: ent, year: { type: 'integer', minimum: 2000, maximum: 2999 } }, ['entity', 'year'], 2000),
        deadline_settings: list({ entity: ent, reminder_days: { type: 'integer', minimum: 0, maximum: 60 }, escalation_days: { type: 'integer', minimum: 0, maximum: 60 }, escalation2_days: { type: 'integer', minimum: 0, maximum: 120 }, rollover: b },
          ['entity', 'reminder_days', 'escalation_days', 'escalation2_days', 'rollover'], 20),
        message_templates: list({ entity: ent, code: { enum: ['accuse', 'transfert', 'transmission', 'pieces'] }, lang: { enum: ['fr', 'nl'] }, subject: name(300), body: name(5000) }, ['entity', 'code', 'lang', 'subject', 'body'], 200),
        letter_templates: list({ entity: ent, lang: { enum: ['fr', 'nl'] }, header: opt(500), footer: opt(500), closing: opt(300), signature: opt(500) }, ['entity', 'lang'], 40),
        outgoing_settings: list({ entity: ent, validation_required: b }, ['entity', 'validation_required'], 20),
        circuits: list({ entity: ent, name_fr: name(120), name_nl: opt(120), type: opt(200), service: opt(120),
          steps: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'object', additionalProperties: false, required: ['kind', 'actor', 'label_fr'],
            properties: { kind: { enum: ['visa', 'connaissance', 'validation'] }, actor: { enum: ['user', 'secretariat', 'chef_service'] }, actor_email: opt(200), label_fr: name(120), label_nl: opt(120) } } } }, ['entity', 'name_fr', 'steps'], 500),
        proposal_rules: list({ entity: ent, position: { type: 'integer', minimum: 0, maximum: 100000 }, match_kind: { enum: ['subject', 'mailbox'] }, match_value: { type: 'string', minLength: 2, maxLength: 200 }, type: opt(200), service: opt(120), is_active: b },
          ['entity', 'match_kind', 'match_value'], 2000),
        faq: list({ topic_id: { type: ['string', 'null'], maxLength: 60, pattern: '^[a-z-]*$' }, question_fr: name(300), question_nl: name(300), answer_fr: name(4000), answer_nl: name(4000), is_active: b }, ['question_fr', 'question_nl', 'answer_fr', 'answer_nl'], 1000),
        settings: { type: 'object', maxProperties: 100, propertyNames: { maxLength: 60, pattern: '^[a-z0-9_.]+$' }, additionalProperties: { type: 'string', maxLength: 20000 } },
        omitted: { type: 'object', maxProperties: 10, additionalProperties: { type: 'integer', minimum: 0 } },
      },
    };
    return { configFile, configSimulate: obj({ config: configFile }, ['config']), configImport: obj({ config: configFile, simulation_token: { type: 'string', minLength: 10, maxLength: 100 } }, ['config', 'simulation_token']) };
  })(),
  gdprRetention: obj({ retention_years: { type: ['integer', 'null'], minimum: 0, maximum: 100 }, retention_ref: T.str(300) }),

  mailList: listQuery({
    entity_id: T.int(1), status: T.en('enregistre', 'en_traitement', 'clos', 'annule'), year: T.int(2000, 2999), channel: T.en('courrier', 'recommande', 'colis', 'guichet'),
    // Bannette (CE-120) : sans ce paramètre, le registre de l'entité.
    box: T.en('a_attribuer', 'mon_service', 'moi', 'en_copie', 'clos', 'favoris', 'a_viser'),
    // Filtres et tri (CE-121) : gardés dans l'adresse de la page.
    date_from: T.date(), date_to: T.date(), type_id: T.int(1), service_id: T.int(1), sender_contact_id: T.int(1),
    urgency: T.en('normale', 'urgente'), confidentiality: T.en('normal', 'restreint', 'confidentiel'),
    late: T.en('1'), due_from: T.date(), due_to: T.date(),
    sort: T.en('number', 'received_date', 'registered_at', 'sender', 'subject', 'type', 'status', 'service', 'due'), order: T.en('asc', 'desc'),
  }),
  // Export de toute liste avec ses filtres (CE-127) : mêmes paramètres que la liste, sans page.
  mailExport: obj({
    format: T.en('csv', 'xlsx'), lang: T.en('fr', 'nl'), q: T.str(100), entity_id: T.int(1), status: T.en('enregistre', 'en_traitement', 'clos', 'annule'), year: T.int(2000, 2999),
    channel: T.en('courrier', 'recommande', 'colis', 'guichet'), box: T.en('a_attribuer', 'mon_service', 'moi', 'en_copie', 'clos', 'favoris', 'a_viser'),
    // Sélection d'une liste (traitement en lot, CE-154) : identifiants séparés par des virgules, au plus 200 ; les droits de la liste s'appliquent.
    ids: { type: 'string', maxLength: 1600, pattern: '^[1-9][0-9]{0,8}(,[1-9][0-9]{0,8}){0,199}$' },
    date_from: T.date(), date_to: T.date(), type_id: T.int(1), service_id: T.int(1), sender_contact_id: T.int(1),
    urgency: T.en('normale', 'urgente'), confidentiality: T.en('normal', 'restreint', 'confidentiel'),
    late: T.en('1'), due_from: T.date(), due_to: T.date(),
    sort: T.en('number', 'received_date', 'registered_at', 'sender', 'subject', 'type', 'status', 'service', 'due'), order: T.en('asc', 'desc'),
  }),
  // Recherche globale de l'en-tête (CE-122) : numéro, objet, expéditeur, référence, commentaires ; courriers lisibles seulement.
  searchQuery: obj({ q: T.reqStr(100), limit: { ...T.int(1, 50), default: 20 } }, ['q']),
  mailCounts: obj({ entity_id: T.int(1) }),
  // Attribution (CE-060, CE-061) : service traitant, agent nommé facultatif, services en copie facultatifs ; motif si le service change.
  mailAttribution: obj({
    service_id: T.int(1), agent_id: { type: ['integer', 'null'], minimum: 1 },
    copy_service_ids: { type: 'array', items: T.int(1), maxItems: 10, uniqueItems: true }, reason: T.str(500),
  }, ['service_id']),
  mailAgent: obj({ agent_id: { type: ['integer', 'null'], minimum: 1 } }, ['agent_id']),
  mailReturn: obj({ reason: T.reqStr(500) }, ['reason']),
  // Traitement (0.4.0) : prise en charge sans corps ; clôture avec motif de la liste de l'entité et note facultative ;
  // réouverture avec motif ; commentaire visible du service traitant ou de toute l'entité.
  mailClose: obj({ close_reason_id: T.int(1), note: T.str(1000) }, ['close_reason_id']),
  mailReopen: obj({ reason: T.reqStr(500) }, ['reason']),
  mailComment: obj({ scope: T.en('service', 'entity'), body: T.reqStr(2000), mention_ids: { type: 'array', items: T.int(1), maxItems: 10, uniqueItems: true } }, ['scope', 'body']),
  templateList: obj({ entity_id: T.int(1) }, ['entity_id']),
  templateUpdate: obj({ subject: T.reqStr(300), body: T.reqStr(5000) }),
  mailMessage: obj({ code: T.en('accuse', 'transfert', 'transmission', 'pieces'), lang: T.en('fr', 'nl'), destinataire: T.str(300), administration: T.str(300), pieces: T.str(500) }),
  mailAckPdf: obj({ lang: T.en('fr', 'nl') }),
  mailAckSend: obj({ channel: T.en('email', 'poste'), lang: T.en('fr', 'nl') }, ['channel']),
  mailSettings: obj({ transport: T.en('aucun', 'smtp'), smtp_host: T.str(200), smtp_port: T.int(1, 65535), smtp_secure: T.en('starttls', 'tls', 'aucun'), smtp_user: T.str(200), smtp_password: T.str(500), from_address: T.str(200), from_name: T.str(200) }),
  mailSettingsTest: obj({ to: T.str(200) }),
  dashboardQuery: obj({ entity_id: T.int(1) }),
  mailReceivedDate: obj({ received_date: T.date(), reason: T.reqStr(500) }, ['received_date', 'reason']),
  substitutionList: obj({ entity_id: T.int(1), scope: T.en('mine', 'entity') }),
  substitutionCandidates: obj({ entity_id: T.int(1) }, ['entity_id']),
  substitutionCreate: obj({ entity_id: T.int(1), absent_id: T.int(1), substitute_id: T.int(1), starts_on: T.date(), ends_on: T.date() }, ['entity_id', 'substitute_id', 'starts_on', 'ends_on']),
  outgoingList: listQuery({ entity_id: T.int(1), status: T.en('brouillon', 'en_validation', 'valide', 'envoye', 'abandonne'), q: T.str(100), recipient_contact_id: T.int(1) }),
  outgoingCreate: obj({ entity_id: T.int(1), in_reply_to: T.int(1), service_id: { type: ['integer', 'null'], minimum: 1 }, recipient_contact_id: T.int(1), lang: T.en('fr', 'nl'),
    subject: T.str(500), your_reference: T.str(200), body: T.str(20000), signer: T.str(200) }),
  outgoingUpdate: obj({ service_id: { type: ['integer', 'null'], minimum: 1 }, recipient_contact_id: T.int(1), lang: T.en('fr', 'nl'), subject: T.str(500), your_reference: T.str(200), body: T.str(20000), signer: T.str(200) }),
  outgoingReason: obj({ reason: T.reqStr(500) }, ['reason']),
  outgoingSend: obj({ mode: T.en('courriel', 'poste', 'recommande', 'main', 'ebox'), tracking_number: T.str(100) }, ['mode']),
  letterTemplateList: obj({ entity_id: T.int(1) }, ['entity_id']),
  letterTemplateUpdate: obj({ header: T.str(500), footer: T.str(500), closing: T.str(300), signature: T.str(500) }),
  outgoingSettingsUpdate: obj({ validation_required: T.bool() }, ['validation_required']),
  // Version 0.6.3 : document final (CE-103) et envoi en série (CE-107).
  outgoingDocument: obj({}),
  outgoingDocumentMcp: obj({ id: T.int(1), file_name: T.reqStr(200), content_base64: { type: 'string', minLength: 4, maxLength: 340000, pattern: '^[A-Za-z0-9+/]+={0,2}$' } }, ['id', 'file_name', 'content_base64']),
  outgoingBatchDay: obj({ entity_id: T.int(1), date: T.date() }, ['entity_id']),
  outgoingBatchLetters: obj({ entity_id: T.int(1), date: T.date(), ids: { type: 'string', maxLength: 2000, pattern: '^[0-9]+(,[0-9]+)*$' } }, ['entity_id']),
  outgoingBatchList: obj({ entity_id: T.int(1), date: T.date(), lang: T.en('fr', 'nl') }, ['entity_id']),
  outgoingBatchSend: obj({ entity_id: T.int(1), ids: { type: 'array', minItems: 1, maxItems: 200, uniqueItems: true, items: { type: 'integer', minimum: 1 } } }, ['entity_id', 'ids']),
  taskCreate: obj({ assignee_id: T.int(1), instruction: T.reqStr(1000), due_date: T.nullDate() }, ['assignee_id', 'instruction']),
  taskMine: obj({ status: T.en('ouverte', 'faite', 'annulee', 'toutes'), scope: T.en('assigned', 'created'), limit: { ...T.int(1, 200), default: 50 }, offset: { ...T.int(0), default: 0 } }),
  mailPeople: obj({ scope: T.en('service', 'entity') }),
  closeReasonList: listQuery({ entity_id: T.int(1), is_active: { type: 'integer', enum: [0, 1] } }),
  closeReasonCreate: obj({ entity_id: T.int(1), label_fr: T.reqStr(200), label_nl: T.str(200), sort_order: T.int(0, 999) }, ['entity_id', 'label_fr']),
  closeReasonUpdate: obj({ label_fr: T.reqStr(200), label_nl: T.str(200), sort_order: T.int(0, 999) }),
  serviceMembers: obj({ entity_id: T.int(1) }),
  notificationList: listQuery({ unread: { type: 'boolean' } }),
  notificationRead: obj({ ids: { type: 'array', items: T.int(1), maxItems: 200, uniqueItems: true } }),
  mailCreate: obj({
    entity_id: T.int(1), received_date: T.date(), channel: T.en('courrier', 'recommande', 'colis', 'guichet'),
    tracking_number: T.str(50), sender_contact_id: T.int(1), addressee_name: T.str(200), subject: T.reqStr(500), type_id: T.int(1),
    lang: T.en('fr', 'nl', 'autre'), urgency: T.en('normale', 'urgente'), sender_reference: T.str(100), document_date: T.nullDate(),
    pieces_count: { type: ['integer', 'null'], minimum: 0, maximum: 9999 }, notes: T.text(5000),
    piece_ids: { type: 'array', items: T.int(1), maxItems: 20, uniqueItems: true },
    confidentiality: T.en('normal', 'restreint', 'confidentiel'), designee_ids: { type: 'array', items: T.int(1), maxItems: 50, uniqueItems: true },
  }, ['entity_id', 'channel', 'sender_contact_id', 'subject', 'type_id']),
  mailConfidentiality: obj({
    level: T.en('normal', 'restreint', 'confidentiel'), reason: T.reqStr(500), designee_ids: { type: 'array', items: T.int(1), maxItems: 50, uniqueItems: true },
  }, ['level', 'reason']),
  mailFullRequest: obj({ note: T.str(1000) }),
  // Transfert vers une autre entité (0.10.0, CE-063) : entité et type de destination, note facultative pour le registre qui reçoit.
  mailTransfer: obj({ entity_id: T.int(1), type_id: T.int(1), note: T.str(1000) }, ['entity_id', 'type_id']),
  // Alertes de sécurité et exceptions des webhooks (0.10.0, E115).
  securityTest: obj({}),
  securitySettings: obj({ alert_emails: T.str(2600), login_fail_threshold: T.int(3, 1000), webhook_allowed_hosts: T.str(5200) }),
  designableList: obj({ entity_id: T.int(1) }, ['entity_id']),
  mailUpdate: obj({
    channel: T.en('courrier', 'recommande', 'colis', 'guichet'), tracking_number: T.str(50), sender_contact_id: T.int(1),
    addressee_name: T.str(200), subject: T.reqStr(500), type_id: T.int(1), lang: T.en('fr', 'nl', 'autre'), urgency: T.en('normale', 'urgente'),
    sender_reference: T.str(100), document_date: T.nullDate(), pieces_count: { type: ['integer', 'null'], minimum: 0, maximum: 9999 }, notes: T.text(5000),
  }),

  cancelReason: obj({ reason: T.reqStr(500) }, ['reason']),

  // Pièces (version 0.2.0). Le dépôt arrive en multipart/form-data : champ « file » et ces champs texte.
  pieceList: listQuery({ entity_id: T.int(1), status: T.en('a_enregistrer', 'rejetee'), mail_id: T.int(1) }),
  pieceCreate: obj({ entity_id: T.int(1), mail_id: T.int(1) }),
  pieceUpdate: obj({ original_name: T.reqStr(200), position: T.int(1, 9999) }),
  // Dépôt par un assistant (MCP) : contenu en base64, borné par la limite de 256 ko du corps JSON.
  pieceCreateMcp: obj({ entity_id: T.int(1), mail_id: T.int(1), file_name: T.reqStr(200), content_base64: { type: 'string', minLength: 4, maxLength: 340000, pattern: '^[A-Za-z0-9+/]+={0,2}$' } }, ['file_name', 'content_base64']),

  consultationList: listQuery({ entity_id: T.int(1), mail_number: T.str(50), user_id: T.int(1), from: T.date(), to: T.date() }),

  // Paramètres de l'instance (administrateur). 50 Mo : plafond technique de nginx.conf.
  settingsUpdate: obj({ pieces_max_mb: T.int(1, 50), pieces_mcp_read_max_mb: T.int(1, 10) }),

  userList: listQuery({ is_active: { type: 'integer', enum: [0, 1] } }),
  // Modèle Microsoft 365 (standard v3.2, section 8.1) : mot de passe généré ou encodé, changement imposé en option.
  userCreate: {
    ...obj({
      email: T.email(), first_name: T.reqStr(100), last_name: T.reqStr(100),
      user_role: T.en('agent', 'admin'), preferred_lang: T.en('fr', 'nl'),
      password_mode: { enum: ['generated', 'manual'], default: 'generated' },
      password: { type: 'string', minLength: 8, maxLength: 200 },
      must_change_password: { type: 'boolean', default: false },
      is_admin_local: { type: 'boolean', default: false },
      entity_roles: ENTITY_ROLES,
    }, ['email', 'first_name', 'last_name']),
    if: { properties: { password_mode: { const: 'manual' } }, required: ['password_mode'] },
    then: { required: ['password'] },
  },
  userUpdate: obj({
    first_name: T.reqStr(100), last_name: T.reqStr(100),
    user_role: T.en('agent', 'admin'), preferred_lang: T.en('fr', 'nl'), is_active: { type: 'integer', enum: [0, 1] }, is_admin_local: { type: 'integer', enum: [0, 1] },
    entity_roles: ENTITY_ROLES,
  }),
};
