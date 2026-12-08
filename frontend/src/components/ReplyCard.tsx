/**
 * Réponse à un courrier d'entrée (CDC CE-100, CE-101, CE-106) : « Répondre » crée un brouillon de courrier sortant lié, prérempli (destinataire,
 * langue, référence, objet), et l'ouvre dans « Courrier sortant ». « Répondu » s'affiche quand une réponse liée a été envoyée. La carte n'existe
 * que si le serveur annonce le droit de répondre (rights.reply) ou si une réponse est partie.
 */
import { useState } from 'react';
import { Button, Card, Space, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';
import type { Mail } from './MailDrawer';

export interface MailReply { entity_code?: string; answered_at?: string | null; rights?: { reply?: boolean } }

export default function ReplyCard({ mail }: { mail: Mail & MailReply }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  if (!mail.rights?.reply && !mail.answered_at) return null;
  const reply = async () => {
    setBusy(true);
    try {
      const o = await api.post<{ id: number }>('/outgoing', { in_reply_to: mail.id });
      message.success(t('reply.created'));
      navigate(`/sortant?ouvrir=${o.id}${mail.entity_code ? `&entite=${mail.entity_code}` : ''}`);
    } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); } finally { setBusy(false); }
  };
  return (
    <Card size="small" title={t('reply.title')} style={{ marginBottom: 16 }}>
      <Space wrap align="center">
        {mail.answered_at && <Tag color="green">{t('reply.answered')} {dayjs.utc(mail.answered_at).local().format('L')}</Tag>}
        {mail.rights?.reply && <Button onClick={reply} loading={busy}>{t('reply.button')}</Button>}
      </Space>
      {mail.rights?.reply && <Typography.Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>{t('reply.help')}</Typography.Paragraph>}
    </Card>
  );
}
