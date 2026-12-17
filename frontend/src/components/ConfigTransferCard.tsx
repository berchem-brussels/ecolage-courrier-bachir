/**
 * Export et import de la configuration en un fichier (CDC CP-005, écart E62, version 0.9.0), dans Administration › Paramètres.
 * Le fichier porte le paramétrage (entités, registres, services, types, motifs, jours fériés, rappels, modèles, circuits, règles, FAQ locale,
 * paramètres généraux), jamais un secret, un compte, un contact ni un courrier. L'import se fait en deux temps : la simulation montre, par
 * section, ce qui serait créé, mis à jour, inchangé ou ignoré (avec la raison) ; le bouton d'import ne s'allume qu'après elle, et le serveur
 * exige le jeton de la simulation du même fichier. L'import ajoute et met à jour ; il ne supprime ni ne désactive rien.
 */
import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Modal, Space, Table, Tag, Typography, Upload, message } from 'antd';
import { DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';

interface Detail { key: string; action: 'created' | 'updated' | 'skipped'; reason?: string }
interface Section { section: string; total: number; created: number; updated: number; unchanged: number; skipped: number; details: Detail[] }
interface Totals { total: number; created: number; updated: number; unchanged: number; skipped: number }
interface Result { simulate: boolean; source_version: string | null; sha256: string; totals: Totals; sections: Section[]; simulation_token?: string }
interface Transfer { id: number; direction: 'export' | 'import'; file_sha256: string; app_version: string | null; created_at: string; first_name: string | null; last_name: string | null; summary: { totals?: Totals } | null }

const MAX_BYTES = 2 * 1024 * 1024;

export default function ConfigTransferCard() {
  const { t } = useI18n();
  const [file, setFile] = useState<{ name: string; config: unknown } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [history, setHistory] = useState<Transfer[]>([]);
  const [busy, setBusy] = useState(false);
  // 0.11.7 (E124) : confirmation rendue dans l'application (thème clair ou sombre, rouge « danger » du thème), voir GdprPage.
  const [modal, modalHolder] = Modal.useModal();
  const fail = (e: unknown) => message.error(e instanceof ApiError ? `${e.message}${e.details?.length ? ` (${e.details.join(' ; ')})` : ''}` : t('common.error'));

  const load = useCallback(() => { api.get<Transfer[]>('/config-transfer').then((h) => setHistory(Array.isArray(h) ? h : [])).catch(() => setHistory([])); }, []);
  useEffect(() => { load(); }, [load]);

  const exportFile = async () => {
    setBusy(true);
    try {
      const { blob, name } = await api.download('/config-transfer/export');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      message.success(t('config.export.done'));
      load();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const choose = async (f: File) => {
    setResult(null);
    setFile(null);
    if (f.size > MAX_BYTES) { message.error(t('config.file.too_large')); return; }
    try {
      const config = JSON.parse(await f.text());
      if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('format');
      setFile({ name: f.name, config });
    } catch { message.error(t('config.file.invalid')); }
  };

  const simulate = async () => {
    if (!file) return;
    setBusy(true);
    try { setResult(await api.post<Result>('/config-transfer/simulate', { config: file.config })); } catch (e) { setResult(null); fail(e); } finally { setBusy(false); }
  };

  const runImport = () => modal.confirm({
    title: t('config.import.confirm.title'), content: t('config.import.confirm'), okText: t('config.import'), cancelText: t('common.cancel'),
    onOk: async () => {
      if (!file || !result?.simulation_token) return;
      setBusy(true);
      try {
        const r = await api.post<Result>('/config-transfer/import', { config: file.config, simulation_token: result.simulation_token });
        setResult(r);
        message.success(`${t('config.import.done')} ${r.totals.created} · ${t('config.col.updated')} : ${r.totals.updated}`);
        load();
      } catch (e) { fail(e); } finally { setBusy(false); }
    },
  });

  const reason = (code?: string) => { if (!code) return ''; const k = `config.reason.${code}`; const s = t(k); return s === k ? code : s; };
  const details = (s: Section) => (
    <ul style={{ margin: 0, paddingLeft: 22 }}>
      {s.details.map((d) => <li key={`${d.action}-${d.key}`}><Tag color={d.action === 'skipped' ? 'orange' : d.action === 'created' ? 'green' : 'blue'}>{t(`config.col.${d.action}`)}</Tag>{d.key}{d.reason ? ` : ${reason(d.reason)}` : ''}</li>)}
    </ul>
  );

  return (
    <Card title={t('config.title')} style={{ maxWidth: 960, marginTop: 24 }} data-testid="config-transfer">
      {modalHolder}
      <Alert type="info" showIcon style={{ marginBottom: 16 }} message={t('config.help')} description={t('config.help.never')} />
      <Space wrap style={{ marginBottom: 16 }}>
        <Button icon={<DownloadOutlined />} onClick={exportFile} loading={busy}>{t('config.export')}</Button>
        <Upload name="config-file" id="config-file" accept=".json,application/json" multiple={false} showUploadList={false} disabled={busy} beforeUpload={(f) => { choose(f as File); return false; }}>
          <Button icon={<UploadOutlined />}>{t('config.choose')}</Button>
        </Upload>
      </Space>
      {file && (
        <div style={{ marginBottom: 16 }}>
          <Typography.Paragraph style={{ marginBottom: 8 }}>{t('config.file')} <Typography.Text strong>{file.name}</Typography.Text>{result?.source_version ? ` · ${t('config.source_version')} ${result.source_version}` : ''}</Typography.Paragraph>
          <Space wrap>
            <Button type="primary" onClick={simulate} loading={busy}>{t('config.simulate')}</Button>
            <Button danger disabled={!result || !result.simulate || !result.simulation_token} onClick={runImport}>{t('config.import')}</Button>
          </Space>
        </div>
      )}
      {result && (
        <>
          <Alert type={result.simulate ? (result.totals.skipped ? 'warning' : 'info') : 'success'} showIcon style={{ marginBottom: 12 }}
            message={`${result.simulate ? t('config.result.simulated') : t('config.result.imported')} ${t('config.col.created')} : ${result.totals.created} · ${t('config.col.updated')} : ${result.totals.updated} · ${t('config.col.unchanged')} : ${result.totals.unchanged} · ${t('config.col.skipped')} : ${result.totals.skipped}`} />
          <Table<Section> rowKey="section" size="small" pagination={false} dataSource={result.sections.filter((s) => s.total > 0)} scroll={{ x: 'max-content' }} locale={{ emptyText: t('config.result.empty') }}
            expandable={{ columnTitle: <span className="sr-only">{t('config.col.details')}</span>, rowExpandable: (s) => s.details.length > 0, expandedRowRender: details, defaultExpandedRowKeys: result.sections.filter((s) => s.skipped > 0).map((s) => s.section) }}
            columns={[
              { title: t('config.col.section'), key: 's', render: (_: unknown, s: Section) => t(`config.section.${s.section}`) },
              { title: t('config.col.created'), dataIndex: 'created', key: 'c' },
              { title: t('config.col.updated'), dataIndex: 'updated', key: 'u' },
              { title: t('config.col.unchanged'), dataIndex: 'unchanged', key: 'n' },
              { title: t('config.col.skipped'), dataIndex: 'skipped', key: 'k' },
            ]} />
        </>
      )}
      <Typography.Title level={2} style={{ fontSize: 16, marginTop: 24 }}>{t('config.history')}</Typography.Title>
      <Table<Transfer> rowKey="id" size="small" pagination={false} dataSource={history.slice(0, 10)} scroll={{ x: 'max-content' }} locale={{ emptyText: t('config.history.none') }}
        columns={[
          { title: t('config.history.date'), key: 'd', render: (_: unknown, r: Transfer) => dayjs.utc(r.created_at).local().format('L LT') },
          { title: t('config.history.direction'), key: 'x', render: (_: unknown, r: Transfer) => t(`config.direction.${r.direction}`) },
          { title: t('config.history.author'), key: 'a', render: (_: unknown, r: Transfer) => `${r.first_name || ''} ${r.last_name || ''}`.trim() },
          { title: t('config.history.print'), key: 'h', render: (_: unknown, r: Transfer) => <Typography.Text code>{r.file_sha256.slice(0, 12)}</Typography.Text> },
          { title: t('config.history.result'), key: 'r', render: (_: unknown, r: Transfer) => (r.summary?.totals ? `${t('config.col.created')} : ${r.summary.totals.created} · ${t('config.col.updated')} : ${r.summary.totals.updated} · ${t('config.col.skipped')} : ${r.summary.totals.skipped}` : '') },
        ]} />
    </Card>
  );
}
