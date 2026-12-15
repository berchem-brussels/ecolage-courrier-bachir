/**
 * Statistiques (CDC CE-126, CL-007) et rapport trimestriel (CE-128), version 0.7.0, étape 20 : par entité et période, regroupées par service,
 * type, canal, langue ou mois : reçus, envoyés, clôturés, délai moyen, part dans le délai, retards en cours. Des nombres seulement.
 * Barres dessinées en CSS (aucune bibliothèque de graphiques ajoutée, E105) ; tableau et export Excel. L'administrateur règle le rapport
 * trimestriel envoyé par courriel aux responsables de service et au registre.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Col, DatePicker, Row, Select, Space, Statistic, Switch, Table, Typography, message } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import api, { ApiError, qs } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useEntities } from '../hooks';

interface Row { key: string; label: string | null; received: number; sent: number; closed: number; avg_days: number | null; in_time_pct: number | null; late_now: number }
interface Stats { from: string; to: string; group: string; rows: Row[]; totals: Omit<Row, 'key' | 'label'> }
interface Report { enabled: boolean; last_quarter: string | null; mail_ready: boolean; next: string }
const GROUPS = ['service', 'type', 'channel', 'lang', 'month'] as const;

export default function StatsPage() {
  const { t } = useI18n();
  const { isAdmin, user } = useAuth();
  const entities = useEntities();
  const allowed = useMemo(() => entities.filter((e) => e.is_active && (isAdmin || (user?.entity_roles || []).some((r) => r.entity_id === e.id && ['secretariat', 'gestionnaire', 'auditeur'].includes(r.role)))), [entities, isAdmin, user]);
  const [entityId, setEntityId] = useState<number | undefined>();
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().startOf('year'), dayjs()]);
  const [group, setGroup] = useState<(typeof GROUPS)[number]>('service');
  const [data, setData] = useState<Stats | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  useEffect(() => { if (!entityId && allowed.length) setEntityId(allowed[0].id); }, [allowed, entityId]);
  const query = useMemo(() => ({ entity_id: entityId, from: range[0].format('YYYY-MM-DD'), to: range[1].format('YYYY-MM-DD'), group }), [entityId, range, group]);
  const load = useCallback(() => { if (entityId) api.get<Stats>(`/stats${qs(query)}`).then(setData).catch(fail);
  }, [query, entityId]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (isAdmin) api.get<Report>('/stats/report').then(setReport).catch(() => setReport(null)); }, [isAdmin]);

  const label = (r: Row) => {
    if (!r.label) return t('stats.unset');
    if (group === 'channel') return r.label.startsWith('out:') ? `${t('stats.sent')} · ${t(`out.mode.${r.label.slice(4)}`)}` : t(`mail.channel.${r.label}`);
    if (group === 'lang') return t(`mail.lang.${r.label}`);
    return r.label;
  };
  const max = Math.max(1, ...(data?.rows || []).map((r) => Math.max(r.received, r.sent)));
  const bar = (n: number, color: string) => <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><div aria-hidden style={{ height: 10, width: `${Math.round((n / max) * 160)}px`, minWidth: n ? 2 : 0, background: color, borderRadius: 2 }} /><span>{n}</span></div>;
  const download = () => { window.location.href = `/api/stats/export${qs(query)}`; };
  const toggleReport = async (enabled: boolean) => { try { setReport(await api.put<Report>('/stats/report', { enabled })); } catch (e) { fail(e); } };
  const sendNow = async () => { try { const r = await api.post<{ period: string; sent: number; skipped?: string }>('/stats/report/send', {}); message.info(r.skipped ? t('stats.report.not_ready') : `${t('stats.report.sent')} ${r.sent} (${r.period})`); } catch (e) { fail(e); } };

  if (allowed.length === 0) return (<div><Typography.Title level={1} style={{ fontSize: 22 }}>{t('nav.stats')}</Typography.Title><Alert type="info" showIcon message={t('stats.norole')} /></div>);
  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <Typography.Title level={1} style={{ fontSize: 22, margin: 0 }}>{t('nav.stats')}</Typography.Title>
        <Button icon={<DownloadOutlined />} onClick={download}>{t('stats.export')}</Button>
      </div>
      <Card style={{ marginBottom: 16 }}>
        <Space wrap size={12}>
          <Select aria-label={t('stats.entity')} value={entityId} onChange={setEntityId} style={{ width: 120 }} options={allowed.map((e) => ({ value: e.id, label: e.code }))} />
          <DatePicker.RangePicker format="L" allowClear={false} value={range} aria-label={t('stats.period')} onChange={(v) => { if (v && v[0] && v[1]) setRange([v[0], v[1]]); }} />
          <Select aria-label={t('stats.group')} value={group} onChange={setGroup} style={{ width: 200 }} options={GROUPS.map((g) => ({ value: g, label: t(`stats.group.${g}`) }))} />
        </Space>
      </Card>
      {data && (
        <>
          <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
            <Col xs={12} md={4}><Card><Statistic title={t('stats.received')} value={data.totals.received} /></Card></Col>
            <Col xs={12} md={4}><Card><Statistic title={t('stats.sent')} value={data.totals.sent} /></Card></Col>
            <Col xs={12} md={4}><Card><Statistic title={t('stats.closed')} value={data.totals.closed} /></Card></Col>
            <Col xs={12} md={4}><Card><Statistic title={t('stats.avg_days')} value={data.totals.avg_days ?? '-'} /></Card></Col>
            <Col xs={12} md={4}><Card><Statistic title={t('stats.in_time')} value={data.totals.in_time_pct ?? '-'} suffix={data.totals.in_time_pct === null ? undefined : '%'} /></Card></Col>
            <Col xs={12} md={4}><Card><Statistic title={t('stats.late_now')} value={data.totals.late_now} /></Card></Col>
          </Row>
          <Card>
            <Table<Row> rowKey="key" size="middle" pagination={false} dataSource={data.rows} scroll={{ x: 'max-content' }} locale={{ emptyText: t('stats.none') }}
              columns={[
                { title: t(`stats.group.${group}`), key: 'g', render: (_: unknown, r: Row) => label(r) },
                { title: t('stats.received'), key: 'r', render: (_: unknown, r: Row) => bar(r.received, '#1677ff') },
                { title: t('stats.sent'), key: 's', render: (_: unknown, r: Row) => bar(r.sent, '#389e0d') },
                { title: t('stats.closed'), dataIndex: 'closed', key: 'c' },
                { title: t('stats.avg_days'), key: 'a', render: (_: unknown, r: Row) => r.avg_days ?? '-' },
                { title: t('stats.in_time'), key: 'i', render: (_: unknown, r: Row) => (r.in_time_pct === null ? '-' : `${r.in_time_pct} %`) },
                { title: t('stats.late_now'), dataIndex: 'late_now', key: 'l' },
              ]} />
          </Card>
        </>
      )}
      {isAdmin && report && (
        <Card title={t('stats.report')} style={{ marginTop: 16, maxWidth: 720 }}>
          <Typography.Paragraph type="secondary">{t('stats.report.help')}</Typography.Paragraph>
          {!report.mail_ready && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={t('stats.report.not_ready')} />}
          <Space wrap>
            <Switch checked={report.enabled} onChange={toggleReport} aria-label={t('stats.report.enabled')} />
            <span>{t('stats.report.enabled')}</span>
            <Button onClick={sendNow} disabled={!report.mail_ready}>{`${t('stats.report.send')} (${report.next})`}</Button>
            {report.last_quarter && <Typography.Text type="secondary">{`${t('stats.report.last')} ${report.last_quarter}`}</Typography.Text>}
          </Space>
        </Card>
      )}
    </div>
  );
}
