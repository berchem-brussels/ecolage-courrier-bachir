/**
 * Modèles de message d'une entité (CDC CE-095, CP-003), montés dans la page « Types de courrier » : accusé de réception, transfert,
 * transmission à une autre administration, demande de pièces. Un onglet par usage, le texte en français et en néerlandais. Un champ
 * {{…}} inconnu pour l'usage est refusé par le serveur avec son nom ; le texte de départ se rétablit. Gestionnaire du registre.
 */
import { useCallback, useEffect, useState } from 'react';
import { Button, Card, Form, Input, Popconfirm, Space, Tabs, Tag, Typography, message } from 'antd';
import api, { ApiError, qs } from '../api';
import { useI18n } from '../contexts/I18nContext';
import type { MessageCode } from './MessageModal';

interface Template { id: number; code: MessageCode; lang: 'fr' | 'nl'; subject: string; body: string; fields: string[]; is_default: boolean }
const CODES: MessageCode[] = ['accuse', 'transfert', 'transmission', 'pieces'];

function TemplateForm({ tpl, onSaved }: { tpl: Template; onSaved: () => void }) {
  const { t, hint } = useI18n();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => { form.setFieldsValue({ subject: tpl.subject, body: tpl.body }); }, [tpl, form]);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? `${e.message}${e.details ? ` ${[].concat(e.details as never).join(', ')}` : ''}` : t('common.error'));
  const save = async (v: { subject: string; body: string }) => {
    setBusy(true);
    try { await api.put(`/message-templates/${tpl.id}`, { subject: v.subject.trim(), body: v.body }); message.success(t('common.saved')); onSaved(); } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const reset = async () => { try { await api.del(`/message-templates/${tpl.id}`); message.success(t('tpl.reset.done')); onSaved(); } catch (e) { fail(e); } };
  return (
    <Form form={form} name={`tpl_${tpl.code}_${tpl.lang}`} layout="vertical" onFinish={save}>
      <Typography.Title level={3} style={{ fontSize: 15 }}>{t(`lang.${tpl.lang}`)} {tpl.is_default && <Tag>{t('tpl.default')}</Tag>}</Typography.Title>
      <Form.Item name="subject" tooltip={hint('tpl.subject')} label={t('tpl.subject')} rules={[{ required: true, whitespace: true, max: 300 }]}><Input autoComplete="off" /></Form.Item>
      <Form.Item name="body" tooltip={hint('tpl.body')} label={t('tpl.body')} rules={[{ required: true, whitespace: true, max: 5000 }]}><Input.TextArea autoComplete="off" rows={9} /></Form.Item>
      <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>{t('tpl.fields')} : {tpl.fields.map((f) => `{{${f}}}`).join(' ')}</Typography.Paragraph>
      <Space>
        <Button type="primary" htmlType="submit" loading={busy}>{t('common.save')}</Button>
        <Popconfirm title={t('tpl.reset.confirm')} okText={t('tpl.reset')} cancelText={t('common.cancel')} onConfirm={reset} disabled={tpl.is_default}>
          <Button disabled={tpl.is_default}>{t('tpl.reset')}</Button>
        </Popconfirm>
      </Space>
    </Form>
  );
}

export default function TemplatesCard({ entityId }: { entityId: number }) {
  const { t } = useI18n();
  const [rows, setRows] = useState<Template[]>([]);
  const load = useCallback(async () => {
    try { const r = await api.get<Template[]>(`/message-templates${qs({ entity_id: entityId })}`); setRows(Array.isArray(r) ? r : []); } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); }
  }, [entityId, t]);
  useEffect(() => { load(); }, [load]);
  return (
    <Card title={t('tpl.title')} style={{ marginTop: 16 }}>
      <Typography.Paragraph type="secondary">{t('tpl.help')}</Typography.Paragraph>
      <Tabs items={CODES.map((c) => ({
        key: c, label: t(`msg.code.${c}`),
        children: <Space direction="vertical" size={24} style={{ width: '100%' }}>{rows.filter((r) => r.code === c).map((r) => <TemplateForm key={`${r.id}-${r.subject.length}-${r.body.length}`} tpl={r} onSaved={load} />)}</Space>,
      }))} />
    </Card>
  );
}
