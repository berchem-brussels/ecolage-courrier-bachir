/**
 * Export et impression d'une liste (CDC CE-127) : Excel et CSV avec les filtres et le tri en cours, impression de la liste entière.
 * Le fichier vient du serveur, qui applique les mêmes droits que la liste ; une erreur du serveur s'affiche avec son message.
 */
import { useState } from 'react';
import { Button, Dropdown, message } from 'antd';
import type { MenuProps } from 'antd';
import { DownloadOutlined, FileExcelOutlined, FileTextOutlined, PrinterOutlined } from '@ant-design/icons';
import api, { ApiError, qs } from '../api';
import { useI18n } from '../contexts/I18nContext';

export default function ExportMenu({ query, onPrint }: { query: Record<string, string | number | undefined>; onPrint?: () => void }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);

  const run = async (format: 'xlsx' | 'csv') => {
    setBusy(true);
    try {
      const { blob, name } = await api.download(`/mails/export${qs({ ...query, format })}`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      message.success(t('export.done'));
    } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); } finally { setBusy(false); }
  };

  const items: MenuProps['items'] = [
    { key: 'xlsx', icon: <FileExcelOutlined />, label: t('export.xlsx') },
    { key: 'csv', icon: <FileTextOutlined />, label: t('export.csv') },
    ...(onPrint ? [{ key: 'print', icon: <PrinterOutlined />, label: t('export.print') }] : []),
  ];
  return (
    <Dropdown trigger={['click']} menu={{ items, onClick: ({ key }) => (key === 'print' ? onPrint?.() : run(key as 'xlsx' | 'csv')) }}>
      <Button icon={<DownloadOutlined />} loading={busy}>{t('export.menu')}</Button>
    </Dropdown>
  );
}
