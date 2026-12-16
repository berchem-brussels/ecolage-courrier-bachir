/**
 * Qui voit un courrier, qui peut l'attribuer (CDC CE-060 à CE-062, CR-002, CR-007, CR-008).
 * - Secrétariat et gestionnaire de l'entité : tout le registre de leur entité.
 * - Agent et responsable de service : les courriers dont leur service est traitant ou en copie, et ceux où ils sont
 *   nommés ; un rôle à l'AC ne donne rien au CPAS et inversement (un rôle vaut pour une entité).
 * - Administrateur, auditeur : aucun accès au contenu sans rôle de registre ou de service.
 * Ce module ne dépend ni des courriers ni des pièces : les deux l'appellent, sans cycle.
 * Confidentialité (0.5.0, CR-001 à CR-005) : « normal » suit les règles ci-dessus ; « restreint » n'est lu que du registre de l'entité et des
 * personnes nommément désignées ; « confidentiel » que du registre et du destinataire nommé. Le niveau est relu en base à chaque contrôle :
 * aucun appelant ne peut l'oublier (CR-008).
 */
const { getDb } = require('../database');
const { todayInInstance } = require('../instance');
const { REGISTER_ROLES, AGENT_ROLES, hasEntityRole, rolesOf } = require('../rights');

/**
 * Statut effectif d'un courrier (version 0.4.0) : le statut stocké reste « enregistre » ou « annule », l'avancement du
 * traitement est dans `processing` (none, en_traitement, clos). Expression SQL à placer dans un SELECT (alias « status »).
 */
const STATUS_SQL = `CASE WHEN m.status = 'annule' THEN 'annule' WHEN m.processing = 'clos' THEN 'clos'
  WHEN m.processing = 'en_traitement' THEN 'en_traitement' ELSE 'enregistre' END`;

/** Même calcul en JavaScript, pour une ligne lue sans l'expression (colonnes status et processing). */
const effectiveStatus = (m) => (m.status === 'annule' ? 'annule' : (m.processing === 'clos' ? 'clos' : (m.processing === 'en_traitement' ? 'en_traitement' : 'enregistre')));

/**
 * Services auxquels la personne est rattachée dans une entité (Administration › Utilisateurs), augmentés, pendant une suppléance en cours
 * (CE-003), de ceux de la personne absente. Une suppléance annulée, future ou passée n'ajoute rien ; une personne absente désactivée non plus.
 */
function serviceIdsOf(userId, entityId) {
  const today = todayInInstance();
  return getDb().prepare(`SELECT DISTINCT us.service_id FROM user_services us WHERE us.entity_id = ? AND (us.user_id = ? OR us.user_id IN (
      SELECT s.absent_id FROM substitutions s JOIN users a ON a.id = s.absent_id AND a.is_active = 1
      WHERE s.substitute_id = ? AND s.entity_id = ? AND s.cancelled_at IS NULL AND s.starts_on <= ? AND s.ends_on >= ?)) ORDER BY us.service_id`)
    .all(entityId, userId, userId, entityId, today, today).map((r) => r.service_id);
}

/** Identifiants dont la personne reprend les courriers nommés dans une entité : le sien, et ceux des personnes qu'elle remplace aujourd'hui. */
function actingIds(user, entityId) {
  const ids = [user.id];
  for (const a of (user && user.acting) || []) if (!entityId || a.entity_id === Number(entityId)) ids.push(a.absent_id);
  return ids;
}

const isRegister = (user, entityId) => hasEntityRole(user, entityId, REGISTER_ROLES);
const isAgent = (user, entityId) => hasEntityRole(user, entityId, AGENT_ROLES);

function isMemberOf(user, entityId, serviceId) {
  return !!serviceId && isAgent(user, entityId) && serviceIdsOf(user.id, entityId).includes(serviceId);
}

/** Niveau de confidentialité d'un courrier, relu en base. */
function levelOf(mailId) {
  const r = getDb().prepare('SELECT confidentiality FROM mails WHERE id = ?').get(mailId);
  return r ? r.confidentiality : 'normal';
}

