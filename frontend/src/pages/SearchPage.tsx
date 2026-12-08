/**
 * Résultats de la recherche globale de l'en-tête (CDC CE-122) : numéro, objet, expéditeur, référence ou commentaire, dans tous les
 * courriers que la personne peut lire, toutes entités confondues. Le serveur ne rend que des courriers lisibles (CR-008) ;
 * un pli confidentiel garde son objet fixe. Un clic ouvre la fiche.
 */
import { useEffect, useState } from 'react';
import { Alert, Card, Table, Tag, Typography, message } from 'antd';
import { useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import api, { ApiError, qs } from '../api';
import { useI18n } from '../contexts/I18nContext';
import { contactLabel } from '../labels';
import LevelTag, { displaySubject } from '../components/LevelTag';
import MailDrawer, { STATUS_COLOR, type Mail } from '../components/MailDrawer';

interface Hit {
  id: number; number: string; entity_code: string; received_date: string; subject: string; status: Mail['status']; confidentiality: Mail['confidentiality'];
  sender_kind: string; sender_name: string; sender_first_name: string | null; sender_organisation: string | null;
}

export default function SearchPage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const q = (params.get('q') || '').trim();
  const [rows, setRows] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const [current, setCurrent] = useState<Mail | null>(null);

  useEffect(() => {
    if (!q) { setRows([]); return; }
    setLoading(true);
    api.get<Hit[]>(`/search${qs({ q, limit: 50 })}`).then(setRows)
      .catch((e) => message.error(e instanceof ApiError ? e.message : t('common.error'))).finally(() => setLoading(false));
  }, [q, t]);

  const open = (h: Hit) => api.get<Mail>(`/mails/${h.id}`).then(setCurrent).catch((e) => message.error(e instanceof ApiError ? e.message : t('common.error')));

  const columns = [
    { title: t('mail.number'), key: 'number', render: (_: unknown, h: Hit) => (
      <span style={{ whiteSpace: 'nowrap' }}><span style={{ fontWeight: 600, textDecoration: h.status === 'annule' ? 'line-through' : undefined }}>{h.number}</span><LevelTag level={h.confidentiality} /></span>) },
    { title: t('search.entity'), dataIndex: 'entity_code', key: 'entity' },
    { title: t('mail.received_date'), dataIndex: 'received_date', key: 'received_date', render: (d: string) => dayjs(d).format('L') },
    { title: t('mail.sender'), key: 'sender', render: (_: unknown, h: Hit) => contactLabel({ kind: h.sender_kind, name: h.sender_name, first_name: h.sender_first_name, organisation: h.sender_organisation }) },
    { title: t('mail.subject'), key: 'subject', ellipsis: true, render: (_: unknown, h: Hit) => displaySubject(h, t) },
    { title: t('common.status'), dataIndex: 'status', key: 'status', render: (s: Hit['status']) => <Tag color={STATUS_COLOR[s]}>{t(`mail.status.${s}`)}</Tag> },
  ];

  return (
    <div>
      <Typography.Title level={1} style={{ fontSize: 22, marginBottom: 16 }}>{t('search.title')}{q ? ` · « ${q} »` : ''}</Typography.Title>
      {!q && <Alert type="info" showIcon message={t('search.empty')} />}
      {q && (
        <Card>
          <Table<Hit> rowKey="id" size="middle" loading={loading} dataSource={rows} columns={columns} pagination={false} scroll={{ x: 'max-content' }}
            locale={{ emptyText: t('search.none') }} onRow={(h) => ({ onClick: () => open(h), style: { cursor: 'pointer' } })} />
        </Card>
      )}
      <MailDrawer mail={current} onClose={() => setCurrent(null)} onChanged={(m) => setCurrent(m)} />
    </div>
  );
}
