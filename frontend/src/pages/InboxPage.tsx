/**
 * File « À enregistrer » d'une entité (CDC CE-020, CE-025, CE-120 en partie) : le secrétariat y dépose les scans,
 * voit chaque fichier en aperçu à côté du formulaire d'enregistrement et passe au suivant sans revenir à la liste.
 * L'enregistrement joint le fichier au numéro attribué ; un fichier déposé par erreur se rejette avec un motif.
 * Version 0.2.0 : la file ne se remplit que par dépôt à l'écran (boîtes partagées et copieurs à l'étape 12).
 * Version 0.2.1 : l'annonce « Courrier enregistré avec son fichier » s'efface au dépôt suivant et au rejet d'un fichier.
 * Version 0.7.0 (étape 12) : les pièces d'un même courriel relevé forment un seul élément de la file (texte du courriel puis pièces jointes),
 * avec l'expéditeur, l'agent qui a transféré, les pièces jointes refusées et le doublon probable ; le formulaire reprend l'objet et propose
 * l'expéditeur. Les scans des copieurs portent leur origine.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Col, Collapse, Grid, Input, Modal, Row, Segmented, Space, Table, Tag, Typography, message } from 'antd';
import { LeftOutlined, RightOutlined, StopOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { ApiError, qs } from '../api';
import { registerRoles, useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useEntities } from '../hooks';
import EntityChoice, { useEntityParam } from '../components/EntityChoice';
import PieceUpload from '../components/PieceUpload';
import PieceViewer, { sizeLabel, type Piece } from '../components/PieceViewer';
import RegistrationForm from '../components/RegistrationForm';

/** Regroupe la file : les pièces d'un même courriel relevé forment un élément, dans l'ordre de leur arrivée. */
export function groupQueue(list: Piece[]): Piece[][] {
  const out: Piece[][] = [];
  const byEmail = new Map<number, Piece[]>();
  for (const p of list) {
    if (p.inbound_email_id) {
      const g = byEmail.get(p.inbound_email_id);
      if (g) { g.push(p); continue; }
      const ng = [p];
      byEmail.set(p.inbound_email_id, ng);
      out.push(ng);
    } else out.push([p]);
  }
  return out;
}

