/**
 * Tableau de bord par rôle (CDC CE-125) : ce qu'il faut traiter, ce qui est en retard, les échéances de la semaine, les derniers courriers
 * et mes tâches ; le secrétariat voit en plus la file « À enregistrer » et les courriers sans service. Une entité à la fois, gardée dans
 * l'adresse. Chaque chiffre mène à la liste qui le détaille ; chaque ligne ouvre la fiche. Le serveur ne compte et ne liste que ce que la
 * personne lit (CR-008) : un pli confidentiel garde son objet fixe.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, Col, Row, Space, Statistic, Table, Tag, Typography, message } from 'antd';
import { Link } from 'react-router-dom';
import api, { ApiError, qs } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useEntities } from '../hooks';
import { contactLabel, pick } from '../labels';
import EntityChoice, { useEntityParam } from '../components/EntityChoice';
import LevelTag, { displaySubject } from '../components/LevelTag';
import MailDrawer, { STATUS_COLOR, type Mail } from '../components/MailDrawer';
import DueTag from '../components/DueTag';

interface Row {
  id: number; number: string; entity_code: string; received_date: string; subject: string; status: Mail['status']; confidentiality: Mail['confidentiality'];
  due_date: string | null; late: boolean; sender_kind: string; sender_name: string; sender_first_name: string | null; sender_organisation: string | null;
  type_label_fr: string; type_label_nl: string | null;
}
interface Dash {
  entity: { id: number; code: string }; entities: { id: number; code: string }[]; view: 'registre' | 'service'; today: string;
  counts: { a_traiter: number; en_retard: number; echeances_semaine: number; taches_ouvertes: number; taches_en_retard: number; a_enregistrer?: number; sans_service?: number };
  late: Row[]; due_week: Row[]; recent: Row[];
}

export default function DashboardPage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const entities = useEntities();
  const roles = user?.entity_roles || [];
  const allowed = useMemo(() => entities.filter((e) => roles.some((r) => r.entity_id === e.id && ['secretariat', 'gestionnaire', 'agent', 'chef_service'].includes(r.role))), [entities, roles]);
  const entity = useEntityParam(allowed);
  const [data, setData] = useState<Dash | null>(null);
  const [loading, setLoading] = useState(false);
  const [current, setCurrent] = useState<Mail | null>(null);
  const fail = (e: unknown) => message.error(e instanceof ApiError ? e.message : t('common.error'));

  const load = useCallback(async () => {
    if (!entity) return;
    setLoading(true);
    try { setData(await api.get<Dash>(`/dashboard${qs({ entity_id: entity.id })}`)); } catch (e) { fail(e); } finally { setLoading(false); }
  }, [entity, t]);
  useEffect(() => { load(); }, [load]);

  const open = (r: Row) => api.get<Mail>(`/mails/${r.id}`).then(setCurrent).catch(fail);
  const code = entity ? `entite=${entity.code}` : '';
  const register = data?.view === 'registre';
  const listPath = register ? '/registre' : '/bannettes';
  const columns = (withDue: boolean) => [
    { title: t('mail.number'), key: 'number', render: (_: unknown, r: Row) => <span style={{ whiteSpace: 'nowrap' }}><span style={{ fontWeight: 600 }}>{r.number}</span><LevelTag level={r.confidentiality} /></span> },
    ...(withDue ? [{ title: t('mail.due'), key: 'due', render: (_: unknown, r: Row) => <DueTag m={r} /> }] : [{ title: t('mail.received_date'), dataIndex: 'received_date', key: 'rd', render: (d: string) => new Date(d).toLocaleDateString(lang === 'nl' ? 'nl-BE' : 'fr-BE') }]),
    { title: t('mail.sender'), key: 'sender', ellipsis: true, render: (_: unknown, r: Row) => contactLabel({ kind: r.sender_kind, name: r.sender_name, first_name: r.sender_first_name, organisation: r.sender_organisation }) },
    { title: t('mail.subject'), key: 'subject', ellipsis: true, render: (_: unknown, r: Row) => displaySubject(r, t) },
    { title: t('mail.type'), key: 'type', ellipsis: true, render: (_: unknown, r: Row) => pick(r, 'type_label', lang) },
    ...(withDue ? [] : [{ title: t('common.status'), dataIndex: 'status', key: 'status', render: (s: Row['status']) => <Tag color={STATUS_COLOR[s]}>{t(`mail.status.${s}`)}</Tag> }]),
  ];
  const tile = (key: string, value: number | undefined, to: string, danger = false) => value === undefined ? null : (
    <Col xs={12} md={8} xl={6} key={key}>
      <Card size="small"><Statistic title={t(`dash.${key}`)} value={value} valueStyle={danger && value > 0 ? { color: '#cf1322' } : undefined} /><Link to={to}>{t('dash.see')}</Link></Card>
    </Col>
  );
  const list = (key: string, rows: Row[], withDue: boolean) => (
    <Card size="small" title={t(`dash.list.${key}`)} style={{ marginTop: 16 }} className={`dash-list-${key}`}>
      <Table<Row> rowKey="id" size="small" loading={loading} dataSource={rows} columns={columns(withDue)} pagination={false} scroll={{ x: 'max-content' }} locale={{ emptyText: t('dash.none') }}
        onRow={(r) => ({ onClick: () => open(r), style: { cursor: 'pointer' } })} />
    </Card>
  );

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <Typography.Title level={1} style={{ fontSize: 22, margin: 0 }}>{t('dash.title')}{entity ? ` · ${entity.code}` : ''}</Typography.Title>
        <Space wrap><EntityChoice allowed={allowed} value={entity} /></Space>
      </div>
      {data && (
        <>
          <Typography.Paragraph type="secondary">{t(`dash.view.${data.view}`)}</Typography.Paragraph>
          <Row gutter={[12, 12]} className="dashboard-tiles">
            {tile('a_traiter', data.counts.a_traiter, `${listPath}?${code}`)}
            {tile('en_retard', data.counts.en_retard, `${listPath}?${code}&retard=1`, true)}
            {tile('echeances_semaine', data.counts.echeances_semaine, `${listPath}?${code}&tri=due&ordre=asc`)}
            {register && tile('a_enregistrer', data.counts.a_enregistrer, `/a-enregistrer?${code}`)}
            {register && tile('sans_service', data.counts.sans_service, `/bannettes?${code}&onglet=a_attribuer`)}
            {tile('taches_ouvertes', data.counts.taches_ouvertes, '/taches')}
            {tile('taches_en_retard', data.counts.taches_en_retard, '/taches', true)}
          </Row>
          {list('late', data.late, true)}
          {list('week', data.due_week, true)}
          {list('recent', data.recent, false)}
        </>
      )}
      <MailDrawer mail={current} onClose={() => setCurrent(null)} onChanged={(m) => { setCurrent(m); load(); }} />
    </div>
  );
}
