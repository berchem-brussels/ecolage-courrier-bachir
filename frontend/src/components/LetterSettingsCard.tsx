/**
 * Lettre et circuit du courrier sortant d'une entité (CDC CE-014, CE-102), montés dans « Types de courrier » : en-tête, pied de page, formule
 * finale et signature de la lettre, en français et en néerlandais ; et l'exigence (ou non) d'une validation par le responsable du service.
 * Gestionnaire du registre. Le circuit est vide par défaut : un brouillon soumis est validé tout de suite.
 */
import { useCallback, useEffect, useState } from 'react';
import { Button, Card, Form, Input, Switch, Tabs, Typography, message } from 'antd';
import api, { ApiError, qs } from '../api';
import { useI18n } from '../contexts/I18nContext';

interface Tpl { entity_id: number; lang: 'fr' | 'nl'; header: string; footer: string; closing: string; signature: string; is_default: boolean }

function LangForm({ tpl, onSaved }: { tpl: Tpl; onSaved: () => void }) {
  const { t, hint } = useI18n();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => { form.setFieldsValue(tpl); }, [tpl, form]);
  const save = async (v: Record<string, string>) => {
    setBusy(true);
    try { await api.put(`/letter-templates/${tpl.entity_id}/${tpl.lang}`, { header: v.header || '', footer: v.footer || '', closing: v.closing || '', signature: v.signature || '' }); message.success(t('common.saved')); onSaved(); } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); } finally { setBusy(false); }
  };
  return (
    <Form form={form} name={`letter_${tpl.lang}`} layout="vertical" onFinish={save} style={{ maxWidth: 640 }}>
      <Form.Item name="header" tooltip={hint('letter.header')} label={t('letter.header')} rules={[{ max: 500 }]}><Input.TextArea autoComplete="off" rows={2} /></Form.Item>
      <Form.Item name="closing" tooltip={hint('letter.closing')} label={t('letter.closing')} rules={[{ max: 300 }]}><Input autoComplete="off" /></Form.Item>
      <Form.Item name="signature" tooltip={hint('letter.signature')} label={t('letter.signature')} rules={[{ max: 500 }]}><Input.TextArea autoComplete="off" rows={2} /></Form.Item>
      <Form.Item name="footer" tooltip={hint('letter.footer')} label={t('letter.footer')} rules={[{ max: 500 }]}><Input.TextArea autoComplete="off" rows={2} /></Form.Item>
      <Button type="primary" htmlType="submit" loading={busy}>{t('common.save')}</Button>
    </Form>
  );
}

export default function LetterSettingsCard({ entityId }: { entityId: number }) {
  const { t, hint } = useI18n();
  const [rows, setRows] = useState<Tpl[]>([]);
  const [required, setRequired] = useState(false);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));
  const load = useCallback(async () => {
    try {
      const r = await api.get<Tpl[]>(`/letter-templates${qs({ entity_id: entityId })}`);
      setRows(Array.isArray(r) ? r : []);
      setRequired((await api.get<{ validation_required: boolean }>(`/outgoing-settings/${entityId}`)).validation_required);
    } catch (e) { fail(e); }
  }, [entityId, t]);
  useEffect(() => { load(); }, [load]);
  const toggle = async (v: boolean) => {
    try { const r = await api.put<{ validation_required: boolean }>(`/outgoing-settings/${entityId}`, { validation_required: v }); setRequired(r.validation_required); message.success(t('common.saved')); } catch (e) { fail(e); }
  };
  return (
    <Card title={t('letter.title')} style={{ marginTop: 16 }}>
      <Typography.Paragraph type="secondary">{t('letter.help')}</Typography.Paragraph>
      <Form layout="vertical" name="outgoing_circuit">
        <Form.Item tooltip={hint('letter.circuit')} label={t('letter.circuit')} htmlFor="letter-circuit"><Switch id="letter-circuit" checked={required} onChange={toggle} /></Form.Item>
      </Form>
      <Tabs items={rows.map((r) => ({ key: r.lang, label: t(`lang.${r.lang}`), children: <LangForm tpl={r} onSaved={load} /> }))} />
    </Card>
  );
}
