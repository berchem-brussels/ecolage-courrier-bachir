/**
 * Liens d'un courrier (CDC section 5 « Lien », CI-021 à CI-025) et inscription à la liste du Collège ou du Bureau permanent (CE-066),
 * version 0.8.0, étape 19. Liens vers un autre courrier de l'entité ou vers un dossier d'une application métier (référence saisie, adresse
 * facultative) ; notes laissées par les applications métier avec leur jeton ; pour le registre, la séance, la note et le point BOS.
 * L'écran n'affiche que ce que le serveur permet (can_edit, can_college).
 */
import { useCallback, useEffect, useState } from 'react';
import { Button, Card, DatePicker, Form, Input, List, Modal, Popconfirm, Select, Space, Tag, Typography, message } from 'antd';
import { LinkOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';

interface LinkRow { id: number; kind: string; reference: string; label: string | null; url: string | null; reverse?: boolean; app_name?: string | null; first_name?: string | null; last_name?: string | null }
interface NoteRow { id: number; kind: 'commentaire' | 'traite'; body: string | null; created_at: string; app_name: string }
interface College { status: 'a_soumettre' | 'soumis' | 'retire'; session_date: string | null; note: string | null; bos_ref: string | null }
export interface LinksView { links: LinkRow[]; notes: NoteRow[]; college: College | null; can_edit: boolean; can_college: boolean }
export const LINK_KINDS = ['courrier', 'bos', 'stega', 'saga', 'population', 'finances', 'autre'] as const;
const STATES = ['a_soumettre', 'soumis', 'retire'] as const;

export default function LinksCard({ mailId }: { mailId: number }) {
  const { t, hint } = useI18n();
  const [view, setView] = useState<LinksView | null>(null);
  const [adding, setAdding] = useState(false);
  const [collegeOpen, setCollegeOpen] = useState(false);
  const [form] = Form.useForm();
  const [collegeForm] = Form.useForm();
  const kind = Form.useWatch('kind', form);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));
  const load = useCallback(() => { api.get<LinksView>(`/mails/${mailId}/links`).then((v) => setView(v && Array.isArray(v.links) ? v : null)).catch(() => setView(null)); }, [mailId]);
  useEffect(() => { load(); }, [load]);
  if (!view) return null;

  const add = async (v: { kind: string; reference: string; label?: string; url?: string }) => {
    try {
      setView(await api.post<LinksView>(`/mails/${mailId}/links`, { kind: v.kind, reference: v.reference.trim(), ...(v.label ? { label: v.label.trim() } : {}), ...(v.url && v.kind !== 'courrier' ? { url: v.url.trim() } : {}) }));
      message.success(t('link.added'));
      setAdding(false); form.resetFields();
    } catch (e) { fail(e); }
  };
  const remove = async (id: number) => { try { setView(await api.del<LinksView>(`/mails/${mailId}/links/${id}`)); message.success(t('link.removed')); } catch (e) { fail(e); } };
  const saveCollege = async (v: { status: string; session_date?: Dayjs | null; note?: string; bos_ref?: string }) => {
    try {
      setView(await api.put<LinksView>(`/mails/${mailId}/college`, { status: v.status, session_date: v.session_date ? v.session_date.format('YYYY-MM-DD') : null, note: v.note || '', bos_ref: v.bos_ref || '' }));
      message.success(t('college.saved'));
      setCollegeOpen(false);
    } catch (e) { fail(e); }
  };
  const openCollege = () => {
    const c = view.college;
    collegeForm.setFieldsValue({ status: c ? c.status : 'a_soumettre', session_date: c && c.session_date ? dayjs(c.session_date) : null, note: c ? c.note || '' : '', bos_ref: c ? c.bos_ref || '' : '' });
    setCollegeOpen(true);
  };
  const empty = view.links.length === 0 && view.notes.length === 0;
  if (empty && !view.can_edit && !view.can_college) return null;

  return (
    <Card size="small" style={{ marginTop: 16 }} title={t('link.card')}
      extra={view.can_edit ? <Button size="small" icon={<PlusOutlined />} onClick={() => { form.resetFields(); form.setFieldsValue({ kind: 'bos' }); setAdding(true); }}>{t('link.add')}</Button> : null}>
      {view.links.length === 0 ? <Typography.Text type="secondary">{t('link.none')}</Typography.Text> : (
        <List size="small" dataSource={view.links} renderItem={(l) => (
          <List.Item actions={view.can_edit ? [
            <Popconfirm key="r" title={t('link.remove.confirm')} okText={t('link.remove')} cancelText={t('common.cancel')} onConfirm={() => remove(l.id)}>
              <Button size="small" type="link" danger>{t('link.remove')}</Button>
            </Popconfirm>] : undefined}>
            <Space wrap size={6}>
              <Tag icon={<LinkOutlined />}>{t(`link.kind.${l.kind}`)}</Tag>
              {l.url ? <a href={l.url} target="_blank" rel="noopener noreferrer">{l.reference}</a> : <strong>{l.reference}</strong>}
              {l.label && <span>{l.label}</span>}
              {l.app_name && <Typography.Text type="secondary">{`${t('link.by_app')} ${l.app_name}`}</Typography.Text>}
            </Space>
          </List.Item>
        )} />
      )}
      {view.notes.length > 0 && (
        <>
          <Typography.Title level={5} style={{ fontSize: 14, marginTop: 12 }}>{t('link.notes')}</Typography.Title>
          <List size="small" dataSource={view.notes} renderItem={(n) => (
            <List.Item>
              <Space wrap size={6}>
                <Tag color={n.kind === 'traite' ? 'green' : 'blue'}>{t(`link.note.${n.kind}`)}</Tag>
                <strong>{n.app_name}</strong>
                <Typography.Text type="secondary">{dayjs.utc(n.created_at).local().format('L LT')}</Typography.Text>
                {n.body && <span>{n.body}</span>}
              </Space>
            </List.Item>
          )} />
        </>
      )}
      {view.can_college && (
        <div style={{ marginTop: 12 }}>
          <Space wrap>
            <strong>{t('college.title')}</strong>
            {view.college ? <Tag color={view.college.status === 'soumis' ? 'green' : (view.college.status === 'retire' ? 'default' : 'gold')}>{t(`college.status.${view.college.status}`)}</Tag> : <Typography.Text type="secondary">{t('college.not_listed')}</Typography.Text>}
            {view.college?.session_date && <span>{`${t('college.session')} ${dayjs(view.college.session_date).format('L')}`}</span>}
            {view.college?.bos_ref && <span>{`${t('college.bos_ref')} ${view.college.bos_ref}`}</span>}
            <Button size="small" onClick={openCollege}>{view.college ? t('common.edit') : t('college.add')}</Button>
          </Space>
        </div>
      )}
      <Modal open={adding} title={t('link.add')} okText={t('link.add')} cancelText={t('common.cancel')} onOk={() => form.submit()} onCancel={() => setAdding(false)} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={add} name="link">
          <Form.Item name="kind" label={t('link.kind')} tooltip={hint('link.kind')} rules={[{ required: true }]}>
            <Select aria-label={t('link.kind')} options={LINK_KINDS.map((k) => ({ value: k, label: t(`link.kind.${k}`) }))} />
          </Form.Item>
          <Form.Item name="reference" label={kind === 'courrier' ? t('link.reference.mail') : t('link.reference')} tooltip={hint('link.reference')} rules={[{ required: true, whitespace: true, max: 120 }]}>
            <Input autoComplete="off" />
          </Form.Item>
          {kind !== 'courrier' && (
            <>
              <Form.Item name="label" label={t('link.label')} tooltip={hint('link.label')} rules={[{ max: 200 }]}><Input autoComplete="off" /></Form.Item>
              <Form.Item name="url" label={t('link.url')} tooltip={hint('link.url')} rules={[{ max: 500 }]}><Input autoComplete="off" inputMode="url" /></Form.Item>
            </>
          )}
        </Form>
      </Modal>
      <Modal open={collegeOpen} title={t('college.title')} okText={t('common.save')} cancelText={t('common.cancel')} onOk={() => collegeForm.submit()} onCancel={() => setCollegeOpen(false)} destroyOnClose>
        <Form form={collegeForm} layout="vertical" onFinish={saveCollege} name="college">
          <Form.Item name="status" label={t('college.status')} tooltip={hint('college.status')} rules={[{ required: true }]}>
            <Select aria-label={t('college.status')} options={STATES.map((s) => ({ value: s, label: t(`college.status.${s}`) }))} />
          </Form.Item>
          <Form.Item name="session_date" label={t('college.session')} tooltip={hint('college.session_date')}><DatePicker format="L" style={{ width: 200 }} /></Form.Item>
          <Form.Item name="bos_ref" label={t('college.bos_ref')} tooltip={hint('college.bos_ref')} rules={[{ max: 80 }]}><Input autoComplete="off" /></Form.Item>
          <Form.Item name="note" label={t('college.note')} tooltip={hint('college.note')} rules={[{ max: 1000 }]}><Input.TextArea autoComplete="off" rows={3} /></Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
