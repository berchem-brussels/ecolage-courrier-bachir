/**
 * Délais, rappels et jours fériés d'une entité (CDC CE-075 à CE-077, CP-003), montés dans la page « Types de courrier » :
 * rappel avant l'échéance, escalade au responsable puis au secrétariat, report des échéances, calendrier des jours fériés et de
 * fermeture. Droits : administrateur ou gestionnaire de l'entité (le serveur recontrôle tout). Le calendrier légal belge est proposé.
 */
import { useCallback, useEffect, useState } from 'react';
import { Button, Card, Checkbox, DatePicker, Form, Input, InputNumber, Popconfirm, Select, Space, Table, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import api, { ApiError, qs } from '../api';
import { useI18n } from '../contexts/I18nContext';
import { pick } from '../labels';

interface Settings { reminder_days: number; escalation_days: number; escalation2_days: number; rollover: number }
interface SettingsForm { reminder_days: number; escalation_days: number; escalation2_days: number; rollover: boolean }
interface Holiday { id: number; day: string; label_fr: string; label_nl: string | null; kind: 'ferie' | 'fermeture' }

export default function DeadlinesCard({ entityId }: { entityId: number }) {
  const { t, hint, lang } = useI18n();
  const [form] = Form.useForm();
  const [addForm] = Form.useForm();
  const [year, setYear] = useState(dayjs().year());
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [busy, setBusy] = useState(false);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  const loadSettings = useCallback(async () => {
    try { const s = await api.get<Settings>(`/deadline-settings/${entityId}`); form.setFieldsValue({ ...s, rollover: !!s.rollover }); } catch (e) { fail(e); }
  }, [entityId, form, t]);
  const loadHolidays = useCallback(async () => {
    try { const r = await api.get<Holiday[]>(`/holidays${qs({ entity_id: entityId, year })}`); setHolidays(Array.isArray(r) ? r : []); } catch (e) { fail(e); }
  }, [entityId, year, t]);
  useEffect(() => { loadSettings(); }, [loadSettings]);
  useEffect(() => { loadHolidays(); }, [loadHolidays]);

  const saveSettings = async (v: SettingsForm) => {
    setBusy(true);
    try { await api.put(`/deadline-settings/${entityId}`, { reminder_days: v.reminder_days, escalation_days: v.escalation_days, escalation2_days: v.escalation2_days, rollover: !!v.rollover }); message.success(t('common.saved')); }
    catch (e) { fail(e); } finally { setBusy(false); }
  };
  const addHoliday = async (v: { day: dayjs.Dayjs; label_fr: string; label_nl?: string }) => {
    try {
      await api.post('/holidays', { entity_id: entityId, day: v.day.format('YYYY-MM-DD'), label_fr: v.label_fr.trim(), label_nl: v.label_nl?.trim() || null, kind: 'fermeture' });
      addForm.resetFields(); message.success(t('common.saved')); loadHolidays();
    } catch (e) { fail(e); }
  };
  const remove = async (h: Holiday) => { try { await api.del(`/holidays/${h.id}`); loadHolidays(); } catch (e) { fail(e); } };

  const years = [year - 1, year, year + 1, year + 2].filter((y, i, a) => a.indexOf(y) === i);
  return (
    <Card title={t('deadlines.title')} style={{ marginTop: 16 }}>
      <Typography.Title level={2} style={{ fontSize: 16 }}>{t('deadlines.settings')}</Typography.Title>
      <Form form={form} name="deadline_settings" layout="vertical" onFinish={saveSettings} style={{ maxWidth: 520 }}>
        <Form.Item name="reminder_days" tooltip={hint('deadlines.reminder_days')} label={t('deadlines.reminder_days')} rules={[{ required: true }]}><InputNumber min={0} max={60} /></Form.Item>
        <Form.Item name="escalation_days" tooltip={hint('deadlines.escalation_days')} label={t('deadlines.escalation_days')} rules={[{ required: true }]}><InputNumber min={0} max={60} /></Form.Item>
        <Form.Item name="escalation2_days" tooltip={hint('deadlines.escalation2_days')} label={t('deadlines.escalation2_days')} rules={[{ required: true }]}><InputNumber min={0} max={120} /></Form.Item>
        <Form.Item name="rollover" tooltip={hint('deadlines.rollover')} valuePropName="checked"><Checkbox>{t('deadlines.rollover')}</Checkbox></Form.Item>
        <Button type="primary" htmlType="submit" loading={busy}>{t('common.save')}</Button>
      </Form>

      <Typography.Title level={2} style={{ fontSize: 16, marginTop: 24 }}>{t('deadlines.holidays')}</Typography.Title>
      <Typography.Paragraph type="secondary">{t('deadlines.legal_note')}</Typography.Paragraph>
      <Space wrap style={{ marginBottom: 12 }}>
        <label htmlFor="deadlines-year">{t('deadlines.year')}</label>
        <Select id="deadlines-year" value={year} onChange={setYear} style={{ width: 100 }} options={years.map((y) => ({ value: y, label: String(y) }))} />
      </Space>
      <Table<Holiday> rowKey="id" size="small" pagination={false} dataSource={holidays} scroll={{ x: 'max-content' }} locale={{ emptyText: t('common.nodata') }}
        columns={[
          { title: t('deadlines.day'), dataIndex: 'day', key: 'day', render: (d: string) => dayjs(d).format('dddd L') },
          { title: t('deadlines.label'), key: 'label', render: (_: unknown, h: Holiday) => pick(h, 'label', lang) },
          { title: t('deadlines.kind'), dataIndex: 'kind', key: 'kind', render: (k: Holiday['kind']) => <Tag color={k === 'ferie' ? 'blue' : 'orange'}>{t(`deadlines.kind.${k}`)}</Tag> },
          { title: t('common.actions'), key: 'actions', render: (_: unknown, h: Holiday) => (
            <Popconfirm title={t('deadlines.remove.confirm')} okText={t('deadlines.remove')} cancelText={t('common.cancel')} onConfirm={() => remove(h)}>
              <Button size="small" danger>{t('deadlines.remove')}</Button>
            </Popconfirm>) },
        ]} />
      <Form form={addForm} name="holiday" layout="inline" onFinish={addHoliday} style={{ marginTop: 16, rowGap: 8 }}>
        <Form.Item name="day" tooltip={hint('deadlines.new_day')} label={t('deadlines.day')} rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item>
        <Form.Item name="label_fr" tooltip={hint('deadlines.label_fr')} label={t('deadlines.label_fr')} rules={[{ required: true, whitespace: true, max: 200 }]}><Input autoComplete="off" /></Form.Item>
        <Form.Item name="label_nl" tooltip={hint('deadlines.label_nl')} label={t('deadlines.label_nl')} rules={[{ max: 200 }]}><Input autoComplete="off" /></Form.Item>
        <Button htmlType="submit">{t('deadlines.add')}</Button>
      </Form>
    </Card>
  );
}
