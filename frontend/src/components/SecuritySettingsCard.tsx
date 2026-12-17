/**
 * Paramètres › Sécurité (administrateur, version 0.10.0, standard 10.2, écart E115) : adresses qui reçoivent les alertes de sécurité,
 * seuil de refus de connexion en 15 minutes, hôtes admis pour les webhooks malgré une adresse interne ou http. « Envoyer une alerte
 * d'essai » vérifie que les alertes partent. Les dix dernières alertes se lisent ici, sans adresse ni secret.
 */
import { useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Input, InputNumber, Table, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';

interface AlertRow { id: number; kind: string; summary: string | null; sent_count: number; error: string | null; created_at: string }
interface SecuritySettings { alert_emails: string; login_fail_threshold: number; webhook_allowed_hosts: string; mail_ready: boolean; recipients: number; last: AlertRow[] }

export default function SecuritySettingsCard() {
  const { t, hint } = useI18n();
  const [form] = Form.useForm();
  const [data, setData] = useState<SecuritySettings | null>(null);
  const [busy, setBusy] = useState(false);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  useEffect(() => {
    api.get<SecuritySettings>('/settings/security').then((d) => { setData(d); form.setFieldsValue(d); }).catch(() => setData(null));
  }, [form]);

  const save = async (v: SecuritySettings) => {
    setBusy(true);
    try {
      const d = await api.put<SecuritySettings>('/settings/security', { alert_emails: (v.alert_emails || '').trim(), login_fail_threshold: v.login_fail_threshold, webhook_allowed_hosts: (v.webhook_allowed_hosts || '').trim() });
      setData(d); form.setFieldsValue(d); message.success(t('common.saved'));
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const test = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ sent: number }>('/settings/security/test', {});
      message.success(`${t('settings.security.test.sent')} (${r.sent})`);
      setData(await api.get<SecuritySettings>('/settings/security'));
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const state = !data ? null : (data.recipients === 0 ? <Tag color="orange">{t('settings.security.no_recipient')}</Tag>
    : (data.mail_ready ? <Tag color="green">{t('settings.security.ready')}</Tag> : <Tag color="orange">{t('settings.mail.not_ready')}</Tag>));
  return (
    <Card title={t('settings.security')} style={{ maxWidth: 720, marginTop: 16 }} extra={state}>
      <Alert type="info" showIcon style={{ marginBottom: 16 }} message={t('settings.security.help')} />
      <Form form={form} name="security_settings" layout="vertical" onFinish={save} initialValues={{ login_fail_threshold: 10 }}>
        <Form.Item name="alert_emails" tooltip={hint('settings.security.alert_emails')} label={t('settings.security.alert_emails')} rules={[{ max: 2600 }]}><Input autoComplete="off" /></Form.Item>
        <Form.Item name="login_fail_threshold" tooltip={hint('settings.security.login_fail_threshold')} label={t('settings.security.login_fail_threshold')} rules={[{ required: true }]}>
          <InputNumber min={3} max={1000} precision={0} style={{ width: 160 }} />
        </Form.Item>
        <Form.Item name="webhook_allowed_hosts" tooltip={hint('settings.security.webhook_allowed_hosts')} label={t('settings.security.webhook_allowed_hosts')} extra={t('settings.security.webhook_allowed_hosts.extra')} rules={[{ max: 5200 }]}>
          <Input autoComplete="off" />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={busy}>{t('common.save')}</Button>
        <Button style={{ marginLeft: 8 }} onClick={test} loading={busy}>{t('settings.security.test')}</Button>
      </Form>
      <Typography.Title level={2} style={{ fontSize: 16, marginTop: 24 }}>{t('settings.security.last')}</Typography.Title>
      <Table<AlertRow> size="small" rowKey="id" pagination={false} scroll={{ x: 'max-content' }} dataSource={data?.last || []} locale={{ emptyText: t('settings.security.last.none') }}
        columns={[
          { title: t('settings.security.date'), dataIndex: 'created_at', width: 150, render: (v: string) => dayjs.utc(v).local().format('L LT') },
          { title: t('settings.security.kind'), dataIndex: 'kind', render: (v: string) => t(`settings.security.kind.${v}`) },
          { title: t('settings.security.sent'), dataIndex: 'sent_count', width: 150, render: (n: number, r) => (n > 0 ? <Tag color="green">{n}</Tag> : <Tag color="orange">{r.error || t('settings.security.not_sent')}</Tag>) },
        ]} />
    </Card>
  );
}
