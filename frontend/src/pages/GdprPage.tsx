/**
 * Écran RGPD (CDC CG-014, standard 9.4), première version 0.6.7 : administrateur (modification) et auditeur (lecture).
 * Six onglets : conservation par type de courrier, droits des personnes, registre article 30, AIPD et DPO, tiers destinataires, journal des
 * consultations et historique des anonymisations. Aucun contenu de courrier. Les durées sont saisies ici ; la tâche qui les applique arrive
 * à l'étape 20 (CG-010) : un bandeau le dit.
 * Version 0.7.0 (étape 20) : la tâche quotidienne applique les durées ; simulation et passage à la main pour l'administrateur ; historique
 * des anonymisations ; la relève Microsoft Graph figure parmi les tiers.
 * Version 0.9.0 (E37, E103) : trois durées générales (courrier sortant, journal, tickets) sous le tableau des types ; la simulation, le
 * passage et l'historique comptent aussi les courriers sortants, les lignes de journal et les tickets.
 */
import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Input, InputNumber, Modal, Select, Space, Table, Tabs, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';

interface RetentionRow { id: number; entity_code: string; label_fr: string; label_nl: string | null; is_active: number; retention_years: number | null; retention_ref: string | null }
interface Recipient { key: 'smtp' | 'graph' | 'entra' | 'mcp'; active: boolean; data: string }
interface Run { id: number; run_at: string; mode: 'auto' | 'manuel'; mails: number; pieces: number; contacts: number; outgoing?: number; journal?: number; tickets?: number; first_name: string | null; last_name: string | null; details: { label_fr: string; entity_code: string; mails: number }[] }
interface Preview { today: string; mails: number; contacts: number; outgoing?: number; journal?: number; tickets?: number; by_type: { type_id: number; entity_code: string; label_fr: string; retention_years: number; mails: number }[] }
interface Gdpr {
  register_fr: string; register_nl: string; rights_fr: string; rights_nl: string; dpo_contact: string; aipd_status: 'a_faire' | 'en_cours' | 'validee'; aipd_ref: string;
  retention_outgoing_years?: number | null; retention_journal_years?: number | null; retention_tickets_years?: number | null;
  retention: RetentionRow[]; recipients: Recipient[]; can_edit: boolean; anonymisations: Run[];
}
type YearField = 'retention_outgoing_years' | 'retention_journal_years' | 'retention_tickets_years';
const YEAR_FIELDS: YearField[] = ['retention_outgoing_years', 'retention_journal_years', 'retention_tickets_years'];
type TextField = 'register_fr' | 'register_nl' | 'rights_fr' | 'rights_nl' | 'dpo_contact' | 'aipd_status' | 'aipd_ref';

function RetentionEditor({ row, canEdit, onSaved }: { row: RetentionRow; canEdit: boolean; onSaved: () => void }) {
  const { t } = useI18n();
  const [years, setYears] = useState<number | null>(row.retention_years);
  const [ref, setRef] = useState(row.retention_ref || '');
  const dirty = years !== row.retention_years || ref !== (row.retention_ref || '');
  const save = async () => {
    try {
      await api.put(`/gdpr/retention/${row.id}`, { retention_years: years ?? null, retention_ref: ref.trim() || null });
      message.success(t('gdpr.saved'));
      onSaved();
    } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); }
  };
  if (!canEdit) return <span>{row.retention_years === null ? t('gdpr.retention.unset') : `${row.retention_years} ${t('gdpr.retention.years')}`}{row.retention_ref ? ` · ${row.retention_ref}` : ''}</span>;
  return (
    <Space wrap>
      <InputNumber id={`retention-years-${row.id}`} min={0} max={100} value={years} onChange={(v) => setYears(v === null ? null : Number(v))} aria-label={`${t('gdpr.retention.years.label')} ${row.label_fr}`} addonAfter={t('gdpr.retention.years')} style={{ width: 150 }} />
      <Input id={`retention-ref-${row.id}`} autoComplete="off" value={ref} onChange={(e) => setRef(e.target.value)} maxLength={300} aria-label={`${t('gdpr.retention.ref')} ${row.label_fr}`} placeholder={t('gdpr.retention.ref')} style={{ width: 280 }} />
      <Button onClick={save} disabled={!dirty}>{t('common.save')}</Button>
    </Space>
  );
}

