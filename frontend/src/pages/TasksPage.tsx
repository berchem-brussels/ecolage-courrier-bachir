/**
 * Mes tâches (CDC CE-072) : les tâches qui me sont confiées, ou que j'ai confiées, avec leur courrier, leur échéance et leur retard.
 * Un clic sur « Ouvrir le courrier » mène à la fiche ; « Terminée » clôt la tâche et prévient son auteur. Le serveur ne rend que les
 * tâches de courriers que la personne lit encore (CR-008).
 */
import { useCallback, useEffect, useState } from 'react';
import { Button, Card, Radio, Space, Table, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api, { ApiError, qs } from '../api';
import { useI18n } from '../contexts/I18nContext';
import { RADIOGROUP } from '../labels';

interface Row {
  id: number; mail_id: number; mail_number: string; entity_code: string; instruction: string; due_date: string | null; status: 'ouverte' | 'faite' | 'annulee'; late: boolean;
  assignee_first_name: string; assignee_last_name: string; created_by_first_name: string | null; created_by_last_name: string | null;
}
const name = (f?: string | null, l?: string | null) => [f, l].filter(Boolean).join(' ');
const PAGE_SIZE = 20;

export default function TasksPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = params.get('statut') || 'ouverte';
  const scope = params.get('portee') || 'assigned';
  const page = Number(params.get('page') || 1);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.page<Row>(`/tasks${qs({ status, scope, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE })}`);
      setRows(Array.isArray(r.data) ? r.data : []); setTotal(r.pagination?.total || 0);
    } catch (e) { fail(e); } finally { setLoading(false); }
  }, [status, scope, page, t]);
  useEffect(() => { load(); }, [load]);

  const set = (k: string, v: string) => { const p = new URLSearchParams(params); p.set(k, v); p.delete('page'); setParams(p); };
  const done = async (r: Row) => { try { await api.put(`/tasks/${r.id}/done`, {}); load(); } catch (e) { fail(e); } };

  return (
    <div>
      <Typography.Title level={1} style={{ fontSize: 22, marginBottom: 16 }}>{t('tasks.mine.title')}</Typography.Title>
      <Card>
        <Space wrap className="tasks-filters" style={{ marginBottom: 16 }}>
          <Radio.Group aria-label={t('tasks.filter.status')} {...RADIOGROUP} optionType="button" value={status} onChange={(e) => set('statut', e.target.value)}
            options={[{ value: 'ouverte', label: t('tasks.status.ouverte') }, { value: 'faite', label: t('tasks.status.faite') }, { value: 'toutes', label: t('common.all') }]} />
          <Radio.Group aria-label={t('tasks.filter.scope')} {...RADIOGROUP} optionType="button" value={scope} onChange={(e) => set('portee', e.target.value)}
            options={[{ value: 'assigned', label: t('tasks.scope.assigned') }, { value: 'created', label: t('tasks.scope.created') }]} />
        </Space>
        <Table<Row> rowKey="id" size="middle" loading={loading} dataSource={rows} scroll={{ x: 'max-content' }} locale={{ emptyText: t('tasks.mine.none') }}
          pagination={{ current: page, pageSize: PAGE_SIZE, total, showSizeChanger: false, onChange: (p) => { const n = new URLSearchParams(params); n.set('page', String(p)); setParams(n); } }}
          columns={[
            { title: t('mail.number'), key: 'number', render: (_: unknown, r: Row) => <span style={{ fontWeight: 600 }}>{r.mail_number}</span> },
            { title: t('tasks.instruction'), dataIndex: 'instruction', key: 'instruction', ellipsis: true },
            { title: t('tasks.due'), key: 'due', render: (_: unknown, r: Row) => (r.due_date ? <span style={{ whiteSpace: 'nowrap' }}>{dayjs(r.due_date).format('L')}{r.late && <Tag color="red" style={{ marginLeft: 6 }}>{t('due.late')}</Tag>}</span> : null) },
            { title: scope === 'created' ? t('tasks.for') : t('tasks.from'), key: 'who', render: (_: unknown, r: Row) => (scope === 'created' ? name(r.assignee_first_name, r.assignee_last_name) : name(r.created_by_first_name, r.created_by_last_name)) },
            { title: t('common.status'), key: 'status', render: (_: unknown, r: Row) => <Tag color={r.status === 'faite' ? 'green' : r.status === 'annulee' ? 'default' : 'blue'}>{t(`tasks.status.${r.status}`)}</Tag> },
            { title: t('common.actions'), key: 'actions', render: (_: unknown, r: Row) => (
              <Space>
                <Button size="small" onClick={() => navigate(`/bannettes?entite=${r.entity_code}&courrier=${r.mail_id}`)}>{t('tasks.open')}</Button>
                {r.status === 'ouverte' && scope === 'assigned' && <Button size="small" type="primary" onClick={() => done(r)}>{t('tasks.done')}</Button>}
              </Space>) },
          ]} />
      </Card>
    </div>
  );
}
