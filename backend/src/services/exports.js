/**
 * Exports du registre et des listes (version A, CDC CE-127, CR-023) : CSV et Excel (écrivain maison `xlsx-writer.js`, sans dépendance depuis la 0.6.1), dans la langue de la personne.
 * Les colonnes sont celles de la liste ; un pli confidentiel n'a pas d'objet (texte fixe), les notes, références et destinataires
 * écrits ne sortent jamais. Un export est journalisé (nombre de lignes et noms des filtres, jamais le contenu).
 */
const { buildXlsx } = require('../xlsx-writer');

const L = {
  fr: {
    title: 'Registre des entrées', number: 'Numéro', received: 'Reçu le', registered: 'Enregistré le', sender: 'Expéditeur', subject: 'Objet', type: 'Type', channel: 'Arrivé par',
    urgency: 'Urgence', status: 'Statut', due: 'Échéance', late: 'En retard', yes: 'Oui', service: 'Service traitant', agent: 'Agent nommé', level: 'Confidentialité',
    channels: { courrier: 'Courrier postal', recommande: 'Recommandé', colis: 'Colis', guichet: 'Remis au guichet' },
    urgencies: { normale: 'Normale', urgente: 'Urgente' },
    statuses: { enregistre: 'Enregistré', en_traitement: 'En traitement', clos: 'Clos', annule: 'Annulé' },
    levels: { normal: 'Normal', restreint: 'Restreint', confidentiel: 'Confidentiel' },
  },
  nl: {
    title: 'Register van inkomende post', number: 'Nummer', received: 'Ontvangen op', registered: 'Geregistreerd op', sender: 'Afzender', subject: 'Onderwerp', type: 'Soort', channel: 'Aangekomen via',
    urgency: 'Dringendheid', status: 'Status', due: 'Vervaldatum', late: 'Te laat', yes: 'Ja', service: 'Behandelende dienst', agent: 'Aangeduide bediende', level: 'Vertrouwelijkheid',
    channels: { courrier: 'Gewone post', recommande: 'Aangetekend', colis: 'Pakket', guichet: 'Aan het loket overhandigd' },
    urgencies: { normale: 'Normaal', urgente: 'Dringend' },
    statuses: { enregistre: 'Geregistreerd', en_traitement: 'In behandeling', clos: 'Afgesloten', annule: 'Geannuleerd' },
    levels: { normal: 'Normaal', restreint: 'Beperkt', confidentiel: 'Vertrouwelijk' },
  },
};

const pickLang = (m, base, lang) => (lang === 'nl' ? (m[`${base}_nl`] || m[`${base}_fr`]) : m[`${base}_fr`]) || '';
const person = (f, l) => [f, l].filter(Boolean).join(' ');
const senderOf = (m) => (m.sender_kind === 'organisation' ? (m.sender_name || '') : person(m.sender_first_name, m.sender_name) + (m.sender_organisation ? ` (${m.sender_organisation})` : ''));

/** Tableau d'export : en-têtes et lignes de texte, dans la langue donnée. */
function table(rows, lang = 'fr') {
  const t = L[lang] || L.fr;
  const headers = [t.number, t.received, t.registered, t.sender, t.subject, t.type, t.channel, t.urgency, t.status, t.due, t.late, t.service, t.agent, t.level];
  const data = rows.map((m) => [
    m.number, m.received_date, String(m.registered_at || '').slice(0, 16), senderOf(m), m.subject, pickLang(m, 'type_label', lang), t.channels[m.channel] || m.channel,
    t.urgencies[m.urgency] || m.urgency, t.statuses[m.status] || m.status, m.due_date || '', m.late ? t.yes : '', pickLang(m, 'service_name', lang), person(m.agent_first_name, m.agent_last_name), t.levels[m.confidentiality || 'normal'],
  ]);
  return { headers, data, title: t.title };
}

/** Une cellule qui commencerait par =, +, - ou @ serait lue comme une formule par un tableur : elle est préfixée d'une apostrophe. */
const safe = (v) => { const s = v == null ? '' : String(v); return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; };
const csvCell = (v) => `"${safe(v).replace(/"/g, '""')}"`;

/** CSV pour Excel belge : BOM UTF-8, séparateur « ; », fins de ligne CRLF. */
function toCsv(rows, lang) {
  const { headers, data } = table(rows, lang);
  return `\uFEFF${[headers, ...data].map((r) => r.map(csvCell).join(';')).join('\r\n')}\r\n`;
}

/** Classeur Excel : écrit par l'écrivain maison (aucune dépendance) ; toutes les cellules sont du texte, jamais une formule. */
async function toXlsx(rows, lang) {
  const { headers, data, title } = table(rows, lang);
  return buildXlsx({ sheetName: title, headers, rows: data, widths: [18, 12, 17, 30, 50, 26, 18, 11, 14, 12, 10, 30, 22, 15] });
}

module.exports = { table, toCsv, toXlsx };
