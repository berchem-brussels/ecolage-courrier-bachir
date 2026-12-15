/**
 * Circuits de visa (CDC CE-064, CE-065) et règles de proposition du type et du service (CE-047), version 0.7.0, étape 14.
 * Pour l'administrateur et le gestionnaire d'une entité. Un circuit vise un type de courrier, un service, ou les deux, et suit ses étapes dans
 * l'ordre (visa, prise de connaissance, validation) ; une règle propose le type ou le service à l'enregistrement d'après l'expéditeur, un mot
 * de l'objet ou la boîte de réception, sans IA. Le circuit par défaut est vide : sans circuit, rien ne change.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tabs, Tag, Typography, message } from 'antd';
import { DeleteOutlined, MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import api, { ApiError, qs } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useEntities } from '../hooks';
import { pick } from '../labels';
import { ContactPicker } from '../components/ContactForm';

interface Step { position?: number; kind: 'visa' | 'connaissance' | 'validation'; actor: 'user' | 'secretariat' | 'chef_service'; actor_user_id?: number | null; actor_first_name?: string | null; actor_last_name?: string | null; label_fr: string; label_nl?: string | null }
interface Circuit { id: number; entity_id: number; name_fr: string; name_nl: string | null; type_id: number | null; service_id: number | null; type_label_fr: string | null; type_label_nl: string | null; service_name_fr: string | null; service_name_nl: string | null; is_active: number; running: number; steps: Step[] }
interface Rule { id: number; entity_id: number; position: number; match_kind: 'sender' | 'subject' | 'mailbox'; match_value: string | null; sender_contact_id: number | null; sender_name: string | null; sender_first_name: string | null; type_id: number | null; type_label_fr: string | null; type_label_nl: string | null; service_id: number | null; service_name_fr: string | null; service_name_nl: string | null; is_active: number }
interface Option { id: number; label_fr?: string; label_nl?: string | null; name_fr?: string; name_nl?: string | null }
interface Person { id: number; first_name: string; last_name: string }

export default function CircuitsPage() {
  const { t, lang, hint } = useI18n();
  const { isAdmin, user } = useAuth();
  const entities = useEntities();
  const allowed = useMemo(() => entities.filter((e) => e.is_active && (isAdmin || (user?.entity_roles || []).some((r) => r.entity_id === e.id && r.role === 'gestionnaire'))), [entities, isAdmin, user]);
  const [entityId, setEntityId] = useState<number | undefined>();
  const [circuits, setCircuits] = useState<Circuit[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [types, setTypes] = useState<Option[]>([]);
  const [services, setServices] = useState<Option[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [editing, setEditing] = useState<Circuit | 'new' | null>(null);
  const [ruleOpen, setRuleOpen] = useState(false);
  const [cancelling, setCancelling] = useState<Circuit | null>(null);
  const [reason, setReason] = useState('');
  const [form] = Form.useForm();
  const [ruleForm] = Form.useForm();
  const kind = Form.useWatch('match_kind', ruleForm);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? `${e.message}${e.details ? ` (${e.details.join(', ')})` : ''}` : t('common.error'));

  useEffect(() => { if (!entityId && allowed.length) setEntityId(allowed[0].id); }, [allowed, entityId]);
  const load = useCallback(() => {
    if (!entityId) return;
    api.get<Circuit[]>(`/circuits${qs({ entity_id: entityId })}`).then((r) => setCircuits(Array.isArray(r) ? r : [])).catch(fail);
    api.get<Rule[]>(`/proposal-rules${qs({ entity_id: entityId })}`).then((r) => setRules(Array.isArray(r) ? r : [])).catch(fail);
    api.page<Option>(`/mail-types${qs({ entity_id: entityId, is_active: 1, limit: 200 })}`).then((r) => setTypes(r.data)).catch(() => setTypes([]));
    api.page<Option>(`/services${qs({ entity_id: entityId, is_active: 1, limit: 200 })}`).then((r) => setServices(r.data)).catch(() => setServices([]));
    api.get<Person[]>(`/mails/designable-users${qs({ entity_id: entityId })}`).then((r) => setPeople(Array.isArray(r) ? r : [])).catch(() => setPeople([]));
   
  }, [entityId]);
  useEffect(() => { load(); }, [load]);

  const typeLabel = (id: number | null) => { const x = types.find((o) => o.id === id); return x ? pick({ x_fr: x.label_fr, x_nl: x.label_nl }, 'x', lang) : null; };
  const serviceLabel = (id: number | null) => { const x = services.find((o) => o.id === id); return x ? pick({ x_fr: x.name_fr, x_nl: x.name_nl }, 'x', lang) : null; };
  const actorLabel = (s: Step) => (s.actor === 'user' ? `${s.actor_first_name || ''} ${s.actor_last_name || ''}`.trim() || t('circuit.actor.user') : t(`circuit.actor.${s.actor}`));

  const openEdit = (c: Circuit | 'new') => {
    setEditing(c);
    form.resetFields();
    form.setFieldsValue(c === 'new' ? { steps: [{ kind: 'visa', actor: 'secretariat', label_fr: '' }] } : { ...c, steps: c.steps.map((s) => ({ kind: s.kind, actor: s.actor, actor_user_id: s.actor_user_id || undefined, label_fr: s.label_fr, label_nl: s.label_nl || '' })) });
  };
  const saveCircuit = async (v: { name_fr: string; name_nl?: string; type_id?: number; service_id?: number; steps: Step[] }) => {
    const steps = v.steps.map((s) => ({ kind: s.kind, actor: s.actor, label_fr: s.label_fr.trim(), ...(s.label_nl ? { label_nl: s.label_nl.trim() } : {}), ...(s.actor === 'user' ? { actor_user_id: s.actor_user_id } : {}) }));
    try {
      if (editing === 'new') await api.post('/circuits', { entity_id: entityId, name_fr: v.name_fr.trim(), ...(v.name_nl ? { name_nl: v.name_nl.trim() } : {}), ...(v.type_id ? { type_id: v.type_id } : {}), ...(v.service_id ? { service_id: v.service_id } : {}), steps });
      else if (editing) {
        const sameSteps = JSON.stringify(steps) === JSON.stringify(editing.steps.map((s) => ({ kind: s.kind, actor: s.actor, label_fr: s.label_fr, ...(s.label_nl ? { label_nl: s.label_nl } : {}), ...(s.actor === 'user' ? { actor_user_id: s.actor_user_id } : {}) })));
        await api.put(`/circuits/${editing.id}`, { name_fr: v.name_fr.trim(), name_nl: v.name_nl || '', type_id: v.type_id || null, service_id: v.service_id || null, ...(sameSteps ? {} : { steps }) });
      }
      message.success(t('common.saved'));
      setEditing(null);
      load();
    } catch (e) { fail(e); }
  };
  const cancelCircuit = async () => {
    if (!cancelling || !reason.trim()) return;
    try { await api.del(`/circuits/${cancelling.id}`, { reason: reason.trim() }); setCancelling(null); setReason(''); load(); } catch (e) { fail(e); }
  };
  const saveRule = async (v: { position: number; match_kind: Rule['match_kind']; match_value?: string; sender_contact_id?: number; type_id?: number; service_id?: number }) => {
    try {
      await api.post('/proposal-rules', { entity_id: entityId, position: v.position, match_kind: v.match_kind, ...(v.match_kind === 'sender' ? { sender_contact_id: v.sender_contact_id } : { match_value: (v.match_value || '').trim() }), ...(v.type_id ? { type_id: v.type_id } : {}), ...(v.service_id ? { service_id: v.service_id } : {}) });
      message.success(t('common.saved'));
      setRuleOpen(false);
      load();
    } catch (e) { fail(e); }
  };
  const deleteRule = async (r: Rule) => { try { await api.del(`/proposal-rules/${r.id}`); load(); } catch (e) { fail(e); } };

  if (allowed.length === 0) return (<div><Typography.Title level={1} style={{ fontSize: 22 }}>{t('nav.circuits')}</Typography.Title><Alert type="info" showIcon message={t('circuit.norole')} /></div>);

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <Typography.Title level={1} style={{ fontSize: 22, margin: 0 }}>{t('nav.circuits')}</Typography.Title>
        <Select aria-label={t('circuit.entity')} value={entityId} onChange={setEntityId} style={{ width: 140 }} options={allowed.map((e) => ({ value: e.id, label: e.code }))} />
      </div>
      <Card>
        <Tabs items={[
          { key: 'circuits', label: t('circuit.tab.circuits'), children: (
            <>
              <Typography.Paragraph type="secondary">{t('circuit.intro')}</Typography.Paragraph>
              <Button type="primary" icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => openEdit('new')}>{t('circuit.new')}</Button>
              <Table<Circuit> rowKey="id" size="middle" pagination={false} dataSource={circuits} scroll={{ x: 'max-content' }} locale={{ emptyText: t('circuit.none') }}
                columns={[
                  { title: t('circuit.name'), key: 'n', render: (_: unknown, c: Circuit) => pick({ x_fr: c.name_fr, x_nl: c.name_nl }, 'x', lang) },
                  { title: t('circuit.target'), key: 'tg', render: (_: unknown, c: Circuit) => [c.type_id ? `${t('circuit.type')} : ${typeLabel(c.type_id) || pick({ x_fr: c.type_label_fr || '', x_nl: c.type_label_nl }, 'x', lang)}` : null, c.service_id ? `${t('circuit.service')} : ${serviceLabel(c.service_id) || pick({ x_fr: c.service_name_fr || '', x_nl: c.service_name_nl }, 'x', lang)}` : null].filter(Boolean).join(' · ') },
                  { title: t('circuit.steps'), key: 's', render: (_: unknown, c: Circuit) => c.steps.map((s) => `${s.position}. ${t(`circuit.kind.${s.kind}`)} (${actorLabel(s)})`).join(' → ') },
                  { title: t('circuit.running'), dataIndex: 'running', key: 'r' },
                  { title: t('common.status'), key: 'st', render: (_: unknown, c: Circuit) => (c.is_active ? <Tag color="green">{t('common.active')}</Tag> : <Tag>{t('common.inactive')}</Tag>) },
                  { title: t('common.actions'), key: 'a', render: (_: unknown, c: Circuit) => (c.is_active ? <Space><Button onClick={() => openEdit(c)}>{t('common.edit')}</Button><Button danger onClick={() => setCancelling(c)}>{t('common.deactivate')}</Button></Space> : null) },
                ]} />
            </>
          ) },
          { key: 'rules', label: t('circuit.tab.rules'), children: (
            <>
              <Typography.Paragraph type="secondary">{t('rule.intro')}</Typography.Paragraph>
              <Button type="primary" icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => { ruleForm.resetFields(); ruleForm.setFieldsValue({ position: 100, match_kind: 'subject' }); setRuleOpen(true); }}>{t('rule.new')}</Button>
              <Table<Rule> rowKey="id" size="middle" pagination={false} dataSource={rules} scroll={{ x: 'max-content' }} locale={{ emptyText: t('rule.none') }}
                columns={[
                  { title: t('rule.position'), dataIndex: 'position', key: 'p' },
                  { title: t('rule.match'), key: 'm', render: (_: unknown, r: Rule) => `${t(`rule.kind.${r.match_kind}`)} : ${r.match_kind === 'sender' ? [r.sender_first_name, r.sender_name].filter(Boolean).join(' ') : r.match_value}` },
                  { title: t('rule.type'), key: 't', render: (_: unknown, r: Rule) => (r.type_id ? (typeLabel(r.type_id) || r.type_label_fr) : '-') },
                  { title: t('rule.service'), key: 's', render: (_: unknown, r: Rule) => (r.service_id ? (serviceLabel(r.service_id) || r.service_name_fr) : '-') },
                  { title: t('common.actions'), key: 'a', render: (_: unknown, r: Rule) => <Popconfirm title={t('rule.delete.confirm')} okText={t('yes')} cancelText={t('no')} onConfirm={() => deleteRule(r)}><Button icon={<DeleteOutlined />} aria-label={`${t('rule.delete')} ${r.position}`}>{t('rule.delete')}</Button></Popconfirm> },
                ]} />
            </>
          ) },
        ]} />
      </Card>

      <Modal open={!!editing} width={760} title={editing === 'new' ? t('circuit.new') : t('circuit.edit')} okText={t('common.save')} cancelText={t('common.cancel')} onOk={() => form.submit()} onCancel={() => setEditing(null)} destroyOnClose>
        {editing && editing !== 'new' && editing.running > 0 && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={t('circuit.in_use')} />}
        <Form form={form} layout="vertical" onFinish={saveCircuit}>
          <Space wrap size={16}>
            <Form.Item name="name_fr" label={t('circuit.name_fr')} tooltip={hint('circuit.name_fr')} rules={[{ required: true, whitespace: true, max: 120 }]}><Input autoComplete="off" style={{ width: 300 }} /></Form.Item>
            <Form.Item name="name_nl" label={t('circuit.name_nl')} tooltip={hint('circuit.name_nl')} rules={[{ max: 120 }]}><Input autoComplete="off" style={{ width: 300 }} /></Form.Item>
          </Space>
          <Space wrap size={16}>
            <Form.Item name="type_id" label={t('circuit.type')} tooltip={hint('circuit.type')}><Select allowClear aria-label={t('circuit.type')} style={{ width: 300 }} options={types.map((o) => ({ value: o.id, label: pick({ x_fr: o.label_fr, x_nl: o.label_nl }, 'x', lang) }))} /></Form.Item>
            <Form.Item name="service_id" label={t('circuit.service')} tooltip={hint('circuit.service')}><Select allowClear showSearch optionFilterProp="label" aria-label={t('circuit.service')} style={{ width: 300 }} options={services.map((o) => ({ value: o.id, label: pick({ x_fr: o.name_fr, x_nl: o.name_nl }, 'x', lang) }))} /></Form.Item>
          </Space>
          <Typography.Title level={2} style={{ fontSize: 16 }}>{t('circuit.steps')}</Typography.Title>
          <Form.List name="steps">
            {(fields, { add, remove }) => (
              <>
                {fields.map((f, i) => (
                  <Card key={f.key} size="small" style={{ marginBottom: 8 }} title={`${t('circuit.step')} ${i + 1}`}
                    extra={fields.length > 1 ? <Button type="text" icon={<MinusCircleOutlined />} aria-label={`${t('circuit.step.remove')} ${i + 1}`} onClick={() => remove(f.name)} /> : null}>
                    <Space wrap size={12}>
                      <Form.Item name={[f.name, 'kind']} label={t('circuit.kind')} tooltip={hint('circuit.kind')} rules={[{ required: true }]}><Select aria-label={`${t('circuit.kind')} ${i + 1}`} style={{ width: 200 }} options={(['visa', 'connaissance', 'validation'] as const).map((k) => ({ value: k, label: t(`circuit.kind.${k}`) }))} /></Form.Item>
                      <Form.Item name={[f.name, 'actor']} label={t('circuit.actor')} tooltip={hint('circuit.actor')} rules={[{ required: true }]}><Select aria-label={`${t('circuit.actor')} ${i + 1}`} style={{ width: 220 }} options={(['user', 'secretariat', 'chef_service'] as const).map((k) => ({ value: k, label: t(`circuit.actor.${k}`) }))} /></Form.Item>
                      <Form.Item noStyle shouldUpdate>{() => (form.getFieldValue(['steps', f.name, 'actor']) === 'user' ? (
                        <Form.Item name={[f.name, 'actor_user_id']} label={t('circuit.actor.person')} tooltip={hint('circuit.actor.person')} rules={[{ required: true }]}><Select showSearch optionFilterProp="label" aria-label={`${t('circuit.actor.person')} ${i + 1}`} style={{ width: 220 }} options={people.map((p) => ({ value: p.id, label: `${p.first_name} ${p.last_name}` }))} /></Form.Item>
                      ) : null)}</Form.Item>
                      <Form.Item name={[f.name, 'label_fr']} label={t('circuit.step.label')} tooltip={hint('circuit.step.label')} rules={[{ required: true, whitespace: true, max: 120 }]}><Input autoComplete="off" aria-label={`${t('circuit.step.label')} ${i + 1}`} style={{ width: 260 }} /></Form.Item>
                    </Space>
                  </Card>
                ))}
                {fields.length < 20 && <Button icon={<PlusOutlined />} onClick={() => add({ kind: 'visa', actor: 'secretariat', label_fr: '' })}>{t('circuit.step.add')}</Button>}
              </>
            )}
          </Form.List>
        </Form>
      </Modal>

      <Modal open={!!cancelling} title={t('circuit.deactivate')} okText={t('common.deactivate')} cancelText={t('common.cancel')} okButtonProps={{ danger: true, disabled: !reason.trim() }} onOk={cancelCircuit} onCancel={() => { setCancelling(null); setReason(''); }}>
        <Typography.Paragraph>{t('circuit.deactivate.help')}</Typography.Paragraph>
        <Input.TextArea autoComplete="off" name="reason" rows={2} aria-label={t('common.reason')} placeholder={t('common.reason')} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>

      <Modal open={ruleOpen} title={t('rule.new')} okText={t('common.save')} cancelText={t('common.cancel')} onOk={() => ruleForm.submit()} onCancel={() => setRuleOpen(false)} destroyOnClose>
        <Form form={ruleForm} layout="vertical" onFinish={saveRule}>
          <Form.Item name="position" label={t('rule.position')} tooltip={hint('rule.position')} rules={[{ required: true }]}><InputNumber min={1} max={9999} precision={0} /></Form.Item>
          <Form.Item name="match_kind" label={t('rule.match')} tooltip={hint('rule.match')} rules={[{ required: true }]}><Select aria-label={t('rule.match')} options={(['subject', 'sender', 'mailbox'] as const).map((k) => ({ value: k, label: t(`rule.kind.${k}`) }))} /></Form.Item>
          {kind === 'sender'
            ? <Form.Item name="sender_contact_id" label={t('rule.kind.sender')} tooltip={hint('rule.kind.sender')} rules={[{ required: true }]}><ContactPicker label={t('rule.kind.sender')} /></Form.Item>
            : <Form.Item name="match_value" label={kind === 'mailbox' ? t('rule.mailbox') : t('rule.word')} tooltip={hint(kind === 'mailbox' ? 'rule.mailbox' : 'rule.word')} rules={[{ required: true, whitespace: true, min: 2, max: 200 }]}><Input autoComplete="off" /></Form.Item>}
          <Form.Item name="type_id" label={t('rule.type')} tooltip={hint('rule.type')}><Select allowClear aria-label={t('rule.type')} options={types.map((o) => ({ value: o.id, label: pick({ x_fr: o.label_fr, x_nl: o.label_nl }, 'x', lang) }))} /></Form.Item>
          <Form.Item name="service_id" label={t('rule.service')} tooltip={hint('rule.service')}><Select allowClear showSearch optionFilterProp="label" aria-label={t('rule.service')} options={services.map((o) => ({ value: o.id, label: pick({ x_fr: o.name_fr, x_nl: o.name_nl }, 'x', lang) }))} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
