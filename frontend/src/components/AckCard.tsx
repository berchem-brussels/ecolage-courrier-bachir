/**
 * Accusé de réception et messages préparés d'un courrier (CDC CE-090, CE-091, CE-095) : état de l'accusé, accès au texte, à l'envoi, à la
 * lettre PDF, et aux autres messages types (transfert, transmission, pièces complémentaires). Registre de l'entité seulement : la carte
 * n'existe que si le serveur annonce le droit (rights.message). Aucune adresse n'est affichée sur la fiche : elle se lit dans le message.
 */
import { useState } from 'react';
import { Button, Card, Select, Space, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import api from '../api';
import { useI18n } from '../contexts/I18nContext';
import type { Mail } from './MailDrawer';
import MessageModal, { type MessageCode } from './MessageModal';

export interface MailAck { ack_status?: string | null; ack_at?: string | null; rights?: { message?: boolean } }
const COLOR: Record<string, string> = { a_envoyer: 'orange', sans_adresse: 'orange', envoye: 'green', pdf: 'green' };

export default function AckCard({ mail, onChanged }: { mail: Mail & MailAck; onChanged: (m: Mail) => void }) {
  const { t } = useI18n();
  const [code, setCode] = useState<MessageCode | null>(null);
  if (!mail.rights?.message) return null;
  const status = mail.ack_status;
  return (
    <Card size="small" title={t('ack.title')} style={{ marginBottom: 16 }}>
      <Space wrap align="center" style={{ marginBottom: 8 }}>
        <Typography.Text strong>{t('ack.status')} :</Typography.Text>
        {status
          ? <Tag color={COLOR[status]}>{t(`ack.status.${status}`)}{mail.ack_at && (status === 'envoye' || status === 'pdf') ? ` · ${dayjs.utc(mail.ack_at).local().format('L')}` : ''}</Tag>
          : <Typography.Text type="secondary">{t('ack.status.none')}</Typography.Text>}
      </Space>
      <div>
        <Space wrap>
          <Button onClick={() => setCode('accuse')}>{t('ack.open')}</Button>
          <Select aria-label={t('msg.prepare')} placeholder={t('msg.prepare')} style={{ minWidth: 260 }} value={null as never}
            options={(['transfert', 'transmission', 'pieces'] as const).map((c) => ({ value: c, label: t(`msg.code.${c}`) }))} onChange={(c) => setCode(c as MessageCode)} />
        </Space>
      </div>
      {code && <MessageModal mailId={mail.id} code={code} onClose={() => setCode(null)} onChanged={async () => { try { onChanged(await api.get<Mail>(`/mails/${mail.id}`)); } catch { /* la fiche garde son état : le serveur a déjà tranché */ } }} />}
    </Card>
  );
}
