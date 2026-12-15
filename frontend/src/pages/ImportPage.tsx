/**
 * Import des services et des agents (CDC CI-020, standard 17.6), version 0.8.0, étape 18. Trois temps : Fichier (modèle Excel à
 * télécharger, dépôt d'un classeur ou d'un CSV), Correspondance (colonnes du fichier reliées aux champs, aperçu), Résultat (simulation
 * sans écriture, puis import, avec l'action et la raison de chaque ligne). Réservé à l'administrateur. L'import n'efface jamais rien.
 */
import { useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Segmented, Select, Space, Statistic, Steps, Table, Tag, Typography, Upload, message } from 'antd';
import { DownloadOutlined, InboxOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';

type Resource = 'services' | 'agents';
interface Analysis { resource: Resource; headers: string[]; sample: string[][]; total: number; mapping: Record<string, number>; fields: { key: string; required: boolean }[] }
interface Line { line: number; action: 'created' | 'updated' | 'unchanged' | 'skipped'; reason?: string; warning?: string }
interface Report { simulate: boolean; total: number; created: number; updated: number; unchanged: number; skipped: number; lines: Line[] }
interface Run { id: number; resource: Resource; file_name: string | null; total: number; created: number; updated: number; unchanged: number; skipped: number; created_at: string; first_name: string | null; last_name: string | null }
const COLOR = { created: 'green', updated: 'blue', unchanged: 'default', skipped: 'orange' } as const;

export default function ImportPage() {
  const { t, hint } = useI18n();
  const [resource, setResource] = useState<Resource>('services');
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [history, setHistory] = useState<Run[]>([]);
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();
  const fail = (e: unknown) => message.error(e instanceof ApiError ? `${e.message}${e.details ? ` (${e.details.join(', ')})` : ''}` : t('common.error'));
  const loadHistory = () => { api.get<Run[]>('/imports').then((r) => setHistory(Array.isArray(r) ? r : [])).catch(() => setHistory([])); };
  useEffect(() => { loadHistory(); }, []);
  // Explication de chaque champ de la correspondance (clés écrites en toutes lettres : le contrôle de l'aide les retrouve).
  const fieldHint: Record<string, string> = {
    'services.name_fr': hint('imp.field.services.name_fr'), 'services.name_nl': hint('imp.field.services.name_nl'), 'services.parent': hint('imp.field.services.parent'), 'services.entities': hint('imp.field.services.entities'),
    'agents.email': hint('imp.field.agents.email'), 'agents.first_name': hint('imp.field.agents.first_name'), 'agents.last_name': hint('imp.field.agents.last_name'), 'agents.lang': hint('imp.field.agents.lang'),
    'agents.entity': hint('imp.field.agents.entity'), 'agents.role': hint('imp.field.agents.role'), 'agents.services': hint('imp.field.agents.services'),
  };
  const step = report ? 2 : (analysis ? 1 : 0);
  const restart = () => { setFile(null); setAnalysis(null); setReport(null); form.resetFields(); };

  const analyse = async (f: File) => {
    setBusy(true);
    try {
      const a = await api.upload<Analysis>(`/imports/${resource}/analyse`, f, f.name);
      setFile(f); setAnalysis(a); setReport(null);
      form.setFieldsValue(Object.fromEntries(a.fields.map((x) => [x.key, a.mapping[x.key]])));
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const run = async (simulate: boolean) => {
    if (!file || !analysis) return;
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const mapping = Object.fromEntries(Object.entries(v as Record<string, number | undefined>).filter(([, i]) => i !== undefined && i !== null));
    setBusy(true);
    try {
      setReport(await api.upload<Report>(`/imports/${resource}/run`, file, file.name, { mapping: JSON.stringify(mapping), simulate: simulate ? 1 : 0 }));
      if (!simulate) { message.success(t('imp.done')); loadHistory(); }
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  return (
    <div>
      <Typography.Title level={1} style={{ fontSize: 22 }}>{t('nav.import')}</Typography.Title>
      <Card style={{ marginBottom: 16 }}>
        <Typography.Paragraph type="secondary">{t('imp.intro')}</Typography.Paragraph>
        <Steps current={step} size="small" style={{ marginBottom: 20, maxWidth: 640 }} items={[{ title: t('imp.step.file') }, { title: t('imp.step.mapping') }, { title: t('imp.step.result') }]} />
        {step === 0 && (
          <>
            <Space wrap style={{ marginBottom: 16 }}>
              <Segmented<Resource> aria-label={t('imp.resource')} value={resource} onChange={setResource} options={[{ value: 'services', label: t('imp.resource.services') }, { value: 'agents', label: t('imp.resource.agents') }]} />
              <Button icon={<DownloadOutlined />} onClick={() => { window.location.href = `/api/imports/${resource}/template`; }}>{t('imp.template')}</Button>
            </Space>
            <Typography.Paragraph>{t(`imp.columns.${resource}`)}</Typography.Paragraph>
            <Upload.Dragger name="file" multiple={false} showUploadList={false} disabled={busy} beforeUpload={(f) => { analyse(f as File); return false; }} id="import-file">
              <p className="ant-upload-drag-icon"><InboxOutlined /></p>
              <p className="ant-upload-text">{t('imp.drop')}</p>
              <p className="ant-upload-hint">{t('imp.drop.hint')}</p>
            </Upload.Dragger>
          </>
        )}
        {step >= 1 && analysis && (
          <>
            <Typography.Paragraph><strong>{file?.name}</strong>{` · ${analysis.total} ${t('imp.rows')}`}</Typography.Paragraph>
            <Form form={form} layout="vertical" name="import-mapping" disabled={step === 2 && !!report && !report.simulate}>
              <Space wrap size={12} align="start">
                {analysis.fields.map((f) => (
                  <Form.Item key={f.key} name={f.key} label={t(`imp.field.${resource}.${f.key}`)} tooltip={fieldHint[`${resource}.${f.key}`]} rules={[{ required: f.required, message: t('imp.field.required') }]}>
                    <Select allowClear aria-label={t(`imp.field.${resource}.${f.key}`)} style={{ width: 220 }} placeholder={t('imp.column.none')} options={analysis.headers.map((h, i) => ({ value: i, label: h || `${t('imp.column')} ${i + 1}` }))} />
                  </Form.Item>
                ))}
              </Space>
            </Form>
            <Typography.Title level={2} style={{ fontSize: 15 }}>{t('imp.preview')}</Typography.Title>
            <Table size="small" pagination={false} scroll={{ x: 'max-content' }} style={{ marginBottom: 16 }} rowKey={(r) => r.key}
              dataSource={analysis.sample.map((r, i) => ({ key: String(i), cells: r }))}
              columns={analysis.headers.map((h, i) => ({ title: h || `${t('imp.column')} ${i + 1}`, key: String(i), render: (_: unknown, r: { cells: string[] }) => r.cells[i] }))} />
            <Space wrap>
              <Button onClick={restart}>{t('imp.restart')}</Button>
              <Button loading={busy} onClick={() => run(true)}>{t('imp.simulate')}</Button>
              <Button type="primary" loading={busy} disabled={!report || !report.simulate} onClick={() => run(false)}>{t('imp.run')}</Button>
            </Space>
            {!report && <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>{t('imp.simulate.first')}</Typography.Paragraph>}
          </>
        )}
        {report && (
          <div style={{ marginTop: 20 }}>
            <Alert type={report.simulate ? 'info' : 'success'} showIcon style={{ marginBottom: 12 }} message={report.simulate ? t('imp.result.simulated') : t('imp.result.done')}
              description={resource === 'agents' && !report.simulate && report.created > 0 ? t('imp.result.passwords') : undefined} />
            <Space wrap size={24} style={{ marginBottom: 12 }}>
              <Statistic title={t('imp.action.created')} value={report.created} />
              <Statistic title={t('imp.action.updated')} value={report.updated} />
              <Statistic title={t('imp.action.unchanged')} value={report.unchanged} />
              <Statistic title={t('imp.action.skipped')} value={report.skipped} />
            </Space>
            <Table<Line> size="small" rowKey="line" pagination={{ pageSize: 50, hideOnSinglePage: true }} dataSource={report.lines}
              columns={[
                { title: t('imp.line'), dataIndex: 'line', key: 'l', width: 90 },
                { title: t('imp.action'), key: 'a', render: (_: unknown, l: Line) => <Tag color={COLOR[l.action]}>{t(`imp.action.${l.action}`)}</Tag> },
                { title: t('imp.reason'), key: 'r', render: (_: unknown, l: Line) => (l.reason || l.warning ? t(`imp.reason.${l.reason || l.warning}`) : '') },
              ]} />
          </div>
        )}
      </Card>
      <Card title={t('imp.history')}>
        <Table<Run> size="small" rowKey="id" pagination={false} dataSource={history} scroll={{ x: 'max-content' }} locale={{ emptyText: t('imp.history.none') }}
          columns={[
            { title: t('imp.history.date'), key: 'd', render: (_: unknown, r: Run) => dayjs.utc(r.created_at).local().format('L LT') },
            { title: t('imp.resource'), key: 'r', render: (_: unknown, r: Run) => t(`imp.resource.${r.resource}`) },
            { title: t('imp.history.file'), dataIndex: 'file_name', key: 'f' },
            { title: t('imp.history.by'), key: 'b', render: (_: unknown, r: Run) => `${r.first_name || ''} ${r.last_name || ''}`.trim() },
            { title: t('imp.action.created'), dataIndex: 'created', key: 'c' },
            { title: t('imp.action.updated'), dataIndex: 'updated', key: 'u' },
            { title: t('imp.action.skipped'), dataIndex: 'skipped', key: 's' },
          ]} />
      </Card>
    </div>
  );
}
