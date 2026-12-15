/**
 * Assistants IA reliés au compte de la personne par OAuth 2.1 (standard 7.4 et 17.6), version 0.8.0, étape 21 : nom déclaré par
 * l'assistant, date de la liaison, dernier usage, bouton « Déconnecter ». Un assistant agit sous l'identité et les droits de la personne,
 * sur le connecteur MCP seulement. L'adresse du connecteur est rappelée ici pour la donner à l'assistant.
 */
import { useCallback, useEffect, useState } from 'react';
import { Button, List, Modal, Popconfirm, Typography, message } from 'antd';
import dayjs from 'dayjs';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';

interface Grant { client_id: string; client_name: string; since: string; last_used_at: string | null }

export default function GrantsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const [grants, setGrants] = useState<Grant[]>([]);
  const load = useCallback(() => { api.get<Grant[]>('/oauth/grants').then((r) => setGrants(Array.isArray(r) ? r : [])).catch(() => setGrants([])); }, []);
  useEffect(() => { if (open) load(); }, [open, load]);
  const revoke = async (g: Grant) => {
    try { await api.del(`/oauth/grants/${g.client_id}`); message.success(t('grant.revoked')); load(); } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); }
  };
  return (
    <Modal open={open} title={t('grant.title')} footer={<Button onClick={onClose}>{t('common.close')}</Button>} onCancel={onClose}>
      <Typography.Paragraph>{t('grant.help')}</Typography.Paragraph>
      <Typography.Paragraph>{t('grant.address')}<br /><Typography.Text copyable code>{`${window.location.origin}/api/mcp`}</Typography.Text></Typography.Paragraph>
      <List size="small" dataSource={grants} locale={{ emptyText: t('grant.none') }} renderItem={(g) => (
        <List.Item actions={[
          <Popconfirm key="r" title={t('grant.revoke.confirm')} okText={t('grant.revoke')} cancelText={t('common.cancel')} onConfirm={() => revoke(g)}><Button size="small" danger>{t('grant.revoke')}</Button></Popconfirm>]}>
          <List.Item.Meta title={g.client_name} description={`${t('grant.since')} ${dayjs.utc(g.since).local().format('L LT')}${g.last_used_at ? ` · ${t('grant.last_used')} ${dayjs.utc(g.last_used_at).local().format('L LT')}` : ''}`} />
        </List.Item>
      )} />
    </Modal>
  );
}
