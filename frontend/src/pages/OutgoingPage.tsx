/**
 * Courrier sortant (CDC CE-013, CE-100 à CE-106) : la liste des courriers sortants que la personne lit (registre de l'entité : tous ; autres :
 * les siens et ceux de leur service), avec filtre par statut, recherche, et accès à la fiche. « Nouveau courrier sortant » ouvre un brouillon vide ;
 * « Répondre » sur un courrier d'entrée ouvre un brouillon prérempli. Une entité à la fois, gardée dans l'adresse.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Input, Select, Space, Table, Tag, Typography, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useSearchParams } from 'react-router-dom';
import api, { ApiError, qs } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useEntities } from '../hooks';
import { contactLabel, pick } from '../labels';
import EntityChoice, { useEntityParam } from '../components/EntityChoice';
import OutgoingDrawer, { STATUS_COLOR, type Outgoing, type OutStatus } from '../components/OutgoingDrawer';
import SavedFilters from '../components/SavedFilters';

const STATUSES: OutStatus[] = ['brouillon', 'en_validation', 'valide', 'envoye', 'abandonne'];

export default function OutgoingPage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const entities = useEntities();
  const roles = user?.entity_roles || [];
  const allowed = useMemo(() => entities.filter((e) => roles.some((r) => r.entity_id === e.id && ['secretariat', 'gestionnaire', 'agent', 'chef_service'].includes(r.role))), [entities, roles]);
  const entity = useEntityParam(allowed);
  const [rows, setRows] = useState<Outgoing[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState(params.get('q') || '');
  // Un filtre enregistré (0.6.7) change l'adresse : la zone de recherche la suit.
  useEffect(() => { setQ(params.get('q') || ''); }, [params]);
  const status = (params.get('statut') as OutStatus | null) || undefined;
  const [target, setTarget] = useState<number | 'new' | null>(null);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  const load = useCallback(async () => {
    if (!entity) return;
    setLoading(true);
    try {
      const r = await api.page<Outgoing>(`/outgoing${qs({ entity_id: entity.id, status, q: params.get('q') || undefined, limit: 50 })}`);
      setRows(r.data); setTotal(r.pagination?.total ?? r.data.length);
    } catch (e) { fail(e); } finally { setLoading(false); }
  }, [entity, status, params, t]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const o = Number(params.get('ouvrir')); if (o > 0) setTarget(o); }, [params]);

  const setFilter = (k: string, v?: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p, { replace: true }); };
  const close = () => { setTarget(null); if (params.get('ouvrir')) setFilter('ouvrir'); };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <Typography.Title level={1} style={{ fontSize: 22, margin: 0 }}>{t('out.title')}{entity ? ` · ${entity.code}` : ''}</Typography.Title>
        <Space wrap>
          <EntityChoice allowed={allowed} value={entity} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setTarget('new')}>{t('out.new')}</Button>
        </Space>
      </div>
      <Space wrap style={{ marginBottom: 12 }}>
        <Input.Search name="out_q" aria-label={t('out.search')} placeholder={t('out.search')} allowClear style={{ width: 300 }} value={q} onChange={(e) => setQ(e.target.value)} onSearch={(v) => setFilter('q', v.trim() || undefined)} />
        <Select aria-label={t('common.status')} allowClear placeholder={t('common.status')} style={{ minWidth: 180 }} value={status} onChange={(v) => setFilter('statut', v)}
          options={STATUSES.map((s) => ({ value: s, label: t(`out.status.${s}`) }))} />
        <SavedFilters screen="sortant" />
      </Space>
      <Table<Outgoing> rowKey="id" size="middle" loading={loading} dataSource={rows} scroll={{ x: 'max-content' }} locale={{ emptyText: t('out.empty') }}
        pagination={{ total, pageSize: 50, hideOnSinglePage: true, showSizeChanger: false }}
        onRow={(r) => ({ onClick: () => setTarget(r.id), style: { cursor: 'pointer' } })}
        columns={[
          { title: t('out.col.number'), key: 'number', render: (_: unknown, r: Outgoing) => <span style={{ fontWeight: 600 }}>{r.number || t('out.no_number')}</span> },
          { title: t('common.status'), key: 'status', render: (_: unknown, r: Outgoing) => <Tag color={STATUS_COLOR[r.status]}>{t(`out.status.${r.status}`)}</Tag> },
          { title: t('out.recipient'), key: 'recipient', ellipsis: true, render: (_: unknown, r: Outgoing) => contactLabel({ kind: r.recipient_kind, name: r.recipient_name, first_name: r.recipient_first_name, organisation: r.recipient_organisation }) },
          { title: t('out.subject'), dataIndex: 'subject', key: 'subject', ellipsis: true },
          { title: t('out.service'), key: 'service', ellipsis: true, render: (_: unknown, r: Outgoing) => (r.service_name_fr ? pick(r, 'service_name', lang) : '') },
          { title: t('out.author'), key: 'author', render: (_: unknown, r: Outgoing) => `${r.author_first_name} ${r.author_last_name}` },
          { title: t('out.updated'), dataIndex: 'updated_at', key: 'updated', render: (d: string) => dayjs.utc(d).local().format('L') },
        ]} />
      <OutgoingDrawer target={target} entityId={entity?.id} onClose={close} onChanged={load} />
    </div>
  );
}
