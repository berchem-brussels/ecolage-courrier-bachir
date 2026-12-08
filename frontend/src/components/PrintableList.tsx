/**
 * Liste imprimable (CDC CE-127, CR-023) : seule visible à l'impression, tout le reste de la page est masqué (classe « no-print »).
 * Elle reprend les colonnes du registre ; un pli confidentiel garde son objet fixe. Pied : date, personne, nombre de lignes.
 */
import dayjs from 'dayjs';
import { useI18n } from '../contexts/I18nContext';
import { useAuth } from '../contexts/AuthContext';
import { contactLabel, pick } from '../labels';
import { displaySubject } from './LevelTag';
import type { Mail } from './MailDrawer';

export default function PrintableList({ rows, title, filters }: { rows: Mail[]; title: string; filters: string[] }) {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  return (
    <div className="print-only" aria-hidden="true">
      <h1 style={{ fontSize: 18, margin: '0 0 4px' }}>{title}</h1>
      {filters.length > 0 && <p style={{ margin: '0 0 8px', fontSize: 11 }}>{t('print.filters')} : {filters.join(' · ')}</p>}
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
        <thead>
          <tr>{[t('mail.number'), t('mail.received_date'), t('mail.sender'), t('mail.subject'), t('mail.type'), t('common.status'), t('filters.level')].map((h) => (
            <th key={h} style={{ border: '1px solid #666', padding: '3px 5px', textAlign: 'left', background: '#eee' }}>{h}</th>))}</tr>
        </thead>
        <tbody>
          {rows.map((m) => (
            <tr key={m.id} style={{ breakInside: 'avoid' }}>
              {[m.number, dayjs(m.received_date).format('L'), contactLabel({ kind: m.sender_kind, name: m.sender_name, first_name: m.sender_first_name, organisation: m.sender_organisation }),
                displaySubject(m, t), pick(m, 'type_label', lang), t(`mail.status.${m.status}`), t(`mail.level.${m.confidentiality || 'normal'}`)].map((c, i) => (
                <td key={i} style={{ border: '1px solid #666', padding: '3px 5px' }}>{c}</td>))}
            </tr>))}
        </tbody>
      </table>
      <p style={{ marginTop: 8, fontSize: 10 }}>{t('print.footer')} {dayjs().format('L LT')} · {user?.first_name} {user?.last_name} · {rows.length}</p>
    </div>
  );
}
