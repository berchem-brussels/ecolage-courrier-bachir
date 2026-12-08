/**
 * Correction de la date de réception avec motif (CDC CE-044) : registre de l'entité. La carte n'existe que si le serveur annonce le droit
 * (rights.correct_date). La date d'enregistrement posée par le serveur ne se modifie jamais ; le numéro non plus, donc la date corrigée
 * doit rester dans l'année du numéro et ne peut pas être dans le futur. Le motif est obligatoire et se lit à l'historique.
 */
import { useState } from 'react';
import { Button, Card, DatePicker, Form, Input, Typography, message } from 'antd';
import dayjs from 'dayjs';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';
import type { Mail } from './MailDrawer';

export interface MailReceived { year?: number; received_date: string; rights?: { correct_date?: boolean } }

export default function ReceivedDateCard({ mail, onChanged }: { mail: Mail & MailReceived; onChanged: (m: Mail) => void }) {
  const { t, hint } = useI18n();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  if (!mail.rights?.correct_date) return null;
  const year = mail.year || Number(String(mail.number).split('-')[1]) || dayjs().year();

  const save = async (v: { received_date: dayjs.Dayjs; reason: string }) => {
    setBusy(true);
    try {
      await api.put(`/mails/${mail.id}/received-date`, { received_date: v.received_date.format('YYYY-MM-DD'), reason: v.reason.trim() });
      message.success(t('rdate.done'));
      form.resetFields();
      onChanged(await api.get<Mail>(`/mails/${mail.id}`));
    } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); } finally { setBusy(false); }
  };

  return (
    <Card size="small" title={t('rdate.title')} style={{ marginBottom: 16 }}>
      <Typography.Paragraph><strong>{t('mail.received_date')} : </strong>{dayjs(mail.received_date).format('L')}</Typography.Paragraph>
      <Typography.Paragraph type="secondary">{t('rdate.help')} {year}.</Typography.Paragraph>
      <Form form={form} name="rdate" layout="vertical" onFinish={save}>
        <Form.Item name="received_date" tooltip={hint('rdate.new')} label={t('rdate.new')} rules={[{ required: true }]}>
          <DatePicker format="DD/MM/YYYY" disabledDate={(d) => d.isAfter(dayjs(), 'day') || d.year() !== year || d.isSame(dayjs(mail.received_date), 'day')} />
        </Form.Item>
        <Form.Item name="reason" tooltip={hint('rdate.reason')} label={t('rdate.reason')} rules={[{ required: true, whitespace: true, max: 500 }]}><Input.TextArea autoComplete="off" rows={2} maxLength={500} /></Form.Item>
        <Button htmlType="submit" loading={busy}>{t('rdate.save')}</Button>
      </Form>
    </Card>
  );
}
