/**
 * Fiche d'un contact (version 0.6.6) : coordonnées, organisation reliée (CE-130), historique des courriers entrants et sortants que la
 * personne voit (CE-133), personnes reliées à une organisation, fusion d'un doublon dans un autre contact (CE-131, registre).
 */
import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Descriptions, Drawer, Form, Input, Modal, Space, Table, Tag, Typography, message } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';
import { contactLabel } from '../labels';
import { ContactSearchSelect, type Contact } from './ContactForm';

interface HistoryMail { id: number; number: string; received_date?: string; created_at?: string; sent_at?: string | null; subject: string; status: string }
interface History {
  contact: Contact;
  incoming: { total: number; rows: HistoryMail[] };
  outgoing: { total: number; rows: HistoryMail[] };
  members: { id: number; name: string; first_name: string | null; email: string | null; is_active: number }[];
}

export default function ContactDrawer({ id, onClose, onChanged, onOpen }: { id: number | null; onClose: () => void; onChanged: () => void; onOpen: (id: number) => void }) {
  const { t, hint } = useI18n();
  const [data, setData] = useState<History | null>(null);
  const [merging, setMerging] = useState(false);
  const [form] = Form.useForm<{ into_id: number; reason: string }>();
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  const load = useCallback(async () => {
    if (!id) { setData(null); return; }
    try { setData(await api.get<History>(`/contacts/${id}/history`)); } catch (e) { fail(e); }
  }, [id, t]);
  useEffect(() => { load(); }, [load]);

  const merge = async (v: { into_id: number; reason: string }) => {
    if (!data) return;
    try {
      const r = await api.post<{ moved: { mails: number; outgoing: number; members: number } }>(`/contacts/${data.contact.id}/merge`, { into_id: v.into_id, reason: v.reason.trim() });
      message.success(`${t('contact.merge.done')} ${r.moved.mails + r.moved.outgoing}`);
      setMerging(false);
      onChanged();
      onOpen(v.into_id);
    } catch (e) { fail(e); }
  };

  const c = data?.contact;
  const address = c ? [c.street, [c.postal_code, c.city].filter(Boolean).join(' '), c.country].filter(Boolean).join(', ') : '';
  
  return (
    <Drawer open={id !== null} onClose={onClose} width={720} title={c ? contactLabel(c) : t('contact.sheet')} destroyOnClose>
      {c && (
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          {!c.is_active && (
            <Alert type="warning" showIcon message={c.merged_into ? t('contact.merged_into') : t('common.inactive')}
              description={<span>{c.cancel_reason}{c.merged_into ? <> {' '}<Button type="link" size="small" onClick={() => onOpen(c.merged_into as number)}>{t('contact.open_kept')}</Button></> : null}</span>} />
          )}
          <Descriptions size="small" column={1} bordered>
            <Descriptions.Item label={t('contact.kind')}>{t(`contact.kind.${c.kind}`)}</Descriptions.Item>
            {c.kind === 'personne' && (
              <Descriptions.Item label={t('contact.organisation_id')}>
                {c.organisation_id ? <Button type="link" size="small" style={{ padding: 0 }} onClick={() => onOpen(c.organisation_id as number)}>{c.organisation_name}</Button> : (c.organisation || '—')}
              </Descriptions.Item>
            )}
            {c.kind === 'organisation' && <Descriptions.Item label={t('contact.company_number')}>{c.company_number || '—'}</Descriptions.Item>}
            <Descriptions.Item label={t('contact.email')}>{c.email || '—'}</Descriptions.Item>
            <Descriptions.Item label={t('contact.phone')}>{c.phone || '—'}</Descriptions.Item>
            <Descriptions.Item label={t('contact.address')}>{address || '—'}</Descriptions.Item>
            <Descriptions.Item label={t('contact.lang')}>{t(`mail.lang.${c.lang}`)}</Descriptions.Item>
          </Descriptions>

          <div>
            <Typography.Title level={2} style={{ fontSize: 16 }}>{t('contact.history.incoming')} ({data.incoming.total})</Typography.Title>
            <Table<HistoryMail> rowKey="id" size="small" pagination={false} dataSource={data.incoming.rows} locale={{ emptyText: t('contact.history.none') }}
              columns={[
                { title: t('mail.number'), dataIndex: 'number', key: 'number' },
                { title: t('mail.received_date'), dataIndex: 'received_date', key: 'date' },
                { title: t('mail.subject'), dataIndex: 'subject', key: 'subject' },
                { title: t('common.status'), dataIndex: 'status', key: 'status', render: (s: string) => <Tag>{t(`mail.status.${s}`)}</Tag> },
              ]} />
          </div>
          <div>
            <Typography.Title level={2} style={{ fontSize: 16 }}>{t('contact.history.outgoing')} ({data.outgoing.total})</Typography.Title>
            <Table<HistoryMail> rowKey="id" size="small" pagination={false} dataSource={data.outgoing.rows} locale={{ emptyText: t('contact.history.none') }}
              columns={[
                { title: t('mail.number'), dataIndex: 'number', key: 'number', render: (n: string | null) => n || '—' },
                { title: t('contact.history.date'), key: 'date', render: (_, o) => (o.sent_at || o.created_at || '').slice(0, 10) },
                { title: t('mail.subject'), dataIndex: 'subject', key: 'subject' },
                { title: t('common.status'), dataIndex: 'status', key: 'status', render: (s: string) => <Tag>{t(`out.status.${s}`)}</Tag> },
              ]} />
          </div>
          {c.kind === 'organisation' && (
            <div>
              <Typography.Title level={2} style={{ fontSize: 16 }}>{t('contact.members')} ({data.members.length})</Typography.Title>
              {data.members.length === 0 ? <Typography.Text type="secondary">{t('contact.members.none')}</Typography.Text> : (
                <Space wrap>{data.members.map((m) => <Button key={m.id} size="small" onClick={() => onOpen(m.id)}>{[m.name, m.first_name].filter(Boolean).join(' ')}{m.is_active ? '' : ` (${t('common.inactive')})`}</Button>)}</Space>
              )}
            </div>
          )}
          <Space wrap>
            {/* Droit d'accès (CG-011, 0.7.0) : fiche et courriers visibles en un fichier Excel ; l'export est inscrit au journal. */}
            <Button icon={<DownloadOutlined />} href={`/api/contacts/${c.id}/export`}>{t('contact.export')}</Button>
            {c.is_active ? <Button danger onClick={() => { form.resetFields(); setMerging(true); }}>{t('contact.merge')}</Button> : null}
          </Space>
        </Space>
      )}
      <Modal open={merging} title={t('contact.merge')} okText={t('contact.merge.confirm')} cancelText={t('common.cancel')} okButtonProps={{ danger: true }}
        onOk={() => form.submit()} onCancel={() => setMerging(false)} destroyOnClose>
        <Typography.Paragraph type="secondary">{t('contact.merge.intro')}</Typography.Paragraph>
        <Form form={form} layout="vertical" onFinish={merge}>
          <Form.Item name="into_id" label={t('contact.merge.into')} tooltip={hint('contact.merge.into')} rules={[{ required: true, message: t('contact.merge.into') }]}>
            {c ? <ContactSearchSelect kind={c.kind} exclude={c.id} label={t('contact.merge.into')} /> : <span />}
          </Form.Item>
          <Form.Item name="reason" label={t('common.reason')} tooltip={hint('contact.merge.reason')} rules={[{ required: true, whitespace: true, max: 500 }]}>
            <Input autoComplete="off" />
          </Form.Item>
        </Form>
      </Modal>
    </Drawer>
  );
}
