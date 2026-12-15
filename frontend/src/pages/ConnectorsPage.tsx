/**
 * « API et connecteurs » (standard 17.6, CDC CA-008, CI-024, CI-025), version 0.8.0, étapes 19 et 21. Pour l'administrateur.
 * - Points d'accès : adresse de l'API, contrat OpenAPI, adresse du connecteur MCP pour un assistant IA.
 * - Jetons d'application : un jeton par application métier, montré une seule fois, révocable, avec son journal.
 * - Webhooks : abonnement d'une application aux événements du courrier ; secret montré une seule fois ; essai ; historique des envois.
 * - Assistants connectés : qui a relié quel assistant à son compte, avec révocation.
 * Aucun secret n'est réaffiché ; l'écran ne montre aucun contenu de courrier.
 */
import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Checkbox, Descriptions, Form, Input, Modal, Popconfirm, Select, Space, Table, Tabs, Tag, Typography, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';
import { useEntities } from '../hooks';

interface Call { id: number; action: string; status: number; created_at: string; mail_number: string | null }
interface Delivery { id: number; event: string; status: string; attempts: number; http_status: number | null; error: string | null; created_at: string }
interface Token { id: number; name: string; prefix: string; entity_code: string; scopes: string[]; created_at: string; last_used_at: string | null; revoked_at: string | null; token?: string; calls?: Call[] }
interface Hook { id: number; name: string; url: string; events: string[]; entity_id: number | null; entity_code: string | null; is_active: number; last_status: string | null; last_at: string | null; secret?: string;
  deliveries?: Delivery[] }
interface Grant { client_id: string; client_name: string; user_id: number; since: string; last_used_at: string | null; first_name: string; last_name: string; email: string }
export const SCOPES = ['mails:read', 'mails:comment', 'mails:treated', 'mails:link'] as const;
export const EVENTS = ['mail.created', 'mail.updated', 'mail.attributed', 'mail.answered', 'mail.closed', 'mail.cancelled'] as const;
const when = (d: string | null) => (d ? dayjs.utc(d).local().format('L LT') : '');