export default function GdprPage() {
  const { t, lang, hint } = useI18n();
  const navigate = useNavigate();
  const [data, setData] = useState<Gdpr | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  // 0.11.7 (E124) : confirmation rendue dans l'application (Modal.useModal) et non par Modal.confirm, dont la racine React séparée
  // ignore le thème : rouge « danger » à 3,3:1 en clair et fenêtre claire en sombre, mesurés sur la démonstration.
  const [modal, modalHolder] = Modal.useModal();
  const [form] = Form.useForm();

  const load = useCallback(() => {
    api.get<Gdpr>('/gdpr').then((d) => { setData(d); form.setFieldsValue(d); setError(null); })
      .catch((e) => setError(e instanceof ApiError ? e.message : t('common.error')));
  }, [form, t]);
  useEffect(() => { load(); }, [load]);

  const saveTexts = async (fields: TextField[]) => {
    try {
      const v = form.getFieldsValue(fields) as Record<string, string>;
      await api.put('/gdpr', Object.fromEntries(fields.map((f) => [f, v[f] ?? ''])));
      message.success(t('gdpr.saved'));
      load();
    } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); }
  };

  const saveYears = async () => {
    try {
      const v = form.getFieldsValue(YEAR_FIELDS) as Record<YearField, number | null | undefined>;
      await api.put('/gdpr', Object.fromEntries(YEAR_FIELDS.map((f) => [f, v[f] === undefined || v[f] === null ? null : Number(v[f])])));
      message.success(t('gdpr.saved'));
      setPreview(null);
      load();
    } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); }
  };

  const simulate = async () => { try { setPreview(await api.get<Preview>('/gdpr/retention-run/preview')); } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); } };
  const runRetention = () => modal.confirm({
    title: t('gdpr.run.confirm.title'), content: t('gdpr.run.confirm'), okText: t('gdpr.run'), okButtonProps: { danger: true }, cancelText: t('common.cancel'),
    onOk: async () => {
      setBusy(true);
      try { const r = await api.post<{ mails: number; contacts: number; outgoing?: number; journal?: number; tickets?: number }>('/gdpr/retention-run/run', {}); message.success(`${t('gdpr.run.done')} ${r.mails} · ${t('gdpr.run.contacts')} ${r.contacts} · ${others(r)}`); setPreview(null); load(); } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); } finally { setBusy(false); }
    },
  });

  // Appels écrits en toutes lettres : le contrôle de l'aide vérifie que chaque explication de champ est appelée.
  const yearHints: Record<YearField, string> = { retention_outgoing_years: hint('gdpr.retention_outgoing_years'), retention_journal_years: hint('gdpr.retention_journal_years'), retention_tickets_years: hint('gdpr.retention_tickets_years') };
  const others = (r: { outgoing?: number; journal?: number; tickets?: number }) => `${t('gdpr.run.outgoing')} : ${r.outgoing ?? 0} · ${t('gdpr.run.journal')} : ${r.journal ?? 0} · ${t('gdpr.run.tickets')} : ${r.tickets ?? 0}`;
  if (error) return (<div><Typography.Title level={1} style={{ fontSize: 22 }}>{t('gdpr.title')}</Typography.Title><Alert type="error" showIcon message={error} /></div>);
  if (!data) return <Typography.Title level={1} style={{ fontSize: 22 }}>{t('gdpr.title')}</Typography.Title>;
  const ro = !data.can_edit;
  const textArea = (name: TextField, label: string, tip: string) => (
    <Form.Item name={name} label={label} tooltip={tip}>
      <Input.TextArea rows={8} maxLength={20000} readOnly={ro} autoComplete="off" />
    </Form.Item>
  );
  const saveButton = (fields: TextField[]) => (ro ? null : <Button type="primary" onClick={() => saveTexts(fields)}>{t('common.save')}</Button>);

  return (
    <div>
      {modalHolder}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <Typography.Title level={1} style={{ fontSize: 22, margin: 0 }}>{t('gdpr.title')}</Typography.Title>
        {ro && <Tag>{t('gdpr.readonly')}</Tag>}
      </div>
      <Card>
        <Form form={form} layout="vertical">
          <Tabs aria-label={t('gdpr.tabs')} items={[
            { key: 'conservation', label: t('gdpr.tab.retention'), children: (
              <>
                <Alert type="info" showIcon style={{ marginBottom: 16 }} message={t('gdpr.retention.applied')} />
                {!ro && (
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Button onClick={simulate}>{t('gdpr.simulate')}</Button>
                    <Button danger loading={busy} onClick={runRetention}>{t('gdpr.run')}</Button>
                  </Space>
                )}
                {preview && (
                  <Alert type={preview.mails || preview.outgoing || preview.journal || preview.tickets ? 'warning' : 'success'} showIcon style={{ marginBottom: 16 }}
                    message={`${t('gdpr.simulate.result')} ${preview.mails} · ${t('gdpr.run.contacts')} ${preview.contacts} · ${others(preview)}`}
                    description={(preview.by_type || []).length ? <ul style={{ margin: 0 }}>{(preview.by_type || []).map((x) => <li key={x.type_id}>{`${x.entity_code} · ${x.label_fr} (${x.retention_years} ${t('gdpr.retention.years')}) : ${x.mails}`}</li>)}</ul> : undefined} />
                )}
                <Table<RetentionRow> rowKey="id" size="middle" pagination={false} dataSource={data.retention} scroll={{ x: 'max-content' }} locale={{ emptyText: t('common.nodata') }}
                  columns={[
                    { title: t('gdpr.retention.entity'), dataIndex: 'entity_code', key: 'entity' },
                    { title: t('gdpr.retention.type'), key: 'type', render: (_: unknown, r: RetentionRow) => <span>{lang === 'nl' && r.label_nl ? r.label_nl : r.label_fr}{r.is_active ? '' : ` (${t('common.inactive')})`}</span> },
                    { title: t('gdpr.retention.duration'), key: 'duration', render: (_: unknown, r: RetentionRow) => <RetentionEditor key={`${r.id}-${r.retention_years}-${r.retention_ref}`} row={r} canEdit={!ro} onSaved={load} /> },
                  ]} />
                <Typography.Title level={2} style={{ fontSize: 16, marginTop: 24 }}>{t('gdpr.general.title')}</Typography.Title>
                <Typography.Paragraph type="secondary">{t('gdpr.general.intro')}</Typography.Paragraph>
                <Space wrap align="start" size="large">
                  {YEAR_FIELDS.map((f) => (
                    <Form.Item key={f} name={f} label={t(`gdpr.${f}`)} tooltip={yearHints[f]} style={{ marginBottom: 8 }}>
                      <InputNumber min={1} max={100} precision={0} readOnly={ro} disabled={ro} placeholder={t('gdpr.retention.unset')} addonAfter={t('gdpr.retention.years')} style={{ width: 190 }} />
                    </Form.Item>
                  ))}
                </Space>
                {!ro && <div><Button type="primary" onClick={saveYears} data-testid="gdpr-save-years">{t('gdpr.general.save')}</Button></div>}
              </>
            ) },
            { key: 'droits', label: t('gdpr.tab.rights'), children: (
              <>
                <Typography.Paragraph>{t('gdpr.rights.intro')}</Typography.Paragraph>
                <ul>
                  <li>{t('gdpr.rights.access')}</li>
                  <li>{t('gdpr.rights.rectify')}</li>
                  <li>{t('gdpr.rights.erase')}</li>
                </ul>
                {textArea('rights_fr', t('gdpr.rights_fr'), hint('gdpr.rights_fr'))}
                {textArea('rights_nl', t('gdpr.rights_nl'), hint('gdpr.rights_nl'))}
                {saveButton(['rights_fr', 'rights_nl'])}
              </>
            ) },
            { key: 'registre', label: t('gdpr.tab.register'), children: (
              <>
                <Typography.Paragraph type="secondary">{t('gdpr.register.intro')}</Typography.Paragraph>
                {textArea('register_fr', t('gdpr.register_fr'), hint('gdpr.register_fr'))}
                {textArea('register_nl', t('gdpr.register_nl'), hint('gdpr.register_nl'))}
                {saveButton(['register_fr', 'register_nl'])}
              </>
            ) },
            { key: 'aipd', label: t('gdpr.tab.aipd'), children: (
              <>
                <Typography.Paragraph type="secondary">{t('gdpr.aipd.intro')}</Typography.Paragraph>
                <Form.Item name="aipd_status" label={t('gdpr.aipd_status')} tooltip={hint('gdpr.aipd_status')}>
                  <Select disabled={ro} style={{ maxWidth: 320 }} aria-label={t('gdpr.aipd_status')} options={['a_faire', 'en_cours', 'validee'].map((s) => ({ value: s, label: t(`gdpr.aipd.${s}`) }))} />
                </Form.Item>
                <Form.Item name="aipd_ref" label={t('gdpr.aipd_ref')} tooltip={hint('gdpr.aipd_ref')}><Input maxLength={500} readOnly={ro} autoComplete="off" /></Form.Item>
                <Form.Item name="dpo_contact" label={t('gdpr.dpo_contact')} tooltip={hint('gdpr.dpo_contact')}><Input maxLength={500} readOnly={ro} autoComplete="off" /></Form.Item>
                {saveButton(['aipd_status', 'aipd_ref', 'dpo_contact'])}
              </>
            ) },
            { key: 'tiers', label: t('gdpr.tab.recipients'), children: (
              <>
                <Typography.Paragraph type="secondary">{t('gdpr.recipients.intro')}</Typography.Paragraph>
                <Table<Recipient> rowKey="key" size="middle" pagination={false} dataSource={data.recipients} scroll={{ x: 'max-content' }}
                  columns={[
                    { title: t('gdpr.recipients.name'), key: 'name', render: (_: unknown, r: Recipient) => t(`gdpr.recipient.${r.key}`) },
                    { title: t('gdpr.recipients.data'), key: 'data', render: (_: unknown, r: Recipient) => t(`gdpr.recipient.${r.key}.data`) },
                    { title: t('gdpr.recipients.state'), key: 'state', render: (_: unknown, r: Recipient) => (r.active ? <Tag color="orange">{t('gdpr.recipients.active')}</Tag> : <Tag>{t('gdpr.recipients.inactive')}</Tag>) },
                  ]} />
              </>
            ) },
            { key: 'journal', label: t('gdpr.tab.journal'), children: (
              <>
                <Typography.Paragraph>{t('gdpr.journal.intro')}</Typography.Paragraph>
                <Button onClick={() => navigate('/consultations')}>{t('gdpr.journal.open')}</Button>
                <Typography.Title level={2} style={{ fontSize: 16, marginTop: 24 }}>{t('gdpr.anonymisations')}</Typography.Title>
                <Table<Run> rowKey="id" size="small" pagination={false} dataSource={data.anonymisations} scroll={{ x: 'max-content' }} locale={{ emptyText: t('gdpr.anonymisations.none') }}
                  columns={[
                    { title: t('gdpr.run.date'), key: 'd', render: (_: unknown, r: Run) => dayjs.utc(r.run_at).local().format('L LT') },
                    { title: t('gdpr.run.mode'), key: 'm', render: (_: unknown, r: Run) => (r.mode === 'auto' ? t('gdpr.run.auto') : `${t('gdpr.run.manual')} (${r.first_name || ''} ${r.last_name || ''})`) },
                    { title: t('gdpr.run.mails'), dataIndex: 'mails', key: 'n' },
                    { title: t('gdpr.run.pieces'), dataIndex: 'pieces', key: 'p' },
                    { title: t('gdpr.run.contacts.col'), dataIndex: 'contacts', key: 'c' },
                    { title: t('gdpr.run.outgoing'), key: 'o', render: (_: unknown, r: Run) => r.outgoing ?? 0 },
                    { title: t('gdpr.run.journal'), key: 'j', render: (_: unknown, r: Run) => r.journal ?? 0 },
                    { title: t('gdpr.run.tickets'), key: 'k', render: (_: unknown, r: Run) => r.tickets ?? 0 },
                    { title: t('gdpr.run.types'), key: 't', render: (_: unknown, r: Run) => r.details.map((x) => `${x.entity_code} ${x.label_fr} : ${x.mails}`).join(' ; ') },
                  ]} />
              </>
            ) },
          ]} />
        </Form>
      </Card>
    </div>
  );
}
