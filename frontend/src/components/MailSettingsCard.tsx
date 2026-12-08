/**
 * Paramètres › Messagerie sortante (administrateur, CDC CE-091, CP-001) : serveur SMTP, port, sécurité, compte, adresse d'expédition.
 * Le mot de passe est chiffré par le serveur et jamais renvoyé : laissé vide, il est conservé. « Envoyer un message d'essai » vérifie la
 * messagerie avant de s'en servir pour les accusés de réception.
 */
import { useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Input, InputNumber, Radio, Space, Tag, Typography, message } from 'antd';
import api, { ApiError } from '../api';
import GroupItem from './GroupItem';
import { RADIOGROUP } from '../labels';
import { useI18n } from '../contexts/I18nContext';

interface MailSettings { transport: 'aucun' | 'smtp'; smtp_host: string; smtp_port: number; smtp_secure: 'starttls' | 'tls' | 'aucun'; smtp_user: string; password_set: boolean; from_address: string; from_name: string; ready: boolean }

export default function MailSettingsCard() {
  const { t, hint } = useI18n();
  const [form] = Form.useForm();
  const [testForm] = Form.useForm();
  const [data, setData] = useState<MailSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  useEffect(() => {
    api.get<MailSettings>('/settings/mail').then((d) => { setData(d); form.setFieldsValue(d); }).catch(() => setData(null));
  }, [form]);

  const save = async (v: MailSettings & { smtp_password?: string }) => {
    setBusy(true);
    try {
      const d = await api.put<MailSettings>('/settings/mail', {
        transport: v.transport, smtp_host: (v.smtp_host || '').trim(), smtp_port: v.smtp_port, smtp_secure: v.smtp_secure, smtp_user: (v.smtp_user || '').trim(),
        from_address: (v.from_address || '').trim(), from_name: (v.from_name || '').trim(), ...(v.smtp_password ? { smtp_password: v.smtp_password } : {}),
      });
      setData(d); form.setFieldsValue({ ...d, smtp_password: '' }); message.success(t('common.saved'));
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const test = async (v: { to?: string }) => {
    setBusy(true);
    try { await api.post('/settings/mail/test', v.to?.trim() ? { to: v.to.trim() } : {}); message.success(t('settings.mail.test.sent')); } catch (e) { fail(e); } finally { setBusy(false); }
  };

  return (
    <Card title={t('settings.mail')} style={{ maxWidth: 720, marginTop: 16 }} extra={data ? <Tag color={data.ready ? 'green' : 'orange'}>{data.ready ? t('settings.mail.ready') : t('settings.mail.not_ready')}</Tag> : null}>
      <Alert type="info" showIcon style={{ marginBottom: 16 }} message={t('settings.mail.help')} />
      <Form form={form} name="mail_settings" layout="vertical" onFinish={save} initialValues={{ transport: 'aucun', smtp_port: 587, smtp_secure: 'starttls' }}>
        <GroupItem name="transport" label={t('settings.mail.transport')} tooltip={hint('settings.mail.transport')}>
          <Radio.Group aria-label={t('settings.mail.transport')} {...RADIOGROUP} optionType="button" options={[{ value: 'aucun', label: t('settings.mail.transport.aucun') }, { value: 'smtp', label: t('settings.mail.transport.smtp') }]} />
        </GroupItem>
        <Form.Item name="smtp_host" tooltip={hint('settings.mail.host')} label={t('settings.mail.host')} rules={[{ max: 200 }]}><Input autoComplete="off" /></Form.Item>
        <Space wrap align="start">
          <Form.Item name="smtp_port" tooltip={hint('settings.mail.port')} label={t('settings.mail.port')} rules={[{ required: true }]}><InputNumber min={1} max={65535} precision={0} /></Form.Item>
          <GroupItem name="smtp_secure" label={t('settings.mail.secure')} tooltip={hint('settings.mail.secure')}>
            <Radio.Group aria-label={t('settings.mail.secure')} {...RADIOGROUP} optionType="button" options={[{ value: 'starttls', label: 'STARTTLS' }, { value: 'tls', label: 'TLS' }, { value: 'aucun', label: t('settings.mail.secure.none') }]} />
          </GroupItem>
        </Space>
        <Form.Item name="smtp_user" tooltip={hint('settings.mail.user')} label={t('settings.mail.user')} rules={[{ max: 200 }]}><Input autoComplete="off" /></Form.Item>
        <Form.Item name="smtp_password" tooltip={hint('settings.mail.password')} label={t('settings.mail.password')} extra={data?.password_set ? t('settings.mail.password.kept') : undefined}>
          <Input.Password autoComplete="new-password" placeholder={data?.password_set ? '••••••••' : undefined} />
        </Form.Item>
        <Form.Item name="from_address" tooltip={hint('settings.mail.from_address')} label={t('settings.mail.from_address')} rules={[{ max: 200 }]}><Input autoComplete="off" /></Form.Item>
        <Form.Item name="from_name" tooltip={hint('settings.mail.from_name')} label={t('settings.mail.from_name')} rules={[{ max: 200 }]}><Input autoComplete="off" /></Form.Item>
        <Button type="primary" htmlType="submit" loading={busy}>{t('common.save')}</Button>
      </Form>
      <Typography.Title level={2} style={{ fontSize: 16, marginTop: 24 }}>{t('settings.mail.test')}</Typography.Title>
      <Form form={testForm} name="mail_test" layout="inline" onFinish={test} style={{ rowGap: 8 }}>
        <Form.Item name="to" tooltip={hint('settings.mail.test_to')} label={t('settings.mail.test_to')}><Input autoComplete="off" /></Form.Item>
        <Button htmlType="submit" loading={busy}>{t('settings.mail.test.send')}</Button>
      </Form>
    </Card>
  );
}
