/**
 * Fiche d'un courrier entrant : informations, correction des champs permis, annulation avec motif (CDC CE-043, CE-079 partiel),
 * fichiers joints dans un lecteur à côté des informations et ajout d'un fichier (CE-124, décision Q5 du 20/10/2026).
 * La fiche se relit par GET /api/mails/:id à l'ouverture : la consultation s'inscrit au journal (CG-003).
 */
import FavoriteStar from './FavoriteStar';
import CircuitCard, { type CircuitView } from './CircuitCard';
import LinksCard from './LinksCard';
import { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, DatePicker, Descriptions, Drawer, Form, Grid, Input, InputNumber, Popconfirm, Radio, Row, Segmented, Tag, Typography, message } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import api, { ApiError, qs } from '../api';
import { useAuth } from '../contexts/AuthContext';
import GroupItem from './GroupItem';
import { useI18n } from '../contexts/I18nContext';
import { contactLabel, pick, RADIOGROUP } from '../labels';
import { ContactPicker, type Contact } from './ContactForm';
import PieceUpload from './PieceUpload';
import PieceViewer, { type Piece } from './PieceViewer';
import AttributionCard, { type MailAttribution } from './AttributionCard';
import TraitementCard, { type MailTreatment, type TimelineItem } from './TraitementCard';
import ConfidentialityCard, { type MailConfidentiality, type Designee } from './ConfidentialityCard';
import DueTag from './DueTag';
import TasksCard, { type MailTasks } from './TasksCard';
import AckCard, { type MailAck } from './AckCard';
import ReplyCard, { type MailReply } from './ReplyCard';
import ReceivedDateCard, { type MailReceived } from './ReceivedDateCard';
import DueCard, { type MailDue } from './DueCard';
import LevelTag, { displaySubject, type Level } from './LevelTag';
import TransferCard, { type MailTransfer } from './TransferCard';

export interface Mail {
  id: number; number: string; entity_id: number; entity_code: string; year: number; seq: number; received_date: string; registered_at: string;
  channel: 'courrier' | 'recommande' | 'colis' | 'guichet'; tracking_number: string | null; sender_contact_id: number; sender_kind: string;
  sender_name: string; sender_first_name: string | null; sender_organisation: string | null; sender_is_demo: number; addressee_name: string | null;
  subject: string; type_id: number; type_label_fr: string; type_label_nl: string | null; lang: 'fr' | 'nl' | 'autre'; urgency: 'normale' | 'urgente';
  sender_reference: string | null; document_date: string | null; pieces_count: number | null; notes: string | null; status: 'enregistre' | 'en_traitement' | 'clos' | 'annule';
  cancel_reason: string | null; created_by_first_name: string | null; created_by_last_name: string | null; created_at: string; updated_at: string;
  files_count?: number; pieces?: Piece[];
  service_id: number | null; service_name_fr: string | null; service_name_nl: string | null; agent_id: number | null;
  agent_first_name: string | null; agent_last_name: string | null; return_reason: string | null; returned_at: string | null;
  taken_by_first_name?: string | null; taken_by_last_name?: string | null; taken_at?: string | null;
  closed_by_first_name?: string | null; closed_by_last_name?: string | null; closed_at?: string | null;
  favorite?: boolean;
  circuit?: CircuitView | null;
  origin?: 'courriel' | 'copieur' | null;
  close_reason_label_fr?: string | null; close_reason_label_nl?: string | null; close_note?: string | null; timeline?: TimelineItem[];
  copies?: MailAttribution['copies']; attributions?: MailAttribution['attributions']; rights?: MailAttribution['rights'];
  confidentiality?: Level; designees?: Designee[]; designated?: boolean; handed_at?: string | null; handed_by_first_name?: string | null; handed_by_last_name?: string | null;
  handed_to_first_name?: string | null; handed_to_last_name?: string | null;
  due_date?: string | null; due_original?: string | null; late?: boolean; ack_status?: string | null;
  transferred_to?: MailTransfer['transferred_to']; transferred_from?: MailTransfer['transferred_from'];
}
interface MailType { id: number; label_fr: string; label_nl: string | null }
const CHANNELS = ['courrier', 'recommande', 'colis', 'guichet'] as const;
export const STATUS_COLOR: Record<Mail['status'], string> = { enregistre: 'blue', en_traitement: 'gold', clos: 'green', annule: 'default' };