export default function InboxPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const entities = useEntities();
  const allowed = useMemo(() => entities.filter((e) => e.is_active && registerRoles(user).some((r) => r.entity_id === e.id)), [entities, user]);
  const entity = useEntityParam(allowed);
  // Sous 768 px, les flèches restent sur une ligne et « Rejeter » ne garde que son icône (libellé accessible conservé).
  const narrow = Grid.useBreakpoint().md === false;
  const [queue, setQueue] = useState<Piece[]>([]);
  const [view, setView] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const [last, setLast] = useState<string | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');

  const load = useCallback(async (keepId?: number) => {
    if (!entity) return;
    try {
      const r = await api.page<Piece>(`/pieces${qs({ entity_id: entity.id, limit: 200 })}`);
      setQueue(r.data);
      const groups = groupQueue(r.data);
      setIndex((i) => {
        const at = keepId ? groups.findIndex((g) => g.some((p) => p.id === keepId)) : -1;
        return at >= 0 ? at : Math.min(i, Math.max(0, groups.length - 1));
      });
    } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); }
  }, [entity, t]);
  useEffect(() => { setIndex(0); load(); }, [load]);

  // Un élément de la file : une pièce déposée, ou toutes les pièces d'un même courriel relevé (texte du courriel d'abord).
  const items = useMemo(() => groupQueue(queue), [queue]);
  const item = items[index] || null;
  const current = item ? (item.find((p) => p.id === view) || item[0]) : null;
  const head = item ? item[0] : null;
  const refused: { name: string; reason: string }[] = useMemo(() => { try { return head?.email_refused ? JSON.parse(head.email_refused) : []; } catch { return []; } }, [head]);
  const duplicate = head ? (head.email_duplicate || head.duplicate_hint) : null;

  const reject = async () => {
    if (!current || !reason.trim()) return;
    try {
      await api.del(`/pieces/${current.id}`, { reason: reason.trim() });
      message.success(t('piece.rejected'));
      setLast(null);
      setRejectOpen(false);
      setReason('');
      load();
    } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); }
  };

  if (allowed.length === 0) {
    return (<div><Typography.Title level={1} style={{ fontSize: 22 }}>{t('inbox.title')}</Typography.Title><Alert type="info" showIcon message={t('mail.norole')} /></div>);
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <Typography.Title level={1} style={{ fontSize: 22, margin: 0, minWidth: 0 }}>{t('inbox.title')}{entity ? ` · ${entity.code}` : ''} ({items.length})</Typography.Title>
        <EntityChoice allowed={allowed} value={entity} />
      </div>
      {entity && <div style={{ marginBottom: 16 }}><PieceUpload fields={{ entity_id: entity.id }} onSend={() => setLast(null)} onDone={(p) => { message.success(`${t('piece.received')} : ${p.original_name}`); load(current?.id); }} /></div>}
      {last && <Alert type="success" showIcon closable onClose={() => setLast(null)} style={{ marginBottom: 16 }} message={<span aria-live="polite" style={{ fontWeight: 600 }}>{t('inbox.registered')} {last}</span>} />}
      {items.length === 0 ? (
        <Alert type="info" showIcon message={t('inbox.empty')} />
      ) : (
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={14}>
            <Card size="small" title={<Space wrap={false} size={8}>
              <Button data-shortcut="prev" aria-label={t('inbox.previous')} icon={<LeftOutlined />} disabled={index === 0} onClick={() => { setView(null); setIndex(index - 1); }} />
              <span>{t('inbox.position')} {index + 1} / {items.length}</span>
              <Button data-shortcut="next" aria-label={t('inbox.next')} icon={<RightOutlined />} disabled={index >= items.length - 1} onClick={() => { setView(null); setIndex(index + 1); }} />
            </Space>} extra={<Button danger icon={<StopOutlined />} aria-label={t('piece.reject')} title={t('piece.reject')} onClick={() => setRejectOpen(true)}>{narrow ? null : t('piece.reject')}</Button>}>
              {head && (head.source || duplicate) && (
                <div style={{ marginBottom: 12 }}>
                  <Space wrap size={[8, 4]}>
                    {head.source && <Tag color={head.source === 'courriel' ? 'blue' : 'purple'}>{t(`inbox.source.${head.source}`)}</Tag>}
                    {duplicate && <Tag color="orange">{`${t('inbox.duplicate')} ${duplicate.startsWith('piece:') || duplicate.startsWith('courriel:') ? t('inbox.duplicate.queue') : duplicate}`}</Tag>}
                  </Space>
                  {head.source === 'courriel' && (
                    <Typography.Paragraph style={{ margin: '8px 0 0' }}>
                      <strong>{t('inbox.email.from')}</strong> {head.email_from_name ? `${head.email_from_name} <${head.email_from || ''}>` : (head.email_from || '-')}
                      {' · '}<strong>{t('inbox.email.mailbox')}</strong> {head.email_mailbox}
                      {head.forwarded_by_first_name && <>{' · '}<strong>{t('inbox.email.forwarded')}</strong> {`${head.forwarded_by_first_name} ${head.forwarded_by_last_name || ''}`}</>}
                    </Typography.Paragraph>
                  )}
                  {refused.length > 0 && <Alert type="warning" showIcon style={{ marginTop: 8 }} message={`${t('inbox.email.refused')} ${refused.map((r) => `${r.name} (${t(`inbox.refused.${r.reason}`)})`).join(', ')}`} />}
                </div>
              )}
              {item && item.length > 1 && (
                <Segmented aria-label={t('piece.shown')} style={{ marginBottom: 12, maxWidth: '100%', overflowX: 'auto' }} value={current?.id} onChange={(v) => setView(Number(v))}
                  options={item.map((p, i) => ({ value: p.id, label: i === 0 && p.source === 'courriel' ? t('inbox.email.text') : p.original_name }))} />
              )}
              <PieceViewer piece={current} />
            </Card>
            <Collapse style={{ marginTop: 16 }} items={[{ key: 'list', label: `${t('inbox.list')} (${items.length})`, children: (
              <Table size="small" rowKey="id" pagination={false} dataSource={items.map((g) => g[0])}
                onRow={(p) => ({ onClick: () => { setView(null); setIndex(items.findIndex((g) => g[0].id === p.id)); }, style: { cursor: 'pointer', fontWeight: p.id === head?.id ? 600 : undefined } })}
                columns={[
                  { title: t('piece.name'), key: 'name', ellipsis: true, render: (_: unknown, p: Piece) => (p.source === 'courriel' ? `${p.email_subject || t('inbox.email.text')} (${items.find((g) => g[0].id === p.id)?.length || 1})` : p.original_name) },
                  { title: t('inbox.origin'), key: 'origin', render: (_: unknown, p: Piece) => (p.source ? t(`inbox.source.${p.source}`) : t('inbox.source.depot')) },
                  { title: t('piece.size'), dataIndex: 'size_bytes', key: 'size', render: (b: number) => sizeLabel(b, t) },
                  { title: t('piece.deposited'), dataIndex: 'created_at', key: 'at', render: (d: string) => dayjs.utc(d).local().format('L LT') },
                  { title: t('piece.by'), key: 'by', render: (_: unknown, p: Piece) => `${p.created_by_first_name || ''} ${p.created_by_last_name || ''}` },
                ]} />
            ) }]} />
          </Col>
          <Col xs={24} lg={10}>
            <Card title={t('inbox.form')}>
              {entity && current && (
                <RegistrationForm entity={entity} pieceIds={(item || []).map((p) => p.id)} saveLabel={t('inbox.save')}
                  prefill={head?.source === 'courriel' ? { subject: head.email_subject, senderEmail: head.email_from, mailbox: head.email_mailbox } : undefined}
                  onSaved={(m) => { setLast(m.number); setView(null); load(); }} />
              )}
            </Card>
          </Col>
        </Row>
      )}
      <Modal open={rejectOpen} title={t('piece.reject')} okText={t('piece.reject')} cancelText={t('common.cancel')} okButtonProps={{ danger: true, disabled: !reason.trim() }}
        onOk={reject} onCancel={() => { setRejectOpen(false); setReason(''); }}>
        <Typography.Paragraph>{t('piece.reject.help')}</Typography.Paragraph>
        {item && item.length > 1 && <Alert type="info" showIcon style={{ marginBottom: 8 }} message={t('inbox.reject.email')} />}
        <Input.TextArea autoComplete="off" name="reason" rows={2} aria-label={t('common.reason')} placeholder={t('common.reason')} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </div>
  );
}
