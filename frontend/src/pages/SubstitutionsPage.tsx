/**
 * Absences et suppléances (CDC CE-003) : la personne règle sa propre absence en désignant un suppléant et une période ; pendant la période,
 * le suppléant lit les bannettes de l'absent et agit comme un agent, et l'historique des courriers le dit. Le gestionnaire de l'entité règle
 * aussi celles des autres. La suppléance donne les droits d'un agent, pas ceux d'un responsable de service, et n'ouvre ni les courriers
 * restreints ni les plis confidentiels : l'écran le dit. Le serveur recontrôle tout.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, DatePicker, Form, Popconfirm, Radio, Select, Space, Table, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import api, { ApiError, qs } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useEntities } from '../hooks';
import { RADIOGROUP } from '../labels';
import EntityChoice, { useEntityParam } from '../components/EntityChoice';

interface Row {
  id: number; entity_id: number; entity_code: string; absent_id: number; absent_first_name: string; absent_last_name: string; substitute_id: number;
  substitute_first_name: string; substitute_last_name: string; starts_on: string; ends_on: string; status: 'en_cours' | 'a_venir' | 'passee' | 'annulee'; can_cancel: boolean;
}
interface Person { id: number; first_name: string; last_name: string }
const COLOR: Record<Row['status'], string> = { en_cours: 'green', a_venir: 'blue', passee: 'default', annulee: 'default' };
const name = (f: string, l: string) => `${f} ${l}`;

export default function SubstitutionsPage() {
  const { t } = useI18n();
  const { user, isAdmin } = useAuth();
  const entities = useEntities();
  const roles = user?.entity_roles || [];
  const allowed = useMemo(() => entities.filter((e) => roles.some((r) => r.entity_id === e.id && ['secretariat', 'gestionnaire', 'agent', 'chef_service'].includes(r.role))), [entities, roles]);
  const entity = useEntityParam(allowed);
  const manager = !!entity && (isAdmin || roles.some((r) => r.entity_id === entity.id && r.role === 'gestionnaire'));
  const [form] = Form.useForm();
  const [scope, setScope] = useState<'mine' | 'entity'>('mine');
  const [rows, setRows] = useState<Row[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [busy, setBusy] = useState(false);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  const load = useCallback(async () => {
    if (!entity) return;
    try { const r = await api.get<Row[]>(`/substitutions${qs({ entity_id: entity.id, scope: manager ? scope : 'mine' })}`); setRows(Array.isArray(r) ? r : []); } catch (e) { fail(e); }
  }, [entity, manager, scope, t]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!entity) return;
    api.get<Person[]>(`/substitutions/candidates${qs({ entity_id: entity.id })}`).then((r) => setPeople(Array.isArray(r) ? r : [])).catch(() => setPeople([]));
  }, [entity]);

  const create = async (v: { absent_id?: number; substitute_id: number; starts_on: dayjs.Dayjs; ends_on: dayjs.Dayjs }) => {
    if (!entity) return;
    setBusy(true);
    try {
      await api.post('/substitutions', { entity_id: entity.id, ...(v.absent_id ? { absent_id: v.absent_id } : {}), substitute_id: v.substitute_id, starts_on: v.starts_on.format('YYYY-MM-DD'), ends_on: v.ends_on.format('YYYY-MM-DD') });
      form.resetFields(); message.success(t('subst.created')); load();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const cancel = async (r: Row) => { try { await api.del(`/substitutions/${r.id}`); message.success(t('subst.cancelled')); load(); } catch (e) { fail(e); } };
  const absentId = Form.useWatch('absent_id', form);
  const options = (exclude?: number) => people.filter((p) => p.id !== exclude).map((p) => ({ value: p.id, label: name(p.first_name, p.last_name) }));

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <Typography.Title level={1} style={{ fontSize: 22, margin: 0 }}>{t('subst.title')}</Typography.Title>
        <Space wrap><EntityChoice allowed={allowed} value={entity} /></Space>
      </div>
      <Alert type="info" showIcon style={{ marginBottom: 16 }} message={t('subst.help')} />
      <Card title={t('subst.new')} style={{ marginBottom: 16 }}>
        <Form form={form} name="substitution" layout="vertical" onFinish={create} style={{ maxWidth: 560 }}>
          {manager && (
            <Form.Item name="absent_id" tooltip={t('subst.absent.hint')} label={t('subst.absent')}>
              <Select allowClear showSearch optionFilterProp="label" placeholder={t('subst.absent.me')} options={options()} />
            </Form.Item>
          )}
          <Form.Item name="substitute_id" tooltip={t('subst.substitute.hint')} label={t('subst.substitute')} rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" placeholder={t('subst.substitute.placeholder')} options={options(absentId || user?.id)} />
          </Form.Item>
          <Form.Item name="starts_on" tooltip={t('subst.start.hint')} label={t('subst.start')} rules={[{ required: true }]}>
            <DatePicker format="DD/MM/YYYY" disabledDate={(d) => d.isBefore(dayjs(), 'day')} />
          </Form.Item>
          <Form.Item name="ends_on" tooltip={t('subst.end.hint')} label={t('subst.end')} dependencies={['starts_on']}
            rules={[{ required: true }, ({ getFieldValue }) => ({ validator: (_: unknown, v?: dayjs.Dayjs) => (!v || !getFieldValue('starts_on') || !v.isBefore(getFieldValue('starts_on'), 'day') ? Promise.resolve() : Promise.reject(new Error(t('subst.end.order')))) })]}>
            <DatePicker format="DD/MM/YYYY" disabledDate={(d) => d.isBefore(dayjs(), 'day')} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={busy}>{t('subst.create')}</Button>
        </Form>
      </Card>
      <Card title={t('subst.list')} extra={manager ? (
        <Radio.Group aria-label={t('subst.scope')} {...RADIOGROUP} optionType="button" value={scope} onChange={(e) => setScope(e.target.value)}
          options={[{ value: 'mine', label: t('subst.scope.mine') }, { value: 'entity', label: t('subst.scope.entity') }]} />
      ) : null}>
        <Table<Row> rowKey="id" size="middle" dataSource={rows} pagination={false} scroll={{ x: 'max-content' }} locale={{ emptyText: t('subst.none') }}
          columns={[
            { title: t('subst.absent.col'), key: 'absent', render: (_: unknown, r: Row) => (r.absent_id === user?.id ? <strong>{t('subst.me')}</strong> : name(r.absent_first_name, r.absent_last_name)) },
            { title: t('subst.substitute.col'), key: 'substitute', render: (_: unknown, r: Row) => (r.substitute_id === user?.id ? <strong>{t('subst.me')}</strong> : name(r.substitute_first_name, r.substitute_last_name)) },
            { title: t('subst.period.col'), key: 'period', render: (_: unknown, r: Row) => `${dayjs(r.starts_on).format('L')} → ${dayjs(r.ends_on).format('L')}` },
            { title: t('common.status'), key: 'status', render: (_: unknown, r: Row) => <Tag color={COLOR[r.status]}>{t(`subst.status.${r.status}`)}</Tag> },
            { title: t('common.actions'), key: 'actions', render: (_: unknown, r: Row) => (r.can_cancel ? (
              <Popconfirm title={t('subst.cancel.confirm')} okText={t('subst.cancel')} cancelText={t('common.cancel')} onConfirm={() => cancel(r)}><Button size="small" danger>{t('subst.cancel')}</Button></Popconfirm>) : null) },
          ]} />
      </Card>
    </div>
  );
}
