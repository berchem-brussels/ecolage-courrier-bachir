/**
 * Relève du courrier électronique et des copieurs (CDC CE-022 à CE-027, CG-012, CI-002), version 0.7.0, étape 12 : réglage par
 * l'administrateur. Locataire et application Entra (flux « client credentials »), secret saisi une fois et jamais réaffiché, boîtes
 * partagées avec leur entité, leur nature (courrier, transfert depuis Outlook, copieur) et le dossier où ranger les courriels traités ;
 * dossier de dépôt des copieurs ; durées du doublon probable et de la purge. « Tester » lit les boîtes sans rien relever.
 */
import { useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Input, InputNumber, Select, Space, Switch, Table, Tag, Typography, message } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';
import { useEntities } from '../hooks';

interface Mailbox { address: string; entity_id: number; kind: 'courrier' | 'transfert' | 'copieur'; folder?: string }
interface Intake {
  enabled: boolean; tenant_id: string; client_id: string; secret_set: boolean; mailboxes: Mailbox[]; depot_enabled: boolean; depot_dir: string;
  dedup_days: number; purge_days: number; queue: { source: string; status: string; n: number }[];
}
interface TestResult { ok: boolean; mailboxes: { address: string; ok: boolean; unread?: number; error?: string }[] }

export default function IntakeSettingsCard() {
  const { t, hint } = useI18n();
  const entities = useEntities();
  const [form] = Form.useForm();
  const [data, setData] = useState<Intake | null>(null);
  const [boxes, setBoxes] = useState<Mailbox[]>([]);
  const [busy, setBusy] = useState(false);
  const [tested, setTested] = useState<TestResult | null>(null);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? `${e.message}${e.details ? ` (${e.details.join(', ')})` : ''}` : t('common.error'));

  const apply = (d: Intake) => { setData(d); setBoxes(d.mailboxes); form.setFieldsValue({ ...d, client_secret: '' }); };
  useEffect(() => { api.get<Intake>('/intake').then(apply).catch(() => setData(null));
  }, []);

  const save = async (v: Intake & { client_secret?: string }) => {
    setBusy(true);
    try {
      apply(await api.put<Intake>('/intake', {
        enabled: !!v.enabled, tenant_id: (v.tenant_id || '').trim(), client_id: (v.client_id || '').trim(), depot_enabled: !!v.depot_enabled,
        dedup_days: v.dedup_days, purge_days: v.purge_days, mailboxes: boxes.filter((b) => b.address.trim()).map((b) => ({ ...b, address: b.address.trim() })),
        ...(v.client_secret ? { client_secret: v.client_secret } : {}),
      }));
      message.success(t('common.saved'));
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const test = async () => {
    setBusy(true);
    try { setTested(await api.post<TestResult>('/intake/test', {})); } catch (e) { fail(e); setTested(null); } finally { setBusy(false); }
  };
  const runNow = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ emails: number; filed: number; depot: number; errors: string[] }>('/intake/run', {});
      message.success(`${t('intake.run.done')} ${r.emails} · ${t('intake.run.depot')} ${r.depot} · ${t('intake.run.filed')} ${r.filed}`);
      if (r.errors.length) message.warning(r.errors.join(' ; '));
      api.get<Intake>('/intake').then(apply).catch(() => {});
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const setBox = (i: number, patch: Partial<Mailbox>) => setBoxes((b) => b.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const waiting = (data?.queue || []).filter((q) => q.status === 'a_enregistrer').reduce((n, q) => n + q.n, 0);

  if (!data) return null;
  return (
    <Card title={t('intake.title')} style={{ maxWidth: 960, marginTop: 16 }}>
      <Alert type="info" showIcon style={{ marginBottom: 16 }} message={t('intake.help')} />
      <Form form={form} layout="vertical" onFinish={save}>
        <Form.Item name="enabled" valuePropName="checked" label={t('intake.enabled')} tooltip={hint('intake.enabled')}><Switch /></Form.Item>
        <Space wrap size={16} style={{ width: '100%' }}>
          <Form.Item name="tenant_id" label={t('intake.tenant_id')} tooltip={hint('intake.tenant_id')} rules={[{ max: 100 }]}><Input autoComplete="off" style={{ width: 320 }} /></Form.Item>
          <Form.Item name="client_id" label={t('intake.client_id')} tooltip={hint('intake.client_id')} rules={[{ max: 100 }]}><Input autoComplete="off" style={{ width: 320 }} /></Form.Item>
          <Form.Item name="client_secret" label={t('intake.client_secret')} tooltip={hint('intake.client_secret')} rules={[{ max: 500 }]}
            extra={data.secret_set ? <Tag color="green">{t('intake.secret.set')}</Tag> : <Tag>{t('intake.secret.unset')}</Tag>}>
            <Input.Password autoComplete="new-password" style={{ width: 320 }} />
          </Form.Item>
        </Space>
        <Typography.Title level={2} style={{ fontSize: 16 }}>{t('intake.mailboxes')}</Typography.Title>
        <Table<Mailbox> rowKey={(_, i) => String(i)} size="small" pagination={false} dataSource={boxes} scroll={{ x: 'max-content' }} locale={{ emptyText: t('intake.mailboxes.none') }}
          columns={[
            { title: t('intake.mailbox.address'), key: 'a', render: (_: unknown, b: Mailbox, i: number) => <Input id={`intake-address-${i}`} autoComplete="off" aria-label={`${t('intake.mailbox.address')} ${i + 1}`} value={b.address} onChange={(e) => setBox(i, { address: e.target.value })} style={{ width: 240 }} /> },
            { title: t('intake.mailbox.entity'), key: 'e', render: (_: unknown, b: Mailbox, i: number) => <Select aria-label={`${t('intake.mailbox.entity')} ${i + 1}`} value={b.entity_id} onChange={(v) => setBox(i, { entity_id: v })} style={{ width: 110 }} options={entities.filter((e) => e.is_active).map((e) => ({ value: e.id, label: e.code }))} /> },
            { title: t('intake.mailbox.kind'), key: 'k', render: (_: unknown, b: Mailbox, i: number) => <Select aria-label={`${t('intake.mailbox.kind')} ${i + 1}`} value={b.kind} onChange={(v) => setBox(i, { kind: v })} style={{ width: 200 }} options={(['courrier', 'transfert', 'copieur'] as const).map((k) => ({ value: k, label: t(`intake.kind.${k}`) }))} /> },
            { title: t('intake.mailbox.folder'), key: 'f', render: (_: unknown, b: Mailbox, i: number) => <Input id={`intake-folder-${i}`} autoComplete="off" aria-label={`${t('intake.mailbox.folder')} ${i + 1}`} value={b.folder || ''} placeholder="Courrier enregistré" onChange={(e) => setBox(i, { folder: e.target.value })} style={{ width: 200 }} /> },
            { title: <span className="sr-only">{t('common.delete')}</span>, key: 'd', render: (_: unknown, b: Mailbox, i: number) => <Button icon={<DeleteOutlined />} aria-label={`${t('common.delete')} ${b.address || i + 1}`} onClick={() => setBoxes((x) => x.filter((_y, j) => j !== i))} /> },
          ]} />
        <Button icon={<PlusOutlined />} style={{ margin: '8px 0 16px' }} onClick={() => setBoxes((b) => [...b, { address: '', entity_id: entities[0]?.id || 1, kind: 'courrier', folder: 'Courrier enregistré' }])}>{t('intake.mailbox.add')}</Button>
        <Form.Item name="depot_enabled" valuePropName="checked" label={t('intake.depot')} tooltip={hint('intake.depot')} extra={`${t('intake.depot.dir')} ${data.depot_dir}/<AC|CPAS>`}><Switch /></Form.Item>
        <Space wrap size={16}>
          <Form.Item name="dedup_days" label={t('intake.dedup_days')} tooltip={hint('intake.dedup_days')} rules={[{ required: true }]}><InputNumber min={1} max={365} precision={0} /></Form.Item>
          <Form.Item name="purge_days" label={t('intake.purge_days')} tooltip={hint('intake.purge_days')} rules={[{ required: true }]}><InputNumber min={7} max={365} precision={0} /></Form.Item>
        </Space>
        <Space wrap>
          <Button type="primary" htmlType="submit" loading={busy}>{t('common.save')}</Button>
          <Button onClick={test} loading={busy}>{t('intake.test')}</Button>
          <Button onClick={runNow} loading={busy}>{t('intake.run')}</Button>
          <Typography.Text type="secondary">{`${t('intake.waiting')} ${waiting}`}</Typography.Text>
        </Space>
      </Form>
      {tested && (
        <Alert style={{ marginTop: 16 }} type={tested.ok ? 'success' : 'error'} showIcon message={tested.ok ? t('intake.test.ok') : t('intake.test.ko')}
          description={<ul style={{ margin: 0 }}>{tested.mailboxes.map((m) => <li key={m.address}>{`${m.address} : ${m.ok ? `${m.unread} ${t('intake.test.unread')}` : m.error}`}</li>)}</ul>} />
      )}
    </Card>
  );
}
