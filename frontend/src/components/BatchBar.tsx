/**
 * Traitement en lot dans une liste (CDC CE-154, version 0.6.7) : attribuer, prendre en charge, clore ou exporter les courriers cochés.
 * Le serveur contrôle chaque courrier comme une action unitaire ; un refus n'arrête pas le lot. Le bilan liste les refus avec leur raison.
 */
import { useEffect, useState } from 'react';
import { Alert, Button, Form, Input, List, Modal, Select, Space, Typography, message } from 'antd';
import { CheckOutlined, CloseCircleOutlined, SendOutlined } from '@ant-design/icons';
import api, { ApiError, qs } from '../api';
import { useI18n } from '../contexts/I18nContext';
import { pick } from '../labels';
import ExportMenu from './ExportMenu';

export type BatchAction = 'attribute' | 'take' | 'close';
interface Result { id: number; number: string | null; ok: boolean; code?: string }
interface Outcome { action: BatchAction; total: number; done: number; failed: number; results: Result[] }
interface Option { id: number; label_fr?: string; label_nl?: string | null; name_fr?: string; name_nl?: string | null }

/** Raisons de refus connues ; les autres reçoivent le libellé général. */
const CODES = ['FORBIDDEN', 'NOT_FOUND', 'REASON_REQUIRED', 'TRANSITION', 'CLOSED', 'CANCELLED', 'CONFIDENTIAL_ATTRIBUTED', 'SERVICE_INVALID', 'CLOSE_REASON_INVALID'];

export default function BatchBar({ entityId, ids, actions, exportQuery, onDone, onClear }: {
  entityId?: number; ids: number[]; actions: BatchAction[]; exportQuery: Record<string, string | number | undefined>; onDone: () => void; onClear: () => void;
}) {
  const { t, hint, lang } = useI18n();
  const [open, setOpen] = useState<BatchAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [services, setServices] = useState<Option[]>([]);
  const [reasons, setReasons] = useState<Option[]>([]);
  const [form] = Form.useForm();

  useEffect(() => {
    if (!entityId) return;
    if (actions.includes('attribute')) api.page<Option>(`/services${qs({ entity_id: entityId, is_active: 1, limit: 200 })}`).then((r) => setServices(Array.isArray(r.data) ? r.data : [])).catch(() => setServices([]));
    if (actions.includes('close')) api.page<Option>(`/close-reasons${qs({ entity_id: entityId, is_active: 1, limit: 200 })}`).then((r) => setReasons(Array.isArray(r.data) ? r.data : [])).catch(() => setReasons([]));
  }, [entityId, actions]);

  const run = async (action: BatchAction, extra: Record<string, unknown> = {}) => {
    setBusy(true);
    try {
      const fields: Record<string, unknown> = { action, ids, ...extra };
      const body = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined && v !== ''));
      const r = await api.post<Outcome>('/mails/batch', body);
      setOpen(null);
      setOutcome(r);
      if (r.done > 0) message.success(`${t('batch.done')} ${r.done} / ${r.total}`);
      onDone();
    } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); } finally { setBusy(false); }
  };

  if (ids.length === 0 && !outcome) return null;
  const reason = (code?: string) => (code && CODES.includes(code) ? t(`batch.code.${code}`) : t('batch.code.other'));

  return (
    <div className="no-print" style={{ marginBottom: 12 }}>
      {ids.length > 0 && (
        <Alert type="info" showIcon message={
          <Space wrap>
            <Typography.Text strong>{`${ids.length} ${t('batch.selected.count')}`}</Typography.Text>
            {actions.includes('attribute') && <Button icon={<SendOutlined />} onClick={() => { form.resetFields(); setOpen('attribute'); }}>{t('batch.attribute')}</Button>}
            {actions.includes('take') && <Button icon={<CheckOutlined />} onClick={() => setOpen('take')}>{t('batch.take')}</Button>}
            {actions.includes('close') && <Button icon={<CloseCircleOutlined />} onClick={() => { form.resetFields(); setOpen('close'); }}>{t('batch.close')}</Button>}
            <ExportMenu query={{ ...exportQuery, ids: ids.join(',') }} />
            <Button type="link" onClick={onClear}>{t('batch.clear')}</Button>
          </Space>
        } />
      )}

      <Modal open={open === 'attribute'} title={`${t('batch.attribute')} (${ids.length})`} okText={t('batch.attribute')} cancelText={t('common.cancel')}
        confirmLoading={busy} onOk={() => form.submit()} onCancel={() => setOpen(null)} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={(v) => run('attribute', { service_id: v.service_id, reason: v.reason?.trim() })}>
          <Form.Item name="service_id" label={t('batch.service')} tooltip={hint('batch.service')} rules={[{ required: true, message: t('batch.service') }]}>
            <Select showSearch optionFilterProp="label" aria-label={t('batch.service')} options={services.map((s) => ({ value: s.id, label: pick({ x_fr: s.name_fr, x_nl: s.name_nl }, 'x', lang) }))} />
          </Form.Item>
          <Form.Item name="reason" label={t('batch.reason')} tooltip={hint('batch.reason')} rules={[{ max: 500 }]}>
            <Input.TextArea rows={2} autoComplete="off" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={open === 'take'} title={`${t('batch.take')} (${ids.length})`} okText={t('batch.take')} cancelText={t('common.cancel')}
        confirmLoading={busy} onOk={() => run('take')} onCancel={() => setOpen(null)}>
        <Typography.Paragraph>{t('batch.take.confirm')}</Typography.Paragraph>
      </Modal>

      <Modal open={open === 'close'} title={`${t('batch.close')} (${ids.length})`} okText={t('batch.close')} cancelText={t('common.cancel')}
        confirmLoading={busy} onOk={() => form.submit()} onCancel={() => setOpen(null)} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={(v) => run('close', { close_reason_id: v.close_reason_id, note: v.note?.trim() })}>
          <Form.Item name="close_reason_id" label={t('batch.close_reason')} tooltip={hint('batch.close_reason')} rules={[{ required: true, message: t('batch.close_reason') }]}>
            <Select aria-label={t('batch.close_reason')} options={reasons.map((r) => ({ value: r.id, label: pick({ x_fr: r.label_fr, x_nl: r.label_nl }, 'x', lang) }))} />
          </Form.Item>
          <Form.Item name="note" label={t('batch.note')} tooltip={hint('batch.note')} rules={[{ max: 1000 }]}>
            <Input.TextArea rows={2} autoComplete="off" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={!!outcome} title={t('batch.result')} okText={t('common.close')} cancelButtonProps={{ style: { display: 'none' } }}
        onOk={() => setOutcome(null)} onCancel={() => setOutcome(null)}>
        {outcome && (
          <>
            <Typography.Paragraph>{`${t('batch.result.done')} ${outcome.done} / ${outcome.total}`}</Typography.Paragraph>
            {outcome.failed > 0 && (
              <List size="small" bordered header={<Typography.Text strong>{`${t('batch.result.failed')} (${outcome.failed})`}</Typography.Text>}
                dataSource={outcome.results.filter((r) => !r.ok)}
                renderItem={(r) => <List.Item>{`${r.number || t('batch.hidden')} : ${reason(r.code)}`}</List.Item>} />
            )}
          </>
        )}
      </Modal>
    </div>
  );
}
