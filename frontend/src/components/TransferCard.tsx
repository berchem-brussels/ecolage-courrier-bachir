/**
 * Fiche d'un courrier : transfert vers le registre d'une autre entité (version 0.10.0, étape 13, CDC CE-063).
 * Le registre d'origine choisit l'entité et le type de destination (les types sont propres à chaque entité ; celui de même libellé est
 * proposé) et peut laisser une note pour le registre qui reçoit. Le courrier reçoit un numéro dans le registre de destination, l'origine
 * est annulée avec le motif « transféré » et garde le lien. Ensuite, l'expéditeur peut être prévenu par le message « transmission ».
 * La carte montre aussi le lien d'un courrier déjà transféré ou reçu par transfert. Le serveur recontrôle tout.
 */
import { useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Input, Modal, Radio, Select, Typography, message } from 'antd';
import dayjs from 'dayjs';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';
import { pick, RADIOGROUP } from '../labels';
import GroupItem from './GroupItem';
import MessageModal from './MessageModal';
import type { Mail } from './MailDrawer';

export interface MailTransfer {
  id: number; entity_id: number; status: string; confidentiality?: string;
  transferred_to?: number | null; transferred_to_number?: string | null; transferred_to_entity_fr?: string | null; transferred_to_entity_nl?: string | null;
  transferred_from?: number | null; transferred_from_number?: string | null; transferred_at?: string | null; transfer_note?: string | null;
  transferred_by_first_name?: string | null; transferred_by_last_name?: string | null;
  rights?: { transfer?: boolean; message?: boolean };
}
interface Target { id: number; code: string; name_fr: string; name_nl: string | null; proposed_type_id: number | null; types: { id: number; label_fr: string; label_nl: string | null }[] }
interface Options { mail: { id: number; number: string }; targets: Target[] }

export default function TransferCard({ mail, onChanged }: { mail: Mail & MailTransfer; onChanged: (m: Mail) => void }) {
  const { t, lang, hint } = useI18n();
  const [form] = Form.useForm();
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState<Options | null>(null);
  const [busy, setBusy] = useState(false);
  const [inform, setInform] = useState(false);
  const entityId = Form.useWatch('entity_id', form);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));
  const target = opts?.targets.find((x) => x.id === entityId) || null;

  useEffect(() => {
    if (!open) return;
    api.get<Options>(`/mails/${mail.id}/transfer`).then((o) => {
      setOpts(o);
      const first = o.targets[0];
      form.setFieldsValue({ entity_id: first?.id, type_id: first?.proposed_type_id ?? undefined, note: '' });
    }).catch((e) => { fail(e); setOpen(false); });
  }, [open, mail.id, form]);

  const submit = async (v: { entity_id: number; type_id: number; note?: string }) => {
    setBusy(true);
    try {
      const r = await api.post<{ mail: Mail; to: { number: string; entity_code: string } }>(`/mails/${mail.id}/transfer`, { entity_id: v.entity_id, type_id: v.type_id, ...(v.note?.trim() ? { note: v.note.trim() } : {}) });
      message.success(`${t('transfer.done')} ${r.to.number}`);
      setOpen(false);
      onChanged(r.mail);
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const by = [mail.transferred_by_first_name, mail.transferred_by_last_name].filter(Boolean).join(' ');
  const when = mail.transferred_at ? dayjs.utc(mail.transferred_at).local().format('L LT') : '';
  if (mail.transferred_to) {
    const to = pick({ x_fr: mail.transferred_to_entity_fr || '', x_nl: mail.transferred_to_entity_nl || mail.transferred_to_entity_fr || '' }, 'x', lang);
    return (
      <Card size="small" title={t('transfer.title')} style={{ marginBottom: 16 }}>
        <Alert type="info" showIcon message={`${t('transfer.sent')} ${to} : ${mail.transferred_to_number}`} description={`${when}${by ? ` · ${by}` : ''}${mail.transfer_note ? ` · ${mail.transfer_note}` : ''}`} />
        {mail.rights?.message && <Button style={{ marginTop: 8 }} onClick={() => setInform(true)}>{t('transfer.inform')}</Button>}
        {inform && <MessageModal mailId={mail.id} code="transmission" initialExtra={to} onClose={() => setInform(false)} onChanged={() => undefined} />}
      </Card>
    );
  }
  if (mail.transferred_from) {
    return (
      <Card size="small" title={t('transfer.title')} style={{ marginBottom: 16 }}>
        <Alert type="info" showIcon message={`${t('transfer.received')} ${mail.transferred_from_number}`} description={`${when}${by ? ` · ${by}` : ''}${mail.transfer_note ? ` · ${mail.transfer_note}` : ''}`} />
      </Card>
    );
  }
  if (!mail.rights?.transfer) return null;
  return (
    <Card size="small" title={t('transfer.title')} style={{ marginBottom: 16 }}>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>{t('transfer.help')}</Typography.Paragraph>
      <Button onClick={() => setOpen(true)}>{t('transfer.open')}</Button>
      <Modal open={open} title={t('transfer.modal')} onCancel={() => setOpen(false)} okText={t('transfer.confirm')} cancelText={t('common.cancel')}
        okButtonProps={{ loading: busy, disabled: !opts || opts.targets.length === 0 }} onOk={() => form.submit()} destroyOnHidden>
        {opts && opts.targets.length === 0 && <Alert type="warning" showIcon message={t('transfer.none')} />}
        <Alert type="info" showIcon style={{ marginBottom: 12 }} message={t('transfer.modal.help')} />
        <Form form={form} name="mail_transfer" layout="vertical" onFinish={submit}>
          <GroupItem name="entity_id" label={t('transfer.entity')} tooltip={hint('transfer.entity')} rules={[{ required: true }]}>
            <Radio.Group aria-label={t('transfer.entity')} {...RADIOGROUP} optionType="button"
              onChange={(e) => { const x = opts?.targets.find((y) => y.id === e.target.value); form.setFieldsValue({ type_id: x?.proposed_type_id ?? undefined }); }}
              options={(opts?.targets || []).map((x) => ({ value: x.id, label: pick({ x_fr: x.name_fr, x_nl: x.name_nl || x.name_fr }, 'x', lang) }))} />
          </GroupItem>
          {/* Règle par validateur : « required » poserait aria-required sur le cadre du Select, qui n'a pas de rôle (axe). */}
          <Form.Item name="type_id" label={t('transfer.type')} tooltip={hint('transfer.type')} rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error(t('transfer.type')))) }]}>
            <Select aria-label={t('transfer.type')} showSearch optionFilterProp="label" options={(target?.types || []).map((x) => ({ value: x.id, label: pick(x, 'label', lang) }))} />
          </Form.Item>
          <Form.Item name="note" label={t('transfer.note')} tooltip={hint('transfer.note')} rules={[{ max: 1000 }]}>
            <Input.TextArea autoComplete="off" rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