const isDesignated = (mailId, userId) => !!getDb().prepare('SELECT 1 FROM mail_designees WHERE mail_id = ? AND user_id = ?').get(mailId, userId);

/**
 * Condition SQL de visibilité (alias « m ») pour les entités données : le registre voit tout ; un agent ou un responsable ne voit
 * un courrier restreint ou confidentiel que s'il y est désigné.
 */
function visibilitySql(user, entityIds) {
  const parts = [];
  const params = [];
  for (const e of entityIds) {
    if (isRegister(user, e)) { parts.push('m.entity_id = ?'); params.push(e); }
    else { parts.push("(m.entity_id = ? AND (m.confidentiality = 'normal' OR m.id IN (SELECT mail_id FROM mail_designees WHERE user_id = ?)))"); params.push(e, user.id); }
  }
  return { sql: parts.length ? `(${parts.join(' OR ')})` : '0 = 1', params };
}

/**
 * Condition SQL (alias « m ») de tous les courriers que la personne peut lire, toutes entités confondues : même règle que `canSeeMail`
 * (CR-008). Sert à la recherche globale. Registre : tout son entité ; agent ou responsable : courrier normal de ses services (traitant ou
 * copie) ou qui le nomme, courrier restreint ou confidentiel où il est désigné ; administrateur, auditeur : rien.
 */
function readableSql(user) {
  const entities = [...new Set(rolesOf(user).filter((r) => [...REGISTER_ROLES, ...AGENT_ROLES].includes(r.role)).map((r) => r.entity_id))];
  const parts = [];
  const params = [];
  for (const e of entities) {
    if (isRegister(user, e)) { parts.push('m.entity_id = ?'); params.push(e); continue; }
    const mine = serviceIdsOf(user.id, e);
    const named = actingIds(user, e);
    const own = [`m.agent_id IN (${named.map(() => '?').join(', ')})`];
    const ownParams = [...named];
    if (mine.length > 0) {
      const marks = mine.map(() => '?').join(', ');
      own.push(`m.service_id IN (${marks})`, `m.id IN (SELECT mail_id FROM mail_copies WHERE service_id IN (${marks}))`);
      ownParams.push(...mine, ...mine);
    }
    parts.push(`(m.entity_id = ? AND ((m.confidentiality = 'normal' AND (${own.join(' OR ')})) OR (m.confidentiality <> 'normal' AND m.id IN (SELECT mail_id FROM mail_designees WHERE user_id = ?))))`);
    params.push(e, ...ownParams, user.id);
  }
  return { sql: parts.length ? `(${parts.join(' OR ')})` : '0 = 1', params };
}

/** Vrai si la personne peut lire la fiche et les pièces de ce courrier (m : id, entity_id, service_id, agent_id). */
/**
 * Circuit de visa (0.7.0, CE-064) : la personne est-elle l'acteur de l'étape en cours ? Personne nommée (ou la personne qu'elle remplace),
 * registre de l'entité, ou responsable du service traitant. Un pli restreint ou confidentiel n'est jamais ouvert par un circuit.
 */
function isCircuitActor(user, m) {
  const step = getDb().prepare(`SELECT cs.actor, cs.actor_user_id FROM mail_circuits mc JOIN circuit_steps cs ON cs.circuit_id = mc.circuit_id AND cs.position = mc.position
    WHERE mc.mail_id = ? AND mc.status = 'en_cours'`).get(m.id);
  if (!step) return false;
  if (step.actor === 'secretariat') return isRegister(user, m.entity_id);
  if (step.actor === 'chef_service') return !!m.service_id && hasEntityRole(user, m.entity_id, ['chef_service']) && serviceIdsOf(user.id, m.entity_id).includes(m.service_id);
  return actingIds(user, m.entity_id).includes(step.actor_user_id);
}

