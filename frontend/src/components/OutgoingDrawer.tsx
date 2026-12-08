/**
 * Fiche d'un courrier sortant (CDC CE-013, CE-014, CE-100 à CE-106) : rédaction du brouillon, soumission, validation et numéro de départ,
 * renvoi, abandon, envoi avec son mode, lettre PDF, historique. Les boutons suivent les droits annoncés par le serveur (rights) ; le serveur
 * recontrôle tout. Un courrier validé ou envoyé ne se corrige pas : une erreur se corrige par un nouveau courrier.
 * Version 0.6.3 (CE-103) : le cadre « Document final » dépose le PDF produit hors de l'application (la lettre signée, par exemple) tant que le
 * courrier n'est ni envoyé ni abandonné, et l'ouvre ; envoyé par courriel, c'est ce document qui part.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Drawer, Form, Input, Modal, Popconfirm, Radio, Select, Space, Tag, Timeline, Typography, Upload, message } from 'antd';
import { FileTextOutlined, UploadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { ApiError, qs } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { RADIOGROUP, pick } from '../labels';
import { ContactPicker, type Contact } from './ContactForm';
import GroupItem from './GroupItem';

export type OutStatus = 'brouillon' | 'en_validation' | 'valide' | 'envoye' | 'abandonne';
export interface OutEvent { id: number; type: string; reason: string | null; at: string; author_first_name: string | null; author_last_name: string | null }
export interface Outgoing {
  id: number; entity_id: number; entity_code: string; service_id: number | null; service_name_fr: string | null; service_name_nl: string | null; number: string | null; status: OutStatus;
  in_reply_to: number | null; in_reply_to_number: string | null; recipient_contact_id: number; recipient_kind: string; recipient_name: string; recipient_first_name: string | null; recipient_organisation: string | null;
  lang: 'fr' | 'nl'; subject: string; your_reference: string | null; author_id: number; author_first_name: string; author_last_name: string; sent_at: string | null; send_mode: string | null;
  tracking_number: string | null; return_reason: string | null; abandon_reason: string | null; created_at: string; updated_at: string;
  body?: string; signer?: string | null; timeline?: OutEvent[]; validation_required?: boolean;
  document?: OutDocument | null; documents_count?: number;
  rights?: { edit: boolean; submit: boolean; abandon: boolean; validate: boolean; return: boolean; send: boolean; pdf: boolean; document?: boolean };
}
export interface OutDocument { id: number; original_name: string; size_bytes: number; sha256: string; created_at: string; created_by_first_name: string | null; created_by_last_name: string | null }
export const STATUS_COLOR: Record<OutStatus, string> = { brouillon: 'default', en_validation: 'orange', valide: 'blue', envoye: 'green', abandonne: 'default' };
const MODES = ['courriel', 'poste', 'recommande', 'main', 'ebox'] as const;
interface Svc { id: number; name_fr: string; name_nl: string | null }

type Ask = null | { kind: 'return' | 'abandon' } | { kind: 'send' };

export default function OutgoingDrawer({ target, entityId, onClose, onChanged }: { target: number | 'new' | null; entityId?: number; onClose: () => void; onChanged: () => void }) {
  const { t, hint, lang } = useI18n();
  const { user } = useAuth();
  const [form] = Form.useForm();
  const [out, setOut] = useState<Outgoing | null>(null);
  const [services, setServices] = useState<Svc[]>([]);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<Ask>(null);
  const [reason, setReason] = useState('');
  const [mode, setMode] = useState<(typeof MODES)[number]>('poste');
  const [tracking, setTracking] = useState('');
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));
  const isNew = target === 'new';
  const eid = isNew ? entityId : out?.entity_id;
  const register = !!user && (user.entity_roles || []).some((r) => r.entity_id === eid && (r.role === 'secretariat' || r.role === 'gestionnaire'));
  const mine = useMemo(() => new Set((user?.entity_roles || []).filter((r) => r.entity_id === eid).flatMap((r) => r.service_ids || [])), [user, eid]);

  const load = useCallback(async () => {
    if (typeof target !== 'number') return;
    try { const o = await api.get<Outgoing>(`/outgoing/${target}`); setOut(o); form.setFieldsValue({ ...o, signer: o.signer || '', your_reference: o.your_reference || '' }); } catch (e) { fail(e); onClose(); }
  }, [target, form, onClose, t]);
  useEffect(() => {
    setOut(null); setAsk(null); form.resetFields();
    if (target === 'new') form.setFieldsValue({ lang: 'fr' });
    load();
  }, [target]);
  useEffect(() => {
    if (!eid || !target) return;
    api.page<Svc>(`/services${qs({ entity_id: eid, is_active: 1, limit: 200 })}`).then((r) => setServices(r.data)).catch(() => setServices([]));
  }, [eid, target]);

  const editable = isNew || !!out?.rights?.edit;
  const options = services.filter((s) => register || mine.has(s.id)).map((s) => ({ value: s.id, label: pick(s, 'name', lang) }));

  const save = async (v: Record<string, unknown>) => {
    setBusy(true);
    try {
      const body = { recipient_contact_id: v.recipient_contact_id, lang: v.lang, subject: String(v.subject || '').trim(), your_reference: String(v.your_reference || '').trim() || null,
        signer: String(v.signer || '').trim() || null, body: v.body || '', service_id: v.service_id ?? null };
      if (isNew) {
        const o = await api.post<Outgoing>('/outgoing', { entity_id: entityId, ...body });
        message.success(t('out.created')); onChanged(); setOut(o); form.setFieldsValue({ ...o }); onClose();
      } else { setOut(await api.put<Outgoing>(`/outgoing/${out!.id}`, body)); message.success(t('out.saved')); onChanged(); }
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const act = async (path: string, body: object | undefined, done: string) => {
    if (!out) return;
    setBusy(true);
    try { setOut(await api.post<Outgoing>(`/outgoing/${out.id}/${path}`, body)); message.success(t(done)); onChanged(); setAsk(null); setReason(''); } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const deposit = async (file: File) => {
    if (!out) return;
    setBusy(true);
    try { setOut(await api.upload<Outgoing>(`/outgoing/${out.id}/document`, file, file.name)); message.success(t('out.doc.done')); onChanged(); } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const pdf = async () => {
    if (!out) return;
    try {
      const { blob, name } = await api.download(`/outgoing/${out.id}/pdf`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    } catch (e) { fail(e); }
  };
  const submitLabel = out?.validation_required && out?.service_id ? t('out.submit') : t('out.validate_now');
  const askTitle = ask?.kind === 'return' ? t('out.reason.return') : ask?.kind === 'abandon' ? t('out.reason.abandon') : t('out.send');

  return (
    <Drawer open={!!target} onClose={onClose} width={720} title={isNew ? t('out.new') : (out?.number || t('out.no_number'))} destroyOnClose>
      {out && !isNew && (
        <Space direction="vertical" size={12} style={{ width: '100%', marginBottom: 12 }}>
          <Space wrap>
            <Tag color={STATUS_COLOR[out.status]}>{t(`out.status.${out.status}`)}</Tag>
            {out.in_reply_to_number && <Typography.Text type="secondary">{t('out.reply_to')} {out.in_reply_to_number}</Typography.Text>}
            {out.sent_at && <Typography.Text type="secondary">{t('out.sent_on')} {dayjs.utc(out.sent_at).local().format('L')} · {t(`out.mode.${out.send_mode}`)}{out.tracking_number ? ` · ${out.tracking_number}` : ''}</Typography.Text>}
          </Space>
          {out.status === 'brouillon' && out.return_reason && <Alert type="warning" showIcon message={`${t('out.returned')} ${out.return_reason}`} />}
          {out.status === 'abandonne' && out.abandon_reason && <Alert type="info" showIcon message={`${t('out.abandoned')} ${out.abandon_reason}`} />}
        </Space>
      )}
      <Form form={form} name="outgoing" layout="vertical" onFinish={save} disabled={!editable}>
        <Form.Item name="recipient_contact_id" tooltip={hint('out.recipient')} label={t('out.recipient')} rules={[{ required: true }]}>
          <ContactPicker label={t('out.recipient')} initial={out ? { id: out.recipient_contact_id, kind: out.recipient_kind, name: out.recipient_name, first_name: out.recipient_first_name, organisation: out.recipient_organisation } as Contact : null}
            onPicked={(c: Contact) => { if (c.lang === 'fr' || c.lang === 'nl') form.setFieldValue('lang', c.lang); }} />
        </Form.Item>
        <GroupItem name="lang" tooltip={hint('out.lang')} label={t('out.lang')}><Radio.Group aria-label={t('out.lang')} {...RADIOGROUP} optionType="button" options={[{ value: 'fr', label: t('lang.fr') }, { value: 'nl', label: t('lang.nl') }]} /></GroupItem>
        <Form.Item name="subject" tooltip={hint('out.subject')} label={t('out.subject')} rules={[{ required: true, whitespace: true, max: 500 }]}><Input.TextArea autoComplete="off" autoSize={{ minRows: 1, maxRows: 4 }} /></Form.Item>
        <Form.Item name="your_reference" tooltip={hint('out.reference')} label={t('out.reference')} rules={[{ max: 200 }]}><Input autoComplete="off" /></Form.Item>
        <Form.Item name="body" tooltip={hint('out.body')} label={t('out.body')} rules={[{ max: 20000 }]}><Input.TextArea autoComplete="off" rows={12} /></Form.Item>
        <Form.Item name="signer" tooltip={hint('out.signer')} label={t('out.signer')} rules={[{ max: 200 }]}><Input autoComplete="off" /></Form.Item>
        <Form.Item name="service_id" tooltip={hint('out.service')} label={t('out.service')}><Select allowClear={register} options={options} placeholder={register ? t('out.service.none') : undefined} /></Form.Item>
        {editable && <Button htmlType="submit" type={isNew ? 'primary' : 'default'} loading={busy} style={{ marginBottom: 16 }}>{isNew ? t('out.create') : t('out.save')}</Button>}
      </Form>
      {out && !isNew && (
        <Space wrap style={{ marginBottom: 16 }}>
          {out.rights?.submit && <Popconfirm title={t('out.submit.confirm')} okText={submitLabel} cancelText={t('common.cancel')} onConfirm={() => act('submit', undefined, 'out.submitted')}><Button type="primary" loading={busy}>{submitLabel}</Button></Popconfirm>}
          {out.rights?.validate && <Button type="primary" loading={busy} onClick={() => act('validate', undefined, 'out.validated')}>{t('out.validate')}</Button>}
          {out.rights?.return && <Button onClick={() => setAsk({ kind: 'return' })}>{t('out.return')}</Button>}
          {out.rights?.send && <Button type="primary" onClick={() => setAsk({ kind: 'send' })}>{t('out.send')}</Button>}
          {out.rights?.abandon && <Button danger onClick={() => setAsk({ kind: 'abandon' })}>{t('out.abandon')}</Button>}
          <Button onClick={pdf}>{t('out.pdf')}</Button>
        </Space>
      )}
      {out && !isNew && (out.document || out.rights?.document) && (
        <Card size="small" title={t('out.doc.title')} style={{ marginBottom: 16 }}>
          <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>{t('out.doc.help')}</Typography.Paragraph>
          {out.document ? (
            <Space wrap style={{ marginBottom: 8 }}>
              <a href={`/api/outgoing/${out.id}/document`} target="_blank" rel="noopener noreferrer"><FileTextOutlined /> {t('out.doc.open')}</a>
              <Typography.Text>{out.document.original_name}</Typography.Text>
              <Typography.Text type="secondary">{t('out.doc.on')} {dayjs.utc(out.document.created_at).local().format('L LT')} · {out.document.created_by_first_name} {out.document.created_by_last_name}</Typography.Text>
              {(out.documents_count || 0) > 1 && <Typography.Text type="secondary">({out.documents_count! - 1} {t('out.doc.previous')})</Typography.Text>}
            </Space>
          ) : <Typography.Paragraph>{t('out.doc.none')}</Typography.Paragraph>}
          {out.rights?.document && (
            <Upload name="file" accept=".pdf,application/pdf" showUploadList={false} disabled={busy}
              customRequest={({ file, onSuccess }) => { deposit(file as File).finally(() => onSuccess?.({})); }}>
              <Button icon={<UploadOutlined />} loading={busy}>{out.document ? t('out.doc.replace') : t('out.doc.add')}</Button>
            </Upload>
          )}
        </Card>
      )}
      {out?.timeline && out.timeline.length > 0 && (
        <>
          <Typography.Title level={3} style={{ fontSize: 15 }}>{t('out.timeline')}</Typography.Title>
          <Timeline items={out.timeline.map((e) => ({ children: <span><strong>{t(`out.event.${e.type}`)}</strong> · {dayjs.utc(e.at).local().format('L LT')} · {e.author_first_name} {e.author_last_name}{e.reason ? ` : ${e.reason}` : ''}</span> }))} />
        </>
      )}
      <Modal open={!!ask} title={askTitle} onCancel={() => setAsk(null)} destroyOnClose
        okText={ask?.kind === 'send' ? t('out.send') : t('common.confirm')} cancelText={t('common.cancel')} confirmLoading={busy}
        okButtonProps={{ disabled: ask?.kind === 'send' ? (mode === 'recommande' && !tracking.trim()) : !reason.trim() }}
        onOk={() => (ask?.kind === 'send' ? act('send', { mode, ...(tracking.trim() ? { tracking_number: tracking.trim() } : {}) }, 'out.sent')
          : ask?.kind === 'return' ? act('return', { reason: reason.trim() }, 'out.returned.done') : act('abandon', { reason: reason.trim() }, 'out.abandoned.done'))}>
        {ask?.kind === 'send' ? (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Radio.Group aria-label={t('out.send.mode')} {...RADIOGROUP} value={mode} onChange={(e) => setMode(e.target.value)} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
              options={MODES.map((m) => ({ value: m, label: t(`out.mode.${m}`), disabled: m === 'ebox' }))} />
            <label htmlFor="out-tracking">{t('out.tracking')}</label>
            <Input id="out-tracking" name="tracking" autoComplete="off" maxLength={100} value={tracking} onChange={(e) => setTracking(e.target.value)} />
          </Space>
        ) : (
          <>
            <label htmlFor="out-reason">{t('out.reason')}</label>
            <Input.TextArea id="out-reason" name="reason" autoComplete="off" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
          </>
        )}
      </Modal>
    </Drawer>
  );
}
