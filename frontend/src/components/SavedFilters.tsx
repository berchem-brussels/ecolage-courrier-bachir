/**
 * Filtres enregistrés d'une liste (CDC CE-155, version 0.6.7) : la personne nomme les paramètres d'adresse de la liste en cours et les
 * retrouve d'un clic. Ils sont propres à la personne ; la liste les relit avec ses contrôles habituels (aucun droit en plus).
 */
import { useCallback, useEffect, useState } from 'react';
import { Button, Form, Input, Modal, Popconfirm, Select, Space, message } from 'antd';
import { DeleteOutlined, SaveOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import api, { ApiError, qs } from '../api';
import { useI18n } from '../contexts/I18nContext';

export interface SavedFilter { id: number; screen: string; name: string; query: string }

/** Paramètres comparables : sans page ni fiche ouverte, triés. */
export function normalizeQuery(q: string): string {
  const p = new URLSearchParams(q.replace(/^\?/, ''));
  p.delete('page');
  p.delete('courrier');
  return [...p.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('&');
}

export default function SavedFilters({ screen }: { screen: 'registre' | 'bannettes' | 'sortant' }) {
  const { t, hint } = useI18n();
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState<SavedFilter[]>([]);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  const load = useCallback(() => {
    api.get<SavedFilter[]>(`/saved-filters${qs({ screen })}`).then((r) => setFilters(Array.isArray(r) ? r : [])).catch(() => setFilters([]));
  }, [screen]);
  useEffect(() => { load(); }, [load]);

  const currentKey = normalizeQuery(params.toString());
  const current = filters.find((f) => normalizeQuery(f.query) === currentKey && currentKey !== '');

  const save = async (v: { name: string }) => {
    try {
      const p = new URLSearchParams(params);
      p.delete('page'); p.delete('courrier');
      await api.post('/saved-filters', { screen, name: v.name.trim(), query: p.toString() });
      message.success(t('filters.saved.done'));
      setSaving(false);
      load();
    } catch (e) { fail(e); }
  };
  const remove = async () => {
    if (!current) return;
    try { await api.del(`/saved-filters/${current.id}`); message.success(t('filters.saved.deleted')); load(); } catch (e) { fail(e); }
  };

  return (
    <Space wrap size={8}>
      <Select style={{ minWidth: 220 }} allowClear placeholder={t('filters.saved')} aria-label={t('filters.saved')} value={current?.id}
        notFoundContent={t('filters.saved.none')}
        options={filters.map((f) => ({ value: f.id, label: f.name }))}
        onChange={(id) => { const f = filters.find((x) => x.id === id); setParams(new URLSearchParams(f ? f.query : '')); }} />
      <Button icon={<SaveOutlined />} onClick={() => { form.resetFields(); setSaving(true); }}>{t('filters.saved.save')}</Button>
      {current && (
        <Popconfirm title={t('filters.saved.delete.confirm')} okText={t('yes')} cancelText={t('no')} onConfirm={remove}>
          <Button icon={<DeleteOutlined />} aria-label={`${t('filters.saved.delete')} ${current.name}`}>{t('filters.saved.delete')}</Button>
        </Popconfirm>
      )}
      <Modal open={saving} title={t('filters.saved.save')} okText={t('common.save')} cancelText={t('common.cancel')} onOk={() => form.submit()} onCancel={() => setSaving(false)} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={save}>
          <Form.Item name="name" label={t('filters.saved.name')} tooltip={hint('filters.saved.name')} rules={[{ required: true, whitespace: true, max: 80 }]}>
            <Input autoComplete="off" />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
}
