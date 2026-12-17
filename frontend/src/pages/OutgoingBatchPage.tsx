/**
 * Envoi en série du courrier sortant (version 0.6.3, CDC CE-107, E89), pour le registre d'une entité (secrétariat, gestionnaire) :
 * les courriers validés qui attendent de partir (validés le jour choisi ou avant), leurs lettres imprimées en un seul PDF, leur envoi par la
 * poste noté en une fois, puis la liste de dépôt postal du jour. Un courrier qui porte un document final déposé (CE-103) s'imprime depuis son
 * lien : le serveur ne sait pas assembler des PDF (D-02). L'entité et le jour sont gardés dans l'adresse.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, DatePicker, Popconfirm, Space, Table, Tag, Typography, message } from 'antd';
import { PrinterOutlined, SendOutlined, FileTextOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useSearchParams } from 'react-router-dom';
import api, { ApiError, qs } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useEntities } from '../hooks';
import { contactLabel } from '../labels';
import { useEntityParam } from '../components/EntityChoice';
import OutgoingDrawer from '../components/OutgoingDrawer';

export interface BatchRow {
  id: number; number: string; status: string; lang: 'fr' | 'nl'; subject: string; validated_at: string | null; sent_at: string | null; send_mode: string | null; tracking_number: string | null;
  recipient_kind: string; recipient_name: string; recipient_first_name: string | null; recipient_organisation: string | null;
  recipient_street: string | null; recipient_postal_code: string | null; recipient_city: string | null; recipient_country: string | null; has_document: boolean;
}
interface Day { entity_id: number; date: string; to_print: BatchRow[]; posted: BatchRow[] }

const address = (r: BatchRow) => [r.recipient_street, [r.recipient_postal_code, r.recipient_city].filter(Boolean).join(' '), r.recipient_country].filter(Boolean).join(', ');
const who = (r: BatchRow) => contactLabel({ kind: r.recipient_kind, name: r.recipient_name, first_name: r.recipient_first_name, organisation: r.recipient_organisation });

async function save(path: string) {
  const { blob, name } = await api.download(path);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

export default function OutgoingBatchPage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const entities = useEntities();
  const roles = user?.entity_roles || [];
  const allowed = useMemo(() => entities.filter((e) => roles.some((r) => r.entity_id === e.id && ['secretariat', 'gestionnaire'].includes(r.role))), [entities, roles]);
  const entity = useEntityParam(allowed);
  const date = params.get('jour') && dayjs(params.get('jour')!, 'YYYY-MM-DD', true).isValid() ? params.get('jour')! : undefined;
  const [day, setDay] = useState<Day | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [target, setTarget] = useState<number | null>(null);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  const load = useCallback(async () => {
    if (!entity) return;
    setLoading(true);
    try { setDay(await api.get<Day>(`/outgoing/batch${qs({ entity_id: entity.id, date })}`)); setSelected([]); } catch (e) { fail(e); } finally { setLoading(false); }
  }, [entity, date, t]);
  useEffect(() => { load(); }, [load]);

  const setDate = (d: dayjs.Dayjs | null) => { const p = new URLSearchParams(params); if (d) p.set('jour', d.format('YYYY-MM-DD')); else p.delete('jour'); setParams(p, { replace: true }); };
  const run = async (key: string, fn: () => Promise<void>) => { setBusy(key); try { await fn(); } catch (e) { fail(e); } finally { setBusy(null); } };
  const printLetters = () => run('print', () => save(`/outgoing/batch/letters${qs({ entity_id: entity!.id, date: day?.date, ids: selected.length ? selected.join(',') : undefined })}`));
  const depositList = () => run('list', () => save(`/outgoing/batch/deposit-list${qs({ entity_id: entity!.id, date: day?.date, lang })}`));
  const markSent = () => run('send', async () => { await api.post('/outgoing/batch/send', { entity_id: entity!.id, ids: selected }); message.success(t('batch.mark_sent.done')); await load(); });

  // Le message dépend des rôles de la personne, pas de la liste des entités (encore vide pendant son chargement).
  if (!roles.some((r) => ['secretariat', 'gestionnaire'].includes(r.role))) return <Alert type="info" showIcon message={t('batch.norole')} />;
  const toPrint = day?.to_print || [];
  const letters = toPrint.filter((r) => !r.has_document && (selected.length === 0 || selected.includes(r.id)));
  const numberCell = (r: BatchRow) => <Button type="link" style={{ padding: 0, fontWeight: 600 }} onClick={() => setTarget(r.id)}>{r.number}</Button>;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 12, flexWrap: 'wrap' }}>
        <Typography.Title level={1} style={{ fontSize: 22, margin: 0 }}>{t('batch.title')}{entity ? ` · ${entity.code}` : ''}</Typography.Title>
        <Space wrap>
          <label htmlFor="batch-date">{t('batch.date')}</label>
          <DatePicker id="batch-date" name="batch_date" allowClear={false} value={day ? dayjs(day.date) : (date ? dayjs(date) : dayjs())} format="L" onChange={setDate} />
        </Space>
      </div>
      <Typography.Paragraph type="secondary">{t('batch.help')}</Typography.Paragraph>

      <Card title={t('batch.to_print')} style={{ marginBottom: 16 }}
        extra={<Space wrap>
          <Button icon={<PrinterOutlined />} loading={busy === 'print'} disabled={letters.length === 0} onClick={printLetters}>{t('batch.print')}</Button>
          <Popconfirm title={t('batch.mark_sent.confirm')} okText={t('batch.mark_sent')} cancelText={t('common.cancel')} onConfirm={markSent} disabled={selected.length === 0}>
            <Button type="primary" icon={<SendOutlined />} loading={busy === 'send'} disabled={selected.length === 0}>{t('batch.mark_sent')}{selected.length ? ` (${selected.length})` : ''}</Button>
          </Popconfirm>
        </Space>}>
        <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>{t('batch.to_print.help')} {t('batch.recommande')}</Typography.Paragraph>
        <Table<BatchRow> rowKey="id" size="middle" loading={loading} dataSource={toPrint} pagination={false} scroll={{ x: 'max-content' }} locale={{ emptyText: t('batch.empty.to_print') }}
          rowSelection={{ selectedRowKeys: selected, onChange: (k) => setSelected(k as number[]), getTitleCheckboxProps: () => ({ 'aria-label': t('batch.select_all') }), getCheckboxProps: (r) => ({ 'aria-label': `${r.number} ${t('batch.selected')}` }) as never }}
          columns={[
            { title: t('out.col.number'), key: 'number', render: (_: unknown, r: BatchRow) => numberCell(r) },
            { title: t('out.recipient'), key: 'recipient', render: (_: unknown, r: BatchRow) => who(r) },
            { title: t('batch.address'), key: 'address', render: (_: unknown, r: BatchRow) => address(r) },
            { title: t('batch.validated_on'), key: 'validated', render: (_: unknown, r: BatchRow) => (r.validated_at ? dayjs.utc(r.validated_at).local().format('L') : '') },
            { title: t('batch.document'), key: 'document', render: (_: unknown, r: BatchRow) => (r.has_document
              ? <Space size={4} wrap><Tag color="blue">{t('batch.document.final')}</Tag><a href={`/api/outgoing/${r.id}/document`} target="_blank" rel="noopener noreferrer"><FileTextOutlined /> {t('out.doc.open')}</a></Space>
              : <Typography.Text type="secondary">{t('batch.document.letter')}</Typography.Text>) },
          ]} />
      </Card>

      <Card title={t('batch.posted')} extra={<Button icon={<PrinterOutlined />} loading={busy === 'list'} disabled={(day?.posted || []).length === 0} onClick={depositList}>{t('batch.deposit_list')}</Button>}>
        <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>{t('batch.posted.help')}</Typography.Paragraph>
        <Table<BatchRow> rowKey="id" size="middle" loading={loading} dataSource={day?.posted || []} pagination={false} scroll={{ x: 'max-content' }} locale={{ emptyText: t('batch.empty.posted') }}
          columns={[
            { title: t('out.col.number'), key: 'number', render: (_: unknown, r: BatchRow) => numberCell(r) },
            { title: t('out.recipient'), key: 'recipient', render: (_: unknown, r: BatchRow) => who(r) },
            { title: t('batch.address'), key: 'address', render: (_: unknown, r: BatchRow) => address(r) },
            { title: t('out.send.mode'), key: 'mode', render: (_: unknown, r: BatchRow) => t(`out.mode.${r.send_mode}`) },
            { title: t('out.tracking.short'), key: 'tracking', render: (_: unknown, r: BatchRow) => r.tracking_number || '' },
          ]} />
      </Card>
      <OutgoingDrawer target={target} entityId={entity?.id} onClose={() => setTarget(null)} onChanged={load} />
    </div>
  );
}
