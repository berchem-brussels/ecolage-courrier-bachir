/**
 * Message préparé pour un courrier (CDC CE-090, CE-091, CE-095, CL-005) : le texte vient du modèle de l'entité, dans la langue de
 * l'expéditeur (modifiable). Accusé de réception : envoi par courriel, lettre PDF, « posté ». Autres messages (transfert, transmission,
 * pièces) : texte à copier ou à ouvrir dans la messagerie ; le champ propre au message se saisit ici. Le serveur recontrôle les droits.
 */
import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Input, Modal, Popconfirm, Segmented, Space, Typography, message } from 'antd';
import dayjs from 'dayjs';
import api, { ApiError, qs } from '../api';
import { useI18n } from '../contexts/I18nContext';

export type MessageCode = 'accuse' | 'transfert' | 'transmission' | 'pieces';
interface Preview {
  code: MessageCode; lang: 'fr' | 'nl'; subject: string; body: string; to: string | null; sender_name: string; ack_status: string | null; ack_at: string | null;
  can_email: boolean; can_pdf: boolean; mail_ready: boolean;
}
const EXTRA: Partial<Record<MessageCode, 'destinataire' | 'administration' | 'pieces'>> = { transfert: 'destinataire', transmission: 'administration', pieces: 'pieces' };

export default function MessageModal({ mailId, code, onClose, onChanged, initialExtra }: { mailId: number; code: MessageCode; onClose: () => void; onChanged: () => void; initialExtra?: string }) {
  const { t } = useI18n();
  const [lang, setLang] = useState<'fr' | 'nl' | undefined>(undefined);
  // 0.10.0 : après un transfert, le nom de l'entité de destination est proposé d'office (message « transmission »).
  const [extra, setExtra] = useState(initialExtra || '');
  const [p, setP] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const field = EXTRA[code];
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  const load = useCallback(async () => {
    try { setP(await api.get<Preview>(`/mails/${mailId}/message${qs({ code, lang, ...(field ? { [field]: extra.trim() || undefined } : {}) })}`)); } catch (e) { fail(e); }
  }, [mailId, code, lang, field, extra, t]);
  useEffect(() => { const h = window.setTimeout(load, field ? 350 : 0); return () => window.clearTimeout(h); }, [load, field]);

  const sendEmail = async () => {
    setBusy(true);
    try { await api.post(`/mails/${mailId}/ack/send`, { channel: 'email', lang: p?.lang }); message.success(t('ack.sent')); onChanged(); onClose(); } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const posted = async () => {
    setBusy(true);
    try { await api.post(`/mails/${mailId}/ack/send`, { channel: 'poste' }); message.success(t('ack.posted')); onChanged(); onClose(); } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const pdf = async () => {
    try {
      const { blob, name } = await api.download(`/mails/${mailId}/ack.pdf${qs({ lang: p?.lang })}`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    } catch (e) { fail(e); }
  };
  const copy = async () => {
    if (!p) return;
    try { await navigator.clipboard.writeText(`${p.subject}\n\n${p.body}`); message.success(t('ack.copied')); } catch { message.error(t('common.error')); }
  };
  const done = !!p && (p.ack_status === 'envoye' || p.ack_status === 'pdf');
  const mailto = p ? `mailto:${code === 'pieces' && p.to ? encodeURIComponent(p.to) : ''}?subject=${encodeURIComponent(p.subject)}&body=${encodeURIComponent(p.body)}` : '#';

  return (
    <Modal open title={t(`msg.code.${code}`)} onCancel={onClose} footer={null} width={720} destroyOnClose>
      <Space direction="vertical" style={{ width: '100%' }} size={12}>
        <Segmented aria-label={t('ack.lang')} value={p?.lang || 'fr'} onChange={(v) => setLang(v as 'fr' | 'nl')} options={[{ value: 'fr', label: t('lang.fr') }, { value: 'nl', label: t('lang.nl') }]} />
        {field && (
          <div>
            <label htmlFor="msg-extra" style={{ display: 'block', marginBottom: 4 }}>{t(`msg.field.${field}`)}</label>
            <Input id="msg-extra" name="msg_extra" autoComplete="off" maxLength={300} value={extra} onChange={(e) => setExtra(e.target.value)} />
          </div>
        )}
        {p && (
          <>
            <Typography.Text strong>{p.subject}</Typography.Text>
            <Input.TextArea name="msg_body" autoComplete="off" aria-label={t('ack.body')} readOnly autoSize={{ minRows: 8, maxRows: 18 }} value={p.body} />
            {code === 'accuse' && (
              <Typography.Text type="secondary">
                {p.to ? `${t('ack.to')} ${p.to}` : t('ack.no_address')}
                {done && p.ack_at ? ` · ${t(p.ack_status === 'envoye' ? 'ack.status.envoye' : 'ack.status.pdf')} ${dayjs.utc(p.ack_at).local().format('L')}` : ''}
              </Typography.Text>
            )}
            {code === 'accuse' && !p.mail_ready && p.to && <Alert type="warning" showIcon message={t('ack.mail_not_ready')} />}
            <Space wrap>
              {code === 'accuse' ? (
                <>
                  <Button type="primary" disabled={done || !p.can_email} loading={busy} onClick={sendEmail}>{t('ack.send_email')}</Button>
                  <Button onClick={pdf}>{t('ack.pdf')}</Button>
                  <Popconfirm title={t('ack.posted.confirm')} okText={t('ack.posted.ok')} cancelText={t('common.cancel')} onConfirm={posted} disabled={done}>
                    <Button disabled={done}>{t('ack.posted.button')}</Button>
                  </Popconfirm>
                </>
              ) : (
                <>
                  <Button type="primary" onClick={copy}>{t('ack.copy')}</Button>
                  <Button href={mailto}>{t('ack.open_mail')}</Button>
                </>
              )}
            </Space>
          </>
        )}
      </Space>
    </Modal>
  );
}
