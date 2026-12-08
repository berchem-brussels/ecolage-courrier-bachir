/**
 * Prolongation d'une échéance avec motif (CDC CE-078) : registre de l'entité et responsable du service traitant. La carte n'existe
 * que si le serveur annonce le droit (rights.extend_due) ; la nouvelle date doit être postérieure à l'échéance actuelle, le motif est
 * obligatoire et gardé à l'historique, la date d'origine reste visible.
 */
import { useState } from 'react';
import { Button, Card, DatePicker, Form, Input, Typography, message } from 'antd';
import dayjs from 'dayjs';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';
import type { Mail } from './MailDrawer';
import DueTag from './DueTag';

export interface MailDue { due_date?: string | null; due_original?: string | null; late?: boolean; rights?: { extend_due?: boolean } }

export default function DueCard({ mail, onChanged }: { mail: Mail & MailDue; onChanged: (m: Mail) => void }) {
  const { t, hint } = useI18n();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  if (!mail.due_date) return null;
  const can = !!mail.rights?.extend_due;

  const save = async (v: { due_date: dayjs.Dayjs; reason: string }) => {
    setBusy(true);
    try {
      await api.put(`/mails/${mail.id}/due`, { due_date: v.due_date.format('YYYY-MM-DD'), reason: v.reason.trim() });
      message.success(t('due.extended.ok'));
      form.resetFields();
      onChanged(await api.get<Mail>(`/mails/${mail.id}`));
    } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); } finally { setBusy(false); }
  };

  return (
    <Card size="small" title={t('due.card')} style={{ marginBottom: 16 }}>
      <Typography.Paragraph style={{ marginBottom: can ? 12 : 0 }}><strong>{t('mail.due')} : </strong><DueTag m={mail} /></Typography.Paragraph>
      {can && (
        <Form form={form} name="due" layout="vertical" onFinish={save}>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>{t('due.help')}</Typography.Paragraph>
          <Form.Item name="due_date" tooltip={hint('due.new_date')} label={t('due.new_date')} rules={[{ required: true }]}>
            <DatePicker format="DD/MM/YYYY" disabledDate={(d) => !!mail.due_date && !d.isAfter(dayjs(mail.due_date), 'day')} />
          </Form.Item>
          <Form.Item name="reason" tooltip={hint('due.reason')} label={t('due.reason')} rules={[{ required: true, whitespace: true, max: 500 }]}><Input.TextArea autoComplete="off" rows={2} maxLength={500} /></Form.Item>
          <Button type="primary" htmlType="submit" loading={busy}>{t('due.extend')}</Button>
        </Form>
      )}
    </Card>
  );
}