export default function MailDrawer({ mail: row, onClose, onChanged, onReturned }: { mail: Mail | null; onClose: () => void; onChanged: (m: Mail) => void; onReturned?: (id: number) => void }) {
  const { t, lang, hint } = useI18n();
  const { user } = useAuth();
  const screens = Grid.useBreakpoint();
  const [form] = Form.useForm();
  const [types, setTypes] = useState<MailType[]>([]);
  const [reason, setReason] = useState('');
  const [full, setFull] = useState<Mail | null>(null);
  const [shown, setShown] = useState<number | null>(null);
  const channel = Form.useWatch('channel', form);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));
  const mail = full && row && full.id === row.id ? full : row;
  const pieces = full?.pieces || [];
  const wide = screens.lg === true && pieces.length > 0;
  // Les droits viennent de la fiche relue par le serveur : sans eux, rien d'éditable n'est montré.
  const canEdit = !!mail?.rights?.edit;
  const canCancel = !!mail?.rights?.cancel;
  // Un pli confidentiel s'enregistre sans scan (E82) : ni zone de dépôt, ni lecteur.
  const sealed = mail?.confidentiality === 'confidentiel';

  useEffect(() => {
    if (!row) { setFull(null); return; }
    setReason('');
    setShown(null);
    form.setFieldsValue({ ...row, document_date: row.document_date ? dayjs(row.document_date) : null });
    api.page<MailType>(`/mail-types${qs({ entity_id: row.entity_id, is_active: 1, limit: 200 })}`).then((r) => setTypes(r.data)).catch(() => setTypes([]));
    api.get<Mail>(`/mails/${row.id}`).then((m) => {
      setFull(m);
      form.setFieldsValue({ ...m, document_date: m.document_date ? dayjs(m.document_date) : null });
    }).catch(fail);
  }, [row?.id, form]);

  const changed = (m: Mail) => { setFull((f) => ({ ...m, pieces: m.pieces || f?.pieces || [] })); onChanged(m); };
  const returned = (id: number) => { setFull(null); onClose(); onReturned?.(id); };
  const added = (p: Piece) => {
    message.success(`${t('piece.received')} : ${p.original_name}`);
    const next = full ? { ...full, pieces: [...(full.pieces || []), p], files_count: (full.files_count || 0) + 1 } : null;
    setFull(next);
    setShown(p.id);
    // Le registre met à jour sa ligne (trombone et nombre de fichiers) sans rechargement (défaut relevé à la recette de la 0.2.0).
    if (next) onChanged(next);
  };

  const save = async (v: Record<string, unknown> & { document_date?: Dayjs | null }) => {
    if (!mail) return;
    const body: Record<string, unknown> = { ...v, document_date: v.document_date ? v.document_date.format('YYYY-MM-DD') : null };
    for (const k of Object.keys(body)) if (body[k] === '' || body[k] === undefined) body[k] = null;
    for (const k of ['subject', 'type_id', 'sender_contact_id', 'channel', 'lang', 'urgency']) if (body[k] === null) delete body[k];
    if (body.channel !== 'recommande') body.tracking_number = null;
    try { changed(await api.put<Mail>(`/mails/${mail.id}`, body)); message.success(t('common.saved')); } catch (e) { fail(e); }
  };

  const cancel = async () => {
    if (!mail || !reason.trim()) return;
    try { changed(await api.del<Mail>(`/mails/${mail.id}`, { reason: reason.trim() })); } catch (e) { fail(e); }
  };

  const sender: Contact | null = mail ? { id: mail.sender_contact_id, kind: mail.sender_kind as Contact['kind'], name: mail.sender_name, first_name: mail.sender_first_name,
    organisation: mail.sender_organisation, email: null, phone: null, street: null, postal_code: null, city: null, country: null, lang: mail.lang,
    company_number: null, is_demo: mail.sender_is_demo, is_active: 1, cancel_reason: null } : null;

  const current = pieces.find((p) => p.id === shown) || pieces[0] || null;
  const files = mail && (
    <Card size="small" title={`${t('piece.files')} (${pieces.length})`} style={{ marginBottom: 16 }}>
      {pieces.length > 1 && (
        <Segmented aria-label={t('piece.shown')} style={{ marginBottom: 8, maxWidth: '100%', overflowX: 'auto' }} value={current?.id}
          onChange={(v) => setShown(Number(v))} options={pieces.map((p) => ({ value: p.id, label: `${p.position}. ${p.original_name}` }))} />
      )}
      {pieces.length > 0 ? <PieceViewer piece={current} height={wide ? '72vh' : '50vh'} /> : <Typography.Paragraph type="secondary">{sealed ? t('mail.confidential.noscan.short') : t('piece.none.mail')}</Typography.Paragraph>}
      {mail.status !== 'annule' && canEdit && !sealed && <div style={{ marginTop: 12 }}><PieceUpload compact fields={{ mail_id: mail.id }} onDone={added} /></div>}
    </Card>
  );

  return (
    <Drawer open={!!mail} width={Math.min(wide ? 1200 : 560, window.innerWidth)} title={t('mail.detail')} onClose={onClose} destroyOnClose>
      {mail && (
        // 0.11.3 (E128) : « complete » une fois la fiche relue par le serveur (droits, cadres, objet) ; les scripts de recette l'attendent
        // au lieu d'une pause fixe, trop courte quand la base répond lentement.
        <Row gutter={24} data-fiche={full && mail.id === full.id ? 'complete' : 'partielle'}>
        {wide && <Col lg={13}>{files}</Col>}
        <Col xs={24} lg={wide ? 11 : 24}>
          <Typography.Title level={2} style={{ fontSize: 24, marginTop: 0 }}>{mail.number} {mail.status !== 'annule' && <FavoriteStar key={`${mail.id}-${mail.favorite ? 1 : 0}`} id={mail.id} value={!!mail.favorite} size="middle" />}</Typography.Title>
          <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
            <Descriptions.Item label={t('common.status')}><Tag color={STATUS_COLOR[mail.status]}>{t(`mail.status.${mail.status}`)}</Tag><LevelTag level={mail.confidentiality} /></Descriptions.Item>
            <Descriptions.Item label={t('mail.received_date')}>{dayjs(mail.received_date).format('L')}</Descriptions.Item>
            <Descriptions.Item label={t('mail.registered_at')}>{dayjs.utc(mail.registered_at).local().format('L LT')}</Descriptions.Item>
            <Descriptions.Item label={t('mail.registered_by')}>{mail.created_by_first_name} {mail.created_by_last_name}</Descriptions.Item>
            <Descriptions.Item label={t('mail.sender')}>{contactLabel({ kind: mail.sender_kind, name: mail.sender_name, first_name: mail.sender_first_name, organisation: mail.sender_organisation })}</Descriptions.Item>
            <Descriptions.Item label={t('mail.type')}>{pick(mail, 'type_label', lang)}</Descriptions.Item>
            {mail.due_date && <Descriptions.Item label={t('mail.due')}><DueTag m={mail} /></Descriptions.Item>}
            {mail.cancel_reason && <Descriptions.Item label={t('mail.cancel_reason')}>{mail.cancel_reason}</Descriptions.Item>}
          </Descriptions>
          {!wide && files}
          {full && mail.id === full.id && <ConfidentialityCard mail={mail as Mail & MailConfidentiality} onChanged={(m) => changed(m as Mail)} />}
          {full && mail.id === full.id && <ReceivedDateCard mail={mail as Mail & MailReceived} onChanged={(m) => changed(m)} />}
          {full && mail.id === full.id && !!mail.due_date && <DueCard mail={mail as Mail & MailDue} onChanged={(m) => changed(m as Mail)} />}
          {full && mail.id === full.id && <TransferCard mail={mail as Mail & MailTransfer} onChanged={(m) => changed(m)} />}
          {mail.confidentiality !== 'confidentiel' && <AttributionCard mail={mail as Mail & MailAttribution} onChanged={(m) => changed(m as Mail)} onReturned={returned} />}
          {full && mail.id === full.id && full.circuit && <CircuitCard mailId={full.id} circuit={full.circuit} onChanged={(c) => setFull((f) => (f ? { ...f, circuit: c } : f))} />}
          {full && mail.id === full.id && mail.status !== 'annule' && <LinksCard key={`links-${full.id}`} mailId={full.id} />}
          {full && mail.id === full.id && <ReplyCard mail={mail as Mail & MailReply} />}
          {full && mail.id === full.id && <AckCard mail={mail as Mail & MailAck} onChanged={(m) => changed(m)} />}
          {full && mail.id === full.id && mail.confidentiality !== 'confidentiel' && mail.status !== 'annule' && <TasksCard mail={mail as Mail & MailTasks} />}
          {full && mail.id === full.id && <TraitementCard mail={mail as Mail & MailTreatment} onChanged={(m) => changed(m as Mail)} />}
          {mail.status !== 'annule' && full && !canEdit && (
            <>
              <Alert type="info" showIcon style={{ marginBottom: 12 }} message={t(sealed ? 'mail.readonly.sealed' : 'mail.readonly')} />
              <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
                <Descriptions.Item label={t('mail.subject')}>{displaySubject(mail, t)}</Descriptions.Item>
                <Descriptions.Item label={t('mail.channel')}>{t(`mail.channel.${mail.channel}`)}</Descriptions.Item>
                <Descriptions.Item label={t('mail.lang')}>{t(`mail.lang.${mail.lang}`)}</Descriptions.Item>
                <Descriptions.Item label={t('mail.urgency')}>{t(`mail.urgency.${mail.urgency}`)}</Descriptions.Item>
                {mail.addressee_name && <Descriptions.Item label={t('mail.addressee_name')}>{mail.addressee_name}</Descriptions.Item>}
                {mail.sender_reference && <Descriptions.Item label={t('mail.sender_reference')}>{mail.sender_reference}</Descriptions.Item>}
                {mail.document_date && <Descriptions.Item label={t('mail.document_date')}>{dayjs(mail.document_date).format('L')}</Descriptions.Item>}
                {mail.notes && <Descriptions.Item label={t('mail.notes')}>{mail.notes}</Descriptions.Item>}
              </Descriptions>
            </>
          )}
          {mail.status === 'annule' || !canEdit ? null : (
            <>
              <Form form={form} layout="vertical" onFinish={save}>
                <GroupItem name="channel" tooltip={hint('mail.channel')} label={t('mail.channel')}><Radio.Group aria-label={t('mail.channel')} {...RADIOGROUP} optionType="button" options={CHANNELS.map((c) => ({ value: c, label: t(`mail.channel.${c}`) }))} /></GroupItem>
                {channel === 'recommande' && <Form.Item name="tracking_number" tooltip={hint('mail.tracking_number')} label={t('mail.tracking_number')} rules={[{ max: 50 }]}><Input autoComplete="off" /></Form.Item>}
                <Form.Item name="sender_contact_id" tooltip={hint('mail.sender')} label={t('mail.sender')} rules={[{ required: true }]}><ContactPicker initial={sender} /></Form.Item>
                {mail.confidentiality !== 'confidentiel' && <Form.Item name="subject" tooltip={hint('mail.subject')} label={t('mail.subject')} rules={[{ required: true, max: 500 }]}><Input.TextArea autoComplete="off" autoSize={{ minRows: 2, maxRows: 5 }} /></Form.Item>}
                <GroupItem name="type_id" tooltip={hint('mail.type')} label={t('mail.type')} rules={[{ required: true }]}>
                  <Radio.Group aria-label={t('mail.type')} {...RADIOGROUP} optionType="button" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }} options={types.map((ty) => ({ value: ty.id, label: pick(ty, 'label', lang) }))} />
                </GroupItem>
                <GroupItem name="lang" tooltip={hint('mail.lang')} label={t('mail.lang')}><Radio.Group aria-label={t('mail.lang')} optionType="button" options={(['fr', 'nl', 'autre'] as const).map((l) => ({ value: l, label: t(`mail.lang.${l}`) }))} /></GroupItem>
                <GroupItem name="urgency" tooltip={hint('mail.urgency')} label={t('mail.urgency')}><Radio.Group aria-label={t('mail.urgency')} optionType="button" options={(['normale', 'urgente'] as const).map((u) => ({ value: u, label: t(`mail.urgency.${u}`) }))} /></GroupItem>
                <Form.Item name="addressee_name" tooltip={hint('mail.addressee_name')} label={t('mail.addressee_name')} rules={[{ max: 200 }]}><Input autoComplete="off" /></Form.Item>
                <Form.Item name="sender_reference" tooltip={hint('mail.sender_reference')} label={t('mail.sender_reference')} rules={[{ max: 100 }]}><Input autoComplete="off" /></Form.Item>
                <Form.Item name="document_date" tooltip={hint('mail.document_date')} label={t('mail.document_date')}><DatePicker format="L" disabledDate={(d) => d.isAfter(dayjs(), 'day')} /></Form.Item>
                <Form.Item name="pieces_count" tooltip={hint('mail.pieces_count')} label={t('mail.pieces_count')}><InputNumber min={0} max={9999} /></Form.Item>
                <Form.Item name="notes" tooltip={hint('mail.notes')} label={t('mail.notes')} rules={[{ max: 5000 }]}><Input.TextArea autoComplete="off" rows={2} /></Form.Item>
                <Button type="primary" htmlType="submit">{t('common.save')}</Button>
              </Form>
              {user && canCancel && (
                <Card size="small" style={{ marginTop: 24 }} title={t('mail.cancel')}>
                  <Alert type="info" showIcon style={{ marginBottom: 8 }} message={t('mail.cancel.help')} />
                  <Input.TextArea autoComplete="off" name="cancel_reason" rows={2} aria-label={t('mail.cancel_reason')} placeholder={t('mail.cancel_reason')} value={reason} onChange={(e) => setReason(e.target.value)} />
                  <Popconfirm title={t('mail.cancel.confirm')} okText={t('yes')} cancelText={t('no')} onConfirm={cancel} disabled={!reason.trim()}>
                    <Button danger style={{ marginTop: 8 }} disabled={!reason.trim()}>{t('mail.cancel')}</Button>
                  </Popconfirm>
                </Card>
              )}
            </>
          )}
        </Col>
        </Row>
      )}
    </Drawer>
  );
}
