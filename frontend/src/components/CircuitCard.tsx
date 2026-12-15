/**
 * Circuit de visa d'un courrier (CDC CE-064, CE-065), version 0.7.0 : étapes avec leur état (fait, en cours, à venir), qui a visé et quand,
 * remarques ; boutons « Viser », « Viser avec remarque », « Réorienter » pour l'acteur de l'étape en cours (aussi sur smartphone).
 */
import { useState } from 'react';
import { Alert, Button, Card, Input, Modal, Space, Steps, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import api, { ApiError } from '../api';
import { useI18n } from '../contexts/I18nContext';
import { pick } from '../labels';

export interface CircuitStepView { position: number; kind: string; actor: string; actor_first_name: string | null; actor_last_name: string | null; label_fr: string; label_nl: string | null; state: string; done_by: string | null; done_at: string | null; remark: string | null }
export interface CircuitView { id: number; name_fr: string; name_nl: string | null; status: 'en_cours' | 'termine' | 'interrompu'; position: number; steps: CircuitStepView[]; can_act: boolean }

export default function CircuitCard({ mailId, circuit, onChanged }: { mailId: number; circuit: CircuitView; onChanged: (c: CircuitView) => void }) {
  const { t, lang } = useI18n();
  const [mode, setMode] = useState<'vise_remarque' | 'reoriente' | null>(null);
  const [remark, setRemark] = useState('');
  const [busy, setBusy] = useState(false);
  const act = async (action: 'vise' | 'vise_remarque' | 'reoriente') => {
    setBusy(true);
    try {
      const c = await api.post<CircuitView>(`/mails/${mailId}/circuit`, { action, ...(remark.trim() ? { remark: remark.trim() } : {}) });
      message.success(t(`circuit.done.${action}`));
      setMode(null); setRemark('');
      onChanged(c);
    } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); } finally { setBusy(false); }
  };
  const status = { termine: <Tag color="green">{t('circuit.status.termine')}</Tag>, interrompu: <Tag color="orange">{t('circuit.status.interrompu')}</Tag>, en_cours: <Tag color="blue">{t('circuit.status.en_cours')}</Tag> }[circuit.status];
  const actor = (s: CircuitStepView) => (s.actor === 'user' ? `${s.actor_first_name || ''} ${s.actor_last_name || ''}`.trim() : t(`circuit.actor.${s.actor}`));
  return (
    <Card size="small" style={{ marginTop: 16 }} title={<Space wrap>{`${t('circuit.card')} : ${pick({ x_fr: circuit.name_fr, x_nl: circuit.name_nl }, 'x', lang)}`}{status}</Space>}>
      <Steps direction="vertical" size="small" current={circuit.status === 'en_cours' ? circuit.position - 1 : circuit.steps.length}
        items={circuit.steps.map((s) => ({
          title: `${pick({ x_fr: s.label_fr, x_nl: s.label_nl }, 'x', lang)} (${t(`circuit.kind.${s.kind}`)})`,
          status: s.state === 'en_cours' ? 'process' : (s.state === 'a_venir' ? 'wait' : (s.state === 'reoriente' ? 'error' : 'finish')),
          description: <span>{actor(s)}{s.done_by ? ` · ${t(`circuit.state.${s.state}`)} ${s.done_by} ${s.done_at ? dayjs.utc(s.done_at).local().format('L LT') : ''}` : ''}{s.remark ? <><br />{`${t('circuit.remark')} : ${s.remark}`}</> : null}</span>,
        }))} />
      {circuit.can_act && (
        <Space wrap style={{ marginTop: 8 }}>
          <Button type="primary" loading={busy} onClick={() => act('vise')}>{t('circuit.act.vise')}</Button>
          <Button loading={busy} onClick={() => setMode('vise_remarque')}>{t('circuit.act.vise_remarque')}</Button>
          <Button danger loading={busy} onClick={() => setMode('reoriente')}>{t('circuit.act.reoriente')}</Button>
        </Space>
      )}
      {circuit.status === 'interrompu' && <Alert type="warning" showIcon style={{ marginTop: 8 }} message={t('circuit.interrupted.help')} />}
      <Modal open={!!mode} title={mode ? t(`circuit.act.${mode}`) : ''} okText={mode ? t(`circuit.act.${mode}`) : ''} cancelText={t('common.cancel')} okButtonProps={{ disabled: !remark.trim(), danger: mode === 'reoriente' }}
        confirmLoading={busy} onOk={() => mode && act(mode)} onCancel={() => { setMode(null); setRemark(''); }}>
        <Typography.Paragraph>{mode === 'reoriente' ? t('circuit.reoriente.help') : t('circuit.remark.help')}</Typography.Paragraph>
        <Input.TextArea autoComplete="off" name="remark" rows={3} maxLength={1000} aria-label={t('circuit.remark')} placeholder={t('circuit.remark')} value={remark} onChange={(e) => setRemark(e.target.value)} />
      </Modal>
    </Card>
  );
}
