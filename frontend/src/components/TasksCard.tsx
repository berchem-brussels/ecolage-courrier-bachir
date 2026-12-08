/**
 * Tâches liées à un courrier (CDC CE-072) : liste, création (consigne, destinataire parmi les personnes qui lisent le courrier,
 * échéance facultative), « Terminée » et « Annuler » selon les droits annoncés par le serveur pour chaque tâche.
 * La carte n'existe que pour un courrier qui peut avoir des tâches et que la personne peut lire ; le serveur recontrôle tout.
 */
import { useCallback, useEffect, useState } from 'react';
import { Button, Card, DatePicker, Form, Input, List, Popconfirm, Select, Space, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';
import type { Mail } from './MailDrawer';

export interface TaskItem {
  id: number; mail_id: number; assignee_id: number; instruction: string; due_date: string | null; status: 'ouverte' | 'faite' | 'annulee'; late: boolean;
  assignee_first_name: string; assignee_last_name: string; created_by_first_name: string | null; created_by_last_name: string | null; done_at: string | null;
  can_done: boolean; can_cancel: boolean;
}
interface Person { id: number; first_name: string; last_name: string }
export interface MailTasks { rights?: { task?: boolean } }

const name = (f?: string | null, l?: string | null) => [f, l].filter(Boolean).join(' ');

export default function TasksCard({ mail }: { mail: Mail & MailTasks }) {
  const { t, hint } = useI18n();
  const [form] = Form.useForm();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [busy, setBusy] = useState(false);
  const canCreate = !!mail.rights?.task;
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  const load = useCallback(async () => {
    try { const r = await api.get<TaskItem[]>(`/mails/${mail.id}/tasks`); setTasks(Array.isArray(r) ? r : []); } catch { setTasks([]); }
  }, [mail.id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!canCreate) return;
    api.get<Person[]>(`/mails/${mail.id}/people`).then((r) => setPeople(Array.isArray(r) ? r : [])).catch(() => setPeople([]));
  }, [mail.id, canCreate]);

  const create = async (v: { assignee_id: number; instruction: string; due_date?: dayjs.Dayjs | null }) => {
    setBusy(true);
    try {
      await api.post(`/mails/${mail.id}/tasks`, { assignee_id: v.assignee_id, instruction: v.instruction.trim(), due_date: v.due_date ? v.due_date.format('YYYY-MM-DD') : null });
      form.resetFields(); message.success(t('tasks.created')); load();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const done = async (task: TaskItem) => { try { await api.put(`/tasks/${task.id}/done`, {}); load(); } catch (e) { fail(e); } };
  const cancel = async (task: TaskItem) => { try { await api.del(`/tasks/${task.id}`); load(); } catch (e) { fail(e); } };

  if (tasks.length === 0 && !canCreate) return null;
  return (
    <Card size="small" title={t('tasks.title')} style={{ marginBottom: 16 }}>
      <List size="small" locale={{ emptyText: t('tasks.none') }} dataSource={tasks} renderItem={(task) => (
        <List.Item key={task.id} style={{ display: 'block' }}>
          <div style={{ whiteSpace: 'pre-wrap', textDecoration: task.status === 'annulee' ? 'line-through' : undefined }}>{task.instruction}</div>
          <Space wrap size={4} style={{ marginTop: 4 }}>
            <Typography.Text type="secondary">{t('tasks.for')} {name(task.assignee_first_name, task.assignee_last_name)}</Typography.Text>
            {task.due_date && <Typography.Text type="secondary">· {t('tasks.due')} {dayjs(task.due_date).format('L')}</Typography.Text>}
            {task.late && <Tag color="red">{t('due.late')}</Tag>}
            <Tag color={task.status === 'faite' ? 'green' : task.status === 'annulee' ? 'default' : 'blue'}>{t(`tasks.status.${task.status}`)}</Tag>
          </Space>
          {(task.can_done || task.can_cancel) && (
            <Space style={{ marginTop: 6 }}>
              {task.can_done && <Button size="small" onClick={() => done(task)}>{t('tasks.done')}</Button>}
              {task.can_cancel && (
                <Popconfirm title={t('tasks.cancel.confirm')} okText={t('tasks.cancel')} cancelText={t('common.cancel')} onConfirm={() => cancel(task)}>
                  <Button size="small" danger>{t('tasks.cancel')}</Button>
                </Popconfirm>
              )}
            </Space>
          )}
        </List.Item>
      )} />
      {canCreate && (
        <Form form={form} name="task" layout="vertical" onFinish={create} style={{ marginTop: 12 }}>
          <Form.Item name="assignee_id" tooltip={hint('tasks.assignee')} label={t('tasks.assignee')} rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" placeholder={t('tasks.assignee.placeholder')} options={people.map((p) => ({ value: p.id, label: name(p.first_name, p.last_name) }))} />
          </Form.Item>
          <Form.Item name="instruction" tooltip={hint('tasks.instruction')} label={t('tasks.instruction')} rules={[{ required: true, whitespace: true, max: 1000 }]}><Input.TextArea autoComplete="off" rows={2} maxLength={1000} /></Form.Item>
          <Form.Item name="due_date" tooltip={hint('tasks.due_date')} label={t('tasks.due_date')}><DatePicker format="DD/MM/YYYY" disabledDate={(d) => d.isBefore(dayjs(), 'day')} /></Form.Item>
          <Button type="primary" htmlType="submit" loading={busy}>{t('tasks.create')}</Button>
        </Form>
      )}
    </Card>
  );
}
