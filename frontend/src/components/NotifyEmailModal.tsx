/**
 * Notifications par courriel (version 0.6.5, CDC CE-141) : chaque personne choisit aucune, immédiate ou résumé quotidien.
 * Le courriel ne porte que le numéro du courrier, son type, la nature de la notification et un lien ; jamais l'objet ni l'expéditeur.
 * Tant que la messagerie n'est pas réglée dans Paramètres, l'écran le dit : le choix est gardé mais rien ne part.
 */
import { useEffect } from 'react';
import { Alert, Form, Modal, Radio, Space, Typography, message } from 'antd';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import GroupItem from './GroupItem';

type Mode = 'aucune' | 'immediate' | 'quotidien';

export default function NotifyEmailModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, savePreferences } = useAuth();
  const { t, hint } = useI18n();
  const [form] = Form.useForm<{ notify_email: Mode }>();
  useEffect(() => { if (open) form.setFieldsValue({ notify_email: user?.notify_email || 'aucune' }); }, [open, user?.notify_email, form]);
  const save = async () => {
    await savePreferences({ notify_email: form.getFieldValue('notify_email') as Mode });
    message.success(t('notifmail.saved'));
    onClose();
  };
  return (
    <Modal open={open} title={t('notifmail.title')} okText={t('common.save')} cancelText={t('common.cancel')} onOk={save} onCancel={onClose}>
      <Typography.Paragraph type="secondary">{t('notifmail.intro')}</Typography.Paragraph>
      {user && !user.mail_ready && <Alert type="info" showIcon style={{ marginBottom: 12 }} message={t('notifmail.not_ready')} />}
      <Form form={form} layout="vertical" initialValues={{ notify_email: user?.notify_email || 'aucune' }}>
        <GroupItem name="notify_email" label={t('notifmail.choice')} tooltip={hint('notifmail.choice')}>
          <Radio.Group name="notify_email">
            <Space direction="vertical">
              <Radio value="aucune">{t('notifmail.aucune')}</Radio>
              <Radio value="immediate">{t('notifmail.immediate')}</Radio>
              <Radio value="quotidien">{t('notifmail.quotidien')}</Radio>
            </Space>
          </Radio.Group>
        </GroupItem>
      </Form>
      <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 0 }}>{t('notifmail.privacy')}</Typography.Paragraph>
    </Modal>
  );
}