function canSeeMail(user, m) {
  if (isRegister(user, m.entity_id)) return true;
  if (levelOf(m.id) === 'normal' && isCircuitActor(user, m)) return true;
  if (!isAgent(user, m.entity_id)) return false;
  if (levelOf(m.id) !== 'normal') return isDesignated(m.id, user.id);
  if (m.agent_id && actingIds(user, m.entity_id).includes(m.agent_id)) return true;
  const mine = serviceIdsOf(user.id, m.entity_id);
  if (mine.length === 0) return false;
  if (m.service_id && mine.includes(m.service_id)) return true;
  return getDb().prepare('SELECT service_id FROM mail_copies WHERE mail_id = ?').all(m.id).some((c) => mine.includes(c.service_id));
}

/** Courrier (colonnes utiles aux droits) par identifiant ; undefined s'il n'existe pas. */
function mailForAccess(mailId) {
  return getDb().prepare(`SELECT m.id, m.entity_id, ${STATUS_SQL} AS status, m.service_id, m.agent_id, m.handed_at, m.handed_to, m.full_request_at FROM mails m WHERE m.id = ?`).get(mailId);
}

/**
 * Actions permises à la personne sur ce courrier : l'interface n'affiche que ce que le serveur accepte.
 * m : id, entity_id, service_id, agent_id et status effectif (enregistre, en_traitement, clos, annule).
 * Traitement : l'agent nommé prend en charge, ou tout membre du service traitant quand aucun agent n'est nommé (0.4.1) ; l'agent nommé et le responsable du service closent ;
 * le secrétariat et le gestionnaire rouvrent et commentent ; les membres du service traitant commentent.
 */
function mailRights(user, m) {
  const open = m.status !== 'annule';
  const closed = m.status === 'clos';
  const register = isRegister(user, m.entity_id);
  const level = levelOf(m.id);
  // Restreint : les droits de traitement s'ajoutent à la désignation ; confidentiel : seul le registre agit, le destinataire nommé lit.
  const eligible = level === 'normal' || (level === 'restreint' && isDesignated(m.id, user.id));
  const member = eligible && isMemberOf(user, m.entity_id, m.service_id);
  const manager = member && hasEntityRole(user, m.entity_id, ['chef_service']);
  const named = eligible && isAgent(user, m.entity_id) && !!m.agent_id && actingIds(user, m.entity_id).includes(m.agent_id);
  return {
    edit: register && open,
    cancel: register && open,
    change_level: register && open,
    handover: register && open && level === 'confidentiel' && !m.handed_at,
    full_request: open && level === 'confidentiel' && !!m.handed_at && m.handed_to === user.id && !m.full_request_at,
    attribute: register && open && !closed && level !== 'confidentiel',
    set_agent: open && !closed && !!m.service_id && (register || manager),
    return_to_secretariat: open && !closed && !!m.service_id && member,
    take: !!m.service_id && m.status === 'enregistre' && (m.agent_id ? named : member),
    close: m.status === 'en_traitement' && (named || manager),
    reopen: closed && register,
    // 0.10.0 : un courrier transféré reste annulé, mais son registre d'origine peut encore prévenir l'expéditeur (message « transmission »).
    message: register && (open || !!m.transferred_to),
    transfer: register && open && !closed && level !== 'confidentiel',
    correct_date: register && open,
    reply: open && (register || isAgent(user, m.entity_id)),
    extend_due: open && !closed && !!m.due_date && (register || manager),
    comment: open && (register || member || named),
    task: open && level !== 'confidentiel' && (register || member || named),
  };
}

/** Commentaire lisible : portée « entité » pour qui voit le courrier ; portée « service » pour le registre de l'entité et les membres de ce service. */
function canSeeComment(user, m, c) {
  if (c.author_id === user.id) return true;
  if (c.scope === 'entity') return canSeeMail(user, m);
  return isRegister(user, m.entity_id) || isMemberOf(user, m.entity_id, c.service_id);
}

module.exports = { isCircuitActor, STATUS_SQL, effectiveStatus, serviceIdsOf, isRegister, isAgent, isMemberOf, canSeeMail, mailForAccess, mailRights, canSeeComment, levelOf, isDesignated, visibilitySql, readableSql, actingIds };
