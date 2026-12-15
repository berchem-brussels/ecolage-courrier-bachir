/**
 * Liste des courriers à soumettre au Collège (AC) ou au Bureau permanent (CPAS) (CDC CE-066), version 0.8.0, étape 19.
 * Pour le registre de l'entité (secrétariat, gestionnaire). Un courrier s'y inscrit depuis sa fiche (cadre « Liens et applications ») ;
 * la liste se filtre par état et par date de séance, s'imprime et s'exporte en Excel. Le point BOS est une référence saisie.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, DatePicker, Select, Space, Table, Tag, Typography, message } from 'antd';
import { DownloadOutlined, PrinterOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import api, { ApiError, qs } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useEntities } from '../hooks';
import { pick } from '../labels';

interface Row { id: number; number: string; received_date: string; subject: string; status: 'a_soumettre' | 'soumis' | 'retire'; session_date: string | null; note: string | null; bos_ref: string | null;
  type_label_fr: string | null; type_label_nl: string | null; service_name_fr: string | null; service_name_nl: string | null; sender_name: string | null; sender_first_name: string | null }
const STATES = ['a_soumettre', 'soumis', 'retire'] as const;

export default function CollegePage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const entities = useEntities();
  const allowed = useMemo(() => entities.filter((e) => e.is_active && (user?.entity_roles || []).some((r) => r.entity_id === e.id && ['secretariat', 'gestionnaire'].includes(r.role))), [entities, user]);
  const [entityId, setEntityId] = useState<number | undefined>();
  const [status, setStatus] = useState<(typeof STATES)[number] | undefined>();
  const [session, setSession] = useState<Dayjs | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  useEffect(() => { if (!entityId && allowed.length) setEntityId(allowed[0].id); }, [allowed, entityId]);
  const query = useMemo(() => ({ entity_id: entityId, status, session_date: session ? session.format('YYYY-MM-DD') : undefined }), [entityId, status, session]);
  const load = useCallback(() => {
    if (!entityId) return;
    api.get<Row[]>(`/college${qs(query)}`).then((r) => setRows(Array.isArray(r) ? r : [])).catch((e) => message.error(e instanceof ApiError ? e.message : t('common.error')));
  }, [entityId, query, t]);
  useEffect(() => { load(); }, [load]);

  if (allowed.length === 0) return (<div><Typography.Title level={1} style={{ fontSize: 22 }}>{t('nav.college')}</Typography.Title><Alert type="info" showIcon message={t('college.norole')} /></div>);
  const sender = (r: Row) => [r.sender_first_name, r.sender_name].filter(Boolean).join(' ');
  const type = (r: Row) => pick({ x_fr: r.type_label_fr || '', x_nl: r.type_label_nl }, 'x', lang);
  const service = (r: Row) => pick({ x_fr: r.service_name_fr || '', x_nl: r.service_name_nl }, 'x', lang);
  const date = (d: string | null) => (d ? dayjs(d).format('L') : '');
  const code = allowed.find((e) => e.id === entityId)?.code || '';
  return (
    <div>
      <div className="no-print">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
          <Typography.Title level={1} style={{ fontSize: 22, margin: 0 }}>{t('nav.college')}</Typography.Title>
          <Space wrap>
            <Button icon={<PrinterOutlined />} onClick={() => window.print()}>{t('college.print')}</Button>
            <Button icon={<DownloadOutlined />} onClick={() => { window.location.href = `/api/college/export${qs(query)}`; }}>{t('college.export')}</Button>
          </Space>
        </div>
        <Card style={{ marginBottom: 16 }}>
          <Typography.Paragraph type="secondary">{t('college.intro')}</Typography.Paragraph>
          <Space wrap size={12}>
            <Select aria-label={t('college.entity')} value={entityId} onChange={setEntityId} style={{ width: 120 }} options={allowed.map((e) => ({ value: e.id, label: e.code }))} />
            <Select aria-label={t('college.status')} allowClear placeholder={t('college.status.open')} value={status} onChange={setStatus} style={{ width: 200 }} options={STATES.map((s) => ({ value: s, label: t(`college.status.${s}`) }))} />
            <DatePicker format="L" value={session} onChange={setSession} aria-label={t('college.session')} placeholder={t('college.session')} />
          </Space>
        </Card>
        <Card>
          <Table<Row> rowKey="id" size="middle" pagination={false} dataSource={rows} scroll={{ x: 'max-content' }} locale={{ emptyText: t('college.none') }}
            columns={[
              { title: t('college.session'), key: 'd', render: (_: unknown, r: Row) => date(r.session_date) },
              { title: t('mail.number'), dataIndex: 'number', key: 'n' },
              { title: t('mail.sender'), key: 's', render: (_: unknown, r: Row) => sender(r) },
              { title: t('mail.subject'), dataIndex: 'subject', key: 'o' },
              { title: t('mail.type'), key: 't', render: (_: unknown, r: Row) => type(r) },
              { title: t('college.service'), key: 'v', render: (_: unknown, r: Row) => service(r) },
              { title: t('college.status'), key: 'e', render: (_: unknown, r: Row) => <Tag color={r.status === 'soumis' ? 'green' : (r.status === 'retire' ? 'default' : 'gold')}>{t(`college.status.${r.status}`)}</Tag> },
              { title: t('college.bos_ref'), dataIndex: 'bos_ref', key: 'b' },
              { title: t('college.note'), dataIndex: 'note', key: 'c' },
            ]} />
        </Card>
      </div>
      <div className="print-only" aria-hidden="true">
        <h1 style={{ fontSize: 18, margin: '0 0 8px' }}>{`${t('nav.college')} · ${code}${session ? ` · ${session.format('L')}` : ''}`}</h1>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
          <thead><tr>{[t('college.session'), t('mail.number'), t('mail.sender'), t('mail.subject'), t('mail.type'), t('college.service'), t('college.bos_ref'), t('college.note')].map((h) => (
            <th key={h} style={{ border: '1px solid #666', padding: '3px 5px', textAlign: 'left', background: '#eee' }}>{h}</th>))}</tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}>{[date(r.session_date), r.number, sender(r), r.subject, type(r), service(r), r.bos_ref || '', r.note || ''].map((c, i) => (
              <td key={i} style={{ border: '1px solid #666', padding: '3px 5px', verticalAlign: 'top' }}>{c}</td>))}</tr>))}</tbody>
        </table>
        <p style={{ fontSize: 10, marginTop: 8 }}>{`${dayjs().format('L LT')} · ${rows.length}`}</p>
      </div>
    </div>
  );
}