export default function ConnectorsPage() {
  const { t, hint } = useI18n();
  const entities = useEntities().filter((e) => e.is_active);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [hooks, setHooks] = useState<Hook[]>([]);
  const [grants, setGrants] = useState<Grant[]>([]);
  const [tokenOpen, setTokenOpen] = useState(false);
  const [hookOpen, setHookOpen] = useState(false);
  const [shown, setShown] = useState<{ title: string; label: string; value: string } | null>(null);
  const [journal, setJournal] = useState<Token | null>(null);
  const [history, setHistory] = useState<Hook | null>(null);
  const [tokenForm] = Form.useForm();
  const [hookForm] = Form.useForm();
  const fail = (e: unknown) => message.error(e instanceof ApiError ? `${e.message}${e.details ? ` (${e.details.join(', ')})` : ''}` : t('common.error'));
  const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const load = useCallback(() => {
    api.get<Token[]>('/api-tokens').then((r) => setTokens(list<Token>(r))).catch(() => setTokens([]));
    api.get<Hook[]>('/webhooks').then((r) => setHooks(list<Hook>(r))).catch(() => setHooks([]));
    api.get<Grant[]>('/oauth/grants/all').then((r) => setGrants(list<Grant>(r))).catch(() => setGrants([]));
  }, []);
  useEffect(() => { load(); }, [load]);
  const origin = window.location.origin;

  const createToken = async (v: { name: string; entity_id: number; scopes: string[] }) => {
    try {
      const c = await api.post<Token>('/api-tokens', { name: v.name.trim(), entity_id: v.entity_id, scopes: v.scopes });
      setTokenOpen(false); tokenForm.resetFields(); load();
      setShown({ title: t('conn.token.created'), label: t('conn.token.value'), value: c.token || '' });
    } catch (e) { fail(e); }
  };
  const createHook = async (v: { name: string; url: string; entity_id?: number; events: string[] }) => {
    try {
      const c = await api.post<Hook>('/webhooks', { name: v.name.trim(), url: v.url.trim(), events: v.events, ...(v.entity_id ? { entity_id: v.entity_id } : {}) });
      setHookOpen(false); hookForm.resetFields(); load();
      setShown({ title: t('conn.hook.created'), label: t('conn.hook.secret'), value: c.secret || '' });
    } catch (e) { fail(e); }
  };
  const act = async (fn: () => Promise<unknown>, done: string) => { try { await fn(); message.success(done); load(); } catch (e) { fail(e); } };
  const testHook = async (h: Hook) => {
    try {
      const r = await api.post<{ ok: boolean; http_status: number | null; error: string | null }>(`/webhooks/${h.id}/test`, {});
      if (r.ok) message.success(`${t('conn.hook.test.ok')} (HTTP ${r.http_status})`); else message.warning(`${t('conn.hook.test.ko')} : ${r.error || ''}`);
      load();
    } catch (e) { fail(e); }
  };

  return (
    <div>
      <Typography.Title level={1} style={{ fontSize: 22 }}>{t('nav.connectors')}</Typography.Title>
      <Card>
        <Tabs items={[
          { key: 'points', label: t('conn.tab.points'), children: (
            <>
              <Typography.Paragraph type="secondary">{t('conn.points.intro')}</Typography.Paragraph>
              <Descriptions column={1} bordered size="small" items={[
                { key: 'api', label: t('conn.points.api'), children: <Typography.Text copyable>{`${origin}/api`}</Typography.Text> },
                { key: 'openapi', label: t('conn.points.openapi'), children: <a href="/api/openapi.json" target="_blank" rel="noopener noreferrer">{`${origin}/api/openapi.json`}</a> },
                { key: 'mcp', label: t('conn.points.mcp'), children: <><Typography.Text copyable>{`${origin}/api/mcp`}</Typography.Text><br /><Typography.Text type="secondary">{t('conn.points.mcp.help')}</Typography.Text></> },
                { key: 'int', label: t('conn.points.integration'), children: <><Typography.Text copyable>{`${origin}/api/integration`}</Typography.Text><br /><Typography.Text type="secondary">{t('conn.points.integration.help')}</Typography.Text></> },
                { key: 'state', label: t('conn.points.state'), children: `${tokens.filter((x) => !x.revoked_at).length} ${t('conn.points.state.tokens')} · ${hooks.filter((x) => x.is_active).length} ${t('conn.points.state.hooks')} · ${grants.length} ${t('conn.points.state.grants')}` },
              ]} />
            </>
          ) },
          { key: 'tokens', label: t('conn.tab.tokens'), children: (
            <>
              <Typography.Paragraph type="secondary">{t('conn.token.intro')}</Typography.Paragraph>
              <Button type="primary" icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => { tokenForm.resetFields(); setTokenOpen(true); }}>{t('conn.token.new')}</Button>
              <Table<Token> rowKey="id" size="middle" pagination={false} dataSource={tokens} scroll={{ x: 'max-content' }} locale={{ emptyText: t('conn.token.none') }}
                columns={[
                  { title: t('conn.name'), dataIndex: 'name', key: 'n' },
                  { title: t('conn.entity'), dataIndex: 'entity_code', key: 'e' },
                  { title: t('conn.token.scopes'), key: 's', render: (_: unknown, x: Token) => x.scopes.map((s) => <Tag key={s}>{t(`conn.scope.${s}`)}</Tag>) },
                  { title: t('conn.token.prefix'), key: 'p', render: (_: unknown, x: Token) => `${x.prefix}…` },
                  { title: t('conn.last_used'), key: 'u', render: (_: unknown, x: Token) => when(x.last_used_at) },
                  { title: t('common.status'), key: 'st', render: (_: unknown, x: Token) => (x.revoked_at ? <Tag>{t('conn.token.revoked')}</Tag> : <Tag color="green">{t('common.active')}</Tag>) },
                  { title: t('common.actions'), key: 'a', render: (_: unknown, x: Token) => (
                    <Space>
                      <Button onClick={() => api.get<Token>(`/api-tokens/${x.id}`).then(setJournal).catch(fail)}>{t('conn.token.journal')}</Button>
                      {!x.revoked_at && <Popconfirm title={t('conn.token.revoke.confirm')} okText={t('conn.token.revoke')} cancelText={t('common.cancel')} onConfirm={() => act(() => api.del(`/api-tokens/${x.id}`), t('conn.token.revoked.done'))}><Button danger>{t('conn.token.revoke')}</Button></Popconfirm>}
                    </Space>) },
                ]} />
            </>
          ) },
          { key: 'hooks', label: t('conn.tab.hooks'), children: (
            <>
              <Typography.Paragraph type="secondary">{t('conn.hook.intro')}</Typography.Paragraph>
              <Button type="primary" icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => { hookForm.resetFields(); setHookOpen(true); }}>{t('conn.hook.new')}</Button>
              <Table<Hook> rowKey="id" size="middle" pagination={false} dataSource={hooks} scroll={{ x: 'max-content' }} locale={{ emptyText: t('conn.hook.none') }}
                columns={[
                  { title: t('conn.name'), dataIndex: 'name', key: 'n' },
                  { title: t('conn.hook.url'), dataIndex: 'url', key: 'u' },
                  { title: t('conn.entity'), key: 'e', render: (_: unknown, h: Hook) => h.entity_code || t('conn.entity.all') },
                  { title: t('conn.hook.events'), key: 'ev', render: (_: unknown, h: Hook) => h.events.map((e) => <Tag key={e}>{t(`conn.event.${e}`)}</Tag>) },
                  { title: t('conn.hook.last'), key: 'l', render: (_: unknown, h: Hook) => (h.last_status ? `${h.last_status} · ${when(h.last_at)}` : '') },
                  { title: t('common.status'), key: 'st', render: (_: unknown, h: Hook) => (h.is_active ? <Tag color="green">{t('common.active')}</Tag> : <Tag>{t('common.inactive')}</Tag>) },
                  { title: t('common.actions'), key: 'a', render: (_: unknown, h: Hook) => (
                    <Space wrap>
                      <Button onClick={() => testHook(h)}>{t('conn.hook.test')}</Button>
                      <Button onClick={() => api.get<Hook>(`/webhooks/${h.id}`).then(setHistory).catch(fail)}>{t('conn.hook.history')}</Button>
                      <Button onClick={() => act(() => api.put(`/webhooks/${h.id}`, { is_active: h.is_active ? 0 : 1 }), t('conn.hook.saved'))}>{h.is_active ? t('conn.hook.pause') : t('conn.hook.resume')}</Button>
                      <Popconfirm title={t('conn.hook.remove.confirm')} okText={t('conn.hook.remove')} cancelText={t('common.cancel')} onConfirm={() => act(() => api.del(`/webhooks/${h.id}`), t('conn.hook.removed'))}><Button danger>{t('conn.hook.remove')}</Button></Popconfirm>
                    </Space>) },
                ]} />
            </>
          ) },
          { key: 'grants', label: t('conn.tab.grants'), children: (
            <>
              <Typography.Paragraph type="secondary">{t('conn.grant.intro')}</Typography.Paragraph>
              <Table<Grant> rowKey={(g) => `${g.client_id}-${g.user_id}`} size="middle" pagination={false} dataSource={grants} scroll={{ x: 'max-content' }} locale={{ emptyText: t('conn.grant.none') }}
                columns={[
                  { title: t('conn.grant.person'), key: 'p', render: (_: unknown, g: Grant) => `${g.first_name} ${g.last_name}` },
                  { title: t('conn.grant.client'), dataIndex: 'client_name', key: 'c' },
                  { title: t('conn.grant.since'), key: 's', render: (_: unknown, g: Grant) => when(g.since) },
                  { title: t('conn.last_used'), key: 'u', render: (_: unknown, g: Grant) => when(g.last_used_at) },
                  { title: t('common.actions'), key: 'a', render: (_: unknown, g: Grant) => (
                    <Popconfirm title={t('grant.revoke.confirm')} okText={t('grant.revoke')} cancelText={t('common.cancel')} onConfirm={() => act(() => api.del(`/oauth/grants/all/${g.client_id}/${g.user_id}`), t('grant.revoked'))}><Button danger>{t('grant.revoke')}</Button></Popconfirm>) },
                ]} />
            </>
          ) },
        ]} />
      </Card>

      <Modal open={tokenOpen} title={t('conn.token.new')} okText={t('common.create')} cancelText={t('common.cancel')} onOk={() => tokenForm.submit()} onCancel={() => setTokenOpen(false)} destroyOnClose>
        <Form form={tokenForm} layout="vertical" onFinish={createToken} name="api-token">
          <Form.Item name="name" label={t('conn.token.name')} tooltip={hint('conn.token.name')} rules={[{ required: true, whitespace: true, max: 80 }]}><Input autoComplete="off" /></Form.Item>
          <Form.Item name="entity_id" label={t('conn.entity')} tooltip={hint('conn.token.entity')} rules={[{ required: true }]}>
            <Select aria-label={t('conn.entity')} options={entities.map((e) => ({ value: e.id, label: e.code }))} />
          </Form.Item>
          <Form.Item name="scopes" label={t('conn.token.scopes')} tooltip={hint('conn.token.scopes')} rules={[{ required: true }]}>
            <Checkbox.Group options={SCOPES.map((s) => ({ value: s, label: t(`conn.scope.${s}`) }))} style={{ display: 'grid', gap: 4 }} />
          </Form.Item>
        </Form>
      </Modal>
      <Modal open={hookOpen} title={t('conn.hook.new')} okText={t('common.create')} cancelText={t('common.cancel')} onOk={() => hookForm.submit()} onCancel={() => setHookOpen(false)} destroyOnClose>
        <Form form={hookForm} layout="vertical" onFinish={createHook} name="webhook">
          <Form.Item name="name" label={t('conn.hook.name')} tooltip={hint('conn.hook.name')} rules={[{ required: true, whitespace: true, max: 80 }]}><Input autoComplete="off" /></Form.Item>
          <Form.Item name="url" label={t('conn.hook.url')} tooltip={hint('conn.hook.url')} rules={[{ required: true, whitespace: true, max: 500 }]}><Input autoComplete="off" inputMode="url" /></Form.Item>
          <Form.Item name="entity_id" label={t('conn.entity')} tooltip={hint('conn.hook.entity')}>
            <Select allowClear aria-label={t('conn.entity')} placeholder={t('conn.entity.all')} options={entities.map((e) => ({ value: e.id, label: e.code }))} />
          </Form.Item>
          <Form.Item name="events" label={t('conn.hook.events')} tooltip={hint('conn.hook.events')} rules={[{ required: true }]}>
            <Checkbox.Group options={EVENTS.map((e) => ({ value: e, label: t(`conn.event.${e}`) }))} style={{ display: 'grid', gap: 4 }} />
          </Form.Item>
        </Form>
      </Modal>
      {shown && (
        <Modal open title={shown.title} footer={<Button type="primary" onClick={() => setShown(null)}>{t('conn.shown.close')}</Button>} closable={false} maskClosable={false} onCancel={() => setShown(null)}>
          <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={t('conn.shown.once')} />
          <Typography.Paragraph><strong>{shown.label}</strong></Typography.Paragraph>
          <Typography.Paragraph copyable code style={{ wordBreak: 'break-all' }}>{shown.value}</Typography.Paragraph>
        </Modal>
      )}
      <Modal open={!!journal} title={`${t('conn.token.journal')} : ${journal?.name || ''}`} footer={null} onCancel={() => setJournal(null)} width={720}>
        <Table<Call> size="small" rowKey="id" pagination={{ pageSize: 20, hideOnSinglePage: true }} dataSource={journal?.calls || []} locale={{ emptyText: t('conn.token.journal.none') }}
          columns={[
            { title: t('conn.journal.date'), key: 'd', render: (_: unknown, c: Call) => when(c.created_at) },
            { title: t('conn.journal.action'), key: 'a', render: (_: unknown, c: Call) => t(`conn.action.${c.action}`) },
            { title: t('mail.number'), dataIndex: 'mail_number', key: 'm' },
            { title: t('conn.journal.status'), dataIndex: 'status', key: 's' },
          ]} />
      </Modal>
      <Modal open={!!history} title={`${t('conn.hook.history')} : ${history?.name || ''}`} footer={null} onCancel={() => setHistory(null)} width={720}>
        <Table<Delivery> size="small" rowKey="id" pagination={{ pageSize: 20, hideOnSinglePage: true }} dataSource={history?.deliveries || []} locale={{ emptyText: t('conn.hook.history.none') }}
          columns={[
            { title: t('conn.journal.date'), key: 'd', render: (_: unknown, d: Delivery) => when(d.created_at) },
            { title: t('conn.hook.event'), key: 'e', render: (_: unknown, d: Delivery) => (d.event === 'ping' ? t('conn.event.ping') : t(`conn.event.${d.event}`)) },
            { title: t('common.status'), key: 's', render: (_: unknown, d: Delivery) => <Tag color={d.status === 'ok' ? 'green' : (d.status === 'failed' ? 'red' : 'gold')}>{t(`conn.delivery.${d.status}`)}</Tag> },
            { title: t('conn.hook.attempts'), dataIndex: 'attempts', key: 'a' },
            { title: t('conn.journal.status'), key: 'h', render: (_: unknown, d: Delivery) => d.http_status || d.error || '' },
          ]} />
      </Modal>
    </div>
  );
}
