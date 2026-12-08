/** Types de courrier par entité (CDC CR-021) : administrateur ou gestionnaire du registre de l'entité. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Checkbox, Form, Input, InputNumber, Modal, Popconfirm, Radio, Space, Table, Tag, Typography, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import api, { ApiError, qs } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useEntities } from '../hooks';
import EntityChoice, { useEntityParam } from '../components/EntityChoice';
import CloseReasonsCard from '../components/CloseReasonsCard';
import DeadlinesCard from '../components/DeadlinesCard';
import TemplatesCard from '../components/TemplatesCard';
import LetterSettingsCard from '../components/LetterSettingsCard';
import GroupItem from '../components/GroupItem';
import { RADIOGROUP } from '../labels';

interface MailType {
  id: number; entity_id: number; label_fr: string; label_nl: string | null; nl_to_validate: number; is_demo: number; is_active: number;
  deadline_days: number | null; deadline_kind: 'calendrier' | 'ouvrable'; legal_ref: string | null; ack_required: number;
}

export default function TypesPage() {
  const { t, hint } = useI18n();
  const { user, isAdmin } = useAuth();
  const entities = useEntities();
  const allowed = useMemo(() => entities.filter((e) => isAdmin || (user?.entity_roles || []).some((r) => r.entity_id === e.id && r.role === 'gestionnaire')), [entities, user, isAdmin]);
  const entity = useEntityParam(allowed);
  const [rows, setRows] = useState<MailType[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<MailType | null | undefined>(undefined);
  const [reason, setReason] = useState('');
  const [form] = Form.useForm();
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  const load = useCallback(async () => {
    if (!entity) return;
    setLoading(true);
    try { setRows((await api.page<MailType>(`/mail-types${qs({ entity_id: entity.id, limit: 200 })}`)).data); } catch (e) { fail(e); } finally { setLoading(false); }
  }, [entity, t]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (editing === undefined) return;
    form.resetFields();
    form.setFieldsValue(editing ? { ...editing, nl_to_validate: !!editing.nl_to_validate, ack_required: !!editing.ack_required } : { nl_to_validate: false, deadline_kind: 'calendrier', ack_required: false });
  }, [editing, form]);

  const save = async (v: { label_fr: string; label_nl?: string; nl_to_validate: boolean; deadline_days?: number | null; deadline_kind: string; legal_ref?: string; ack_required: boolean }) => {
    if (!entity) return;
    const body = { ...v, label_nl: v.label_nl?.trim() || null, deadline_days: v.deadline_days || null, legal_ref: v.legal_ref?.trim() || null, ack_required: !!v.ack_required };
    try {
      if (editing) await api.put(`/mail-types/${editing.id}`, body); else await api.post('/mail-types', { ...body, entity_id: entity.id });
      setEditing(undefined); message.success(t('common.saved')); load();
    } catch (e) { fail(e); }
  };
  const deactivate = async (ty: MailType) => {
    if (!reason.trim()) return;
    try { await api.del(`/mail-types/${ty.id}`, { reason: reason.trim() }); setReason(''); load(); } catch (e) { fail(e); }
  };

  if (entities.length > 0 && allowed.length === 0) return <Alert type="info" showIcon message={t('mail.norole')} />;
  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <Typography.Title level={1} style={{ fontSize: 22, margin: 0 }}>{t('type.title')}{entity ? ` · ${entity.code}` : ''}</Typography.Title>
        <Space wrap>
          <EntityChoice allowed={allowed} value={entity} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing(null)}>{t('type.new')}</Button>
        </Space>
      </div>
      <Card>
        <Table<MailType> rowKey="id" size="middle" loading={loading} dataSource={rows} pagination={false} scroll={{ x: 'max-content' }} locale={{ emptyText: t('common.nodata') }}
          columns={[
            { title: t('type.label_fr'), key: 'fr', render: (_, ty) => <span>{ty.label_fr} {ty.is_demo ? <Tag>{t('common.fictive')}</Tag> : null}</span> },
            { title: t('type.label_nl'), key: 'nl', render: (_, ty) => (ty.label_nl
              ? <span>{ty.label_nl} {ty.nl_to_validate ? <Tag color="orange">{t('common.nl.validate')}</Tag> : null}</span>
              : <Tag color="red">{t('common.nl.missing')}</Tag>) },
            { title: t('type.deadline'), key: 'deadline', render: (_, ty) => (ty.deadline_days ? `${ty.deadline_days} ${t(`type.days.${ty.deadline_kind}`)}` : <Typography.Text type="secondary">{t('type.no_deadline')}</Typography.Text>) },
            { title: t('type.ack'), key: 'ack', render: (_, ty) => (ty.ack_required ? <Tag color="blue">{t('common.yes')}</Tag> : null) },
            { title: t('common.status'), key: 'st', render: (_, ty) => (ty.is_active ? <Tag color="green">{t('common.active')}</Tag> : <Tag>{t('common.inactive')}</Tag>) },
            { title: t('common.actions'), key: 'actions', render: (_, ty) => (ty.is_active ? (
              <Space>
                <Button size="small" onClick={() => setEditing(ty)}>{t('common.edit')}</Button>
                <Popconfirm title={<Input autoComplete="off" name="reason" aria-label={t('common.reason')} placeholder={t('common.reason')} value={reason} onChange={(e) => setReason(e.target.value)} />}
                  okText={t('common.deactivate')} cancelText={t('common.cancel')} onConfirm={() => deactivate(ty)} okButtonProps={{ disabled: !reason.trim() }}>
                  <Button size="small" danger>{t('common.deactivate')}</Button>
                </Popconfirm>
              </Space>
            ) : null) },
          ]} />
      </Card>
      {entity && <CloseReasonsCard entityId={entity.id} />}
      {entity && <DeadlinesCard entityId={entity.id} />}
      {entity && <TemplatesCard entityId={entity.id} />}
      {entity && <LetterSettingsCard entityId={entity.id} />}
      <Modal open={editing !== undefined} title={editing ? t('type.edit') : t('type.new')} okText={t('common.save')} cancelText={t('common.cancel')}
        onOk={() => form.submit()} onCancel={() => setEditing(undefined)} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={save}>
          <Form.Item name="label_fr" tooltip={hint('type.label_fr')} label={t('type.label_fr')} rules={[{ required: true, max: 200 }]}><Input autoComplete="off" /></Form.Item>
          <Form.Item name="label_nl" tooltip={hint('type.label_nl')} label={t('type.label_nl')} rules={[{ max: 200 }]}><Input autoComplete="off" /></Form.Item>
          <Form.Item name="nl_to_validate" tooltip={hint('common.nl_to_validate')} valuePropName="checked"><Checkbox>{t('common.nl_to_validate')}</Checkbox></Form.Item>
          <Form.Item name="deadline_days" tooltip={hint('type.deadline_days')} label={t('type.deadline_days')} extra={t('type.deadline_days.help')}><InputNumber min={1} max={3650} /></Form.Item>
          <GroupItem name="deadline_kind" tooltip={hint('type.deadline_kind')} label={t('type.deadline_kind')}>
            <Radio.Group aria-label={t('type.deadline_kind')} {...RADIOGROUP} optionType="button" options={[{ value: 'calendrier', label: t('type.days.calendrier') }, { value: 'ouvrable', label: t('type.days.ouvrable') }]} />
          </GroupItem>
          <Form.Item name="legal_ref" tooltip={hint('type.legal_ref')} label={t('type.legal_ref')} rules={[{ max: 300 }]}><Input autoComplete="off" /></Form.Item>
          <Form.Item name="ack_required" tooltip={hint('type.ack_required')} valuePropName="checked"><Checkbox>{t('type.ack_required')}</Checkbox></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
