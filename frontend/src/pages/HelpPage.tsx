/**
 * Écran « Mode d'emploi et FAQ » (0.11.0, au modèle du kit de Renaud, repris de SAGA 0.173.0 et de Stega 7.2.57).
 * Colonne de gauche : recherche, impression, ajout d'une question (registre), puis les parcours pas à pas, les fiches rangées comme le
 * menu, les questions générales et le groupe « Informations » (nouveautés, contact). Colonne de droite : le contenu choisi.
 * Chacun ne voit que les fiches et les parcours de ses rôles ; l'administrateur les voit tous. `?topic=id` ou `#help-id` ouvre une fiche ;
 * `?print=1` imprime tout le mode d'emploi de la personne, une fiche par page, procédures dépliées. La FAQ locale (questions ajoutées
 * sans livraison) se gère ici par l'administrateur et les gestionnaires du registre.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Card, Collapse, Empty, Input, Menu, Popconfirm, Space, Typography, message } from 'antd';
import { BookOutlined, PlusOutlined, PrinterOutlined } from '@ant-design/icons';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import api, { ApiError } from '../api';
import FaqModal, { type FaqValues } from '../components/FaqModal';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useSettings } from '../contexts/SettingsContext';
import { GENERAL_FAQ, topicById, visibleJourneys, visibleTopics } from '../help';
import RichText, { plainTitle } from '../help/RichText';
import TopicView, { type LocalFaq } from '../help/TopicView';
import { procId, type HelpTopic, type Journey, type L } from '../help/types';
import { THEMES, placeOf } from '../kit/menu';

const { Title, Text, Paragraph } = Typography;
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

interface Note { version: string; date: string; fr: { title: string; items: string[] }; nl: { title: string; items: string[] } }

/** Nouveautés des dernières versions, en lecture (la fenêtre de la première connexion reste dans le menu du compte). */
function ReleaseList() {
  const { t, lang } = useI18n();
  const [notes, setNotes] = useState<Note[]>([]);
  useEffect(() => { api.get<{ notes: Note[] }>('/auth/release-notes').then((d) => setNotes(d.notes || [])).catch(() => setNotes([])); }, []);
  if (!notes.length) return <Paragraph>{t('release.none')}</Paragraph>;
  return (
    <div>
      {notes.map((n) => (
        <div key={n.version} style={{ marginBottom: 16 }}>
          <Text strong>{n[lang].title}</Text>
          <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 4 }}>{t('release.version')} {n.version} · {n.date.split('-').reverse().join('/')}</Paragraph>
          <ul style={{ paddingLeft: 22 }}>{n[lang].items.map((i) => <li key={i}>{i}</li>)}</ul>
        </div>
      ))}
    </div>
  );
}

function JourneyView({ j, allowed, onOpen }: { j: Journey; allowed: Set<string>; onOpen: (topic: string, proc?: string) => void }) {
  const { t, lang } = useI18n();
  const tx = (l: L) => l[lang] || l.fr;
  return (
    <div className="help-journey" id={`journey-${j.id}`}>
      <Title level={2} style={{ fontSize: 18, marginTop: 0 }}>{tx(j.title)}</Title>
      <Paragraph style={{ fontSize: 15 }}><RichText text={tx(j.intro)} /></Paragraph>
      <ol className="app-help-journey">
        {j.steps.map((s, i) => {
          const topic = allowed.has(s.topic) ? topicById(s.topic) : undefined;
          const proc = topic?.procedures.find((p) => procId(p) === s.procedure);
          return (
            <li key={i}>
              <div><RichText text={tx(s.text)} /></div>
              {topic && (
                <Button size="small" type="link" icon={<BookOutlined aria-hidden />} style={{ paddingLeft: 0 }} onClick={() => onOpen(topic.id, proc ? procId(proc) : undefined)}>
                  {t(topic.titleKey)}{proc ? ` : ${plainTitle(tx(proc.title), t)}` : ''}
                </Button>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Groupe du menu d'une fiche : celui de son écran ; un écran hors du menu (recherche globale) va avec « Mon travail ». */
const themeOf = (topic: HelpTopic) => placeOf(topic.path)?.theme.key || 'g-mon-travail';

export default function HelpPage() {
  const { t, lang } = useI18n();
  const { settings } = useSettings();
  const { user, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const printMode = params.get('print') === '1';
  const roles = useMemo(() => (user?.entity_roles || []).map((r) => r.role), [user]);
  const topics = useMemo(() => visibleTopics(isAdmin, roles), [isAdmin, roles]);
  const journeys = useMemo(() => visibleJourneys(isAdmin, roles), [isAdmin, roles]);
  const allowed = useMemo(() => new Set(topics.map((tp) => tp.id)), [topics]);
  const tx = (l: L) => l[lang] || l.fr;

  const [faq, setFaq] = useState<LocalFaq[]>([]);
  const [editing, setEditing] = useState<FaqValues | null>(null);
  const [q, setQ] = useState('');
  const canManage = isAdmin || (user?.entity_roles || []).some((r) => r.role === 'gestionnaire');
  const loadFaq = useCallback(() => api.page<LocalFaq>('/faq?limit=200').then((r) => setFaq(Array.isArray(r.data) ? r.data : [])).catch(() => setFaq([])), []);
  useEffect(() => { loadFaq(); }, [loadFaq]);
  useEffect(() => { if (printMode) { const id = window.setTimeout(() => window.print(), 1200); return () => window.clearTimeout(id); } return undefined; }, [printMode]);

  // Fiche demandée par l'adresse : ?topic=id (kit) ou #help-id (liens des versions précédentes).
  const wanted = params.get('topic') || location.hash.replace(/^#help-/, '');
  const first = journeys[0] ? `j:${journeys[0].id}` : topics[0] ? `t:${topics[0].id}` : 'faq:all';
  const [sel, setSel] = useState<string>(() => (wanted && allowed.has(wanted) ? `t:${wanted}` : first));
  // Procédure à déplier dans la fiche ouverte ; n change à chaque demande, pour la redéplier si la personne l'a refermée entre-temps.
  const [focus, setFocus] = useState<{ proc?: string; n: number }>({ n: 0 });
  const pick = (key: string) => { setSel(key); setQ(''); setFocus((f) => ({ n: f.n + 1 })); };
  // Dépend d'une chaîne et d'un booléen, jamais d'un objet recréé à chaque rendu : la fiche n'est choisie qu'une fois par adresse.
  const wantedOk = !!wanted && allowed.has(wanted);
  useEffect(() => { if (wantedOk) pick(`t:${wanted}`); }, [wanted, wantedOk]);

  const open = (id: string, proc?: string) => {
    setSel(`t:${id}`); setQ(''); setFocus((f) => ({ proc, n: f.n + 1 }));
    window.setTimeout(() => document.getElementById(proc ? `proc-${id}-${proc}` : 'help-content')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 200);
  };

  const active = faq.filter((f) => f.is_active !== 0);
  const shown = canManage && !printMode ? faq : active;
  const forTopic = (id: string) => shown.filter((f) => f.topic_id === id);
  const general = shown.filter((f) => !f.topic_id);
  const plain = (s: string) => plainTitle(s, t);

  const results = useMemo(() => {
    const w = norm(q.trim());
    if (w.length < 2) return [];
    const out: { label: string; sub: string; go: () => void }[] = [];
    for (const tp of topics) {
      const title = t(tp.titleKey);
      if (norm(title).includes(w) || norm(plain(tx(tp.purpose))).includes(w)) out.push({ label: title, sub: plain(tx(tp.purpose)).slice(0, 140), go: () => open(tp.id) });
      for (const p of tp.procedures) {
        const body = norm([p.title, p.when, ...p.steps, p.result].map((x) => plain(tx(x))).join(' '));
        if (body.includes(w)) out.push({ label: `${title} : ${plain(tx(p.title))}`, sub: plain(tx(p.steps[0] || p.when)).slice(0, 140), go: () => open(tp.id, procId(p)) });
      }
      for (const f of tp.faq) if (norm(`${plain(tx(f.q))} ${plain(tx(f.a))}`).includes(w)) out.push({ label: plain(tx(f.q)), sub: title, go: () => open(tp.id) });
      for (const f of active.filter((x) => x.topic_id === tp.id)) if (norm(`${f[`question_${lang}`]} ${f[`answer_${lang}`]}`).includes(w)) out.push({ label: f[`question_${lang}`], sub: title, go: () => open(tp.id) });
    }
    GENERAL_FAQ.forEach((f, i) => { if (norm(`${plain(tx(f.q))} ${plain(tx(f.a))}`).includes(w)) out.push({ label: plain(tx(f.q)), sub: t('help.general'), go: () => pick(`faq:${i}`) }); });
    for (const f of active.filter((x) => !x.topic_id)) if (norm(`${f[`question_${lang}`]} ${f[`answer_${lang}`]}`).includes(w)) out.push({ label: f[`question_${lang}`], sub: t('help.general'), go: () => pick('faq:all') });
    return out.slice(0, 40);
  }, [q, lang, topics, active]);

  const remove = async (id: number) => {
    try { await api.del(`/faq/${id}`); message.success(t('faq.removed')); loadFaq(); } catch (e) { message.error(e instanceof ApiError ? e.message : t('common.error')); }
  };
  const actions = (f: LocalFaq) => (canManage && !printMode ? (
    <Space>
      <Button size="small" onClick={() => setEditing(f)}>{t('faq.edit')}</Button>
      {f.is_active !== 0 && <Popconfirm title={t('faq.remove')} okText={t('yes')} cancelText={t('no')} onConfirm={() => remove(f.id)}><Button size="small" danger>{t('faq.remove')}</Button></Popconfirm>}
      {f.is_active === 0 && <em>{t('faq.inactive')}</em>}
    </Space>
  ) : null);

  // La clé remonte la liste quand la question demandée change : defaultActiveKey ne vaut qu'au premier affichage.
  const generalFaq = (openKey?: string) => (
    <Collapse key={openKey || 'all'} defaultActiveKey={openKey ? [openKey] : printMode ? [...GENERAL_FAQ.map((_, i) => `c${i}`), ...general.map((f) => `l${f.id}`)] : []} items={[
      ...GENERAL_FAQ.map((f, i) => ({ key: `c${i}`, label: <RichText text={tx(f.q)} />, children: <RichText text={tx(f.a)} /> })),
      ...general.map((f) => ({ key: `l${f.id}`, label: lang === 'nl' ? f.question_nl : f.question_fr, children: <Space direction="vertical"><span style={{ whiteSpace: 'pre-wrap' }}>{lang === 'nl' ? f.answer_nl : f.answer_fr}</span>{actions(f)}</Space> })),
    ]} />
  );
  const contact = <Paragraph>{settings.app.support_contact}</Paragraph>;

  if (printMode) {
    return (
      <div className="app-help-print">
        <Title level={1} style={{ fontSize: 22 }}>{t('help.print_title')}</Title>
        {journeys.map((j) => <div key={j.id} className="app-help-print-page"><JourneyView j={j} allowed={allowed} onOpen={() => {}} /></div>)}
        <div className="help-topics">
          {topics.map((tp) => <div key={tp.id} className="app-help-print-page"><TopicView topic={tp} expanded localFaq={forTopic(tp.id)} /></div>)}
        </div>
        <div className="app-help-print-page"><Title level={2} style={{ fontSize: 18 }}>{t('help.general')}</Title>{generalFaq()}</div>
        <div><Title level={2} style={{ fontSize: 18 }}>{t('help.contact')}</Title>{contact}</div>
      </div>
    );
  }

  const menuItems = [
    ...(journeys.length ? [{ key: 'g-journeys', type: 'group' as const, label: t('help.journeys'), children: journeys.map((j) => ({ key: `j:${j.id}`, label: tx(j.title) })) }] : []),
    ...THEMES.map((g) => ({ key: `h-${g.key}`, type: 'group' as const, label: t(g.labelKey), children: topics.filter((tp) => themeOf(tp) === g.key).map((tp) => ({ key: `t:${tp.id}`, label: t(tp.titleKey) })) })).filter((g) => g.children.length),
    { key: 'g-faq', type: 'group' as const, label: t('help.general'), children: [{ key: 'faq:all', label: t('help.all_questions') }] },
    { key: 'g-info', type: 'group' as const, label: t('help.info'), children: [{ key: 'info:release', label: t('release.menu') }, { key: 'info:contact', label: t('help.contact') }] },
  ];
  const [kind, id] = sel.split(':');
  const topic = kind === 't' && allowed.has(id) ? topicById(id) : undefined;
  const journey = kind === 'j' ? journeys.find((j) => j.id === id) : undefined;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <Title level={1} style={{ fontSize: 22, margin: 0 }}>{t('help.title')}</Title>
      </div>
      <div className="app-help-center">
        <div className="app-help-side">
          <Input.Search allowClear name="help-q" autoComplete="off" placeholder={t('help.search')} aria-label={t('help.search')} value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 8 }} />
          <Button block icon={<PrinterOutlined aria-hidden />} style={{ marginBottom: 8 }} onClick={() => window.open(`/help?print=1&t=${Date.now()}`, '_blank')}>{t('help.print')}</Button>
          {canManage && <Button block icon={<PlusOutlined aria-hidden />} style={{ marginBottom: 8 }} onClick={() => setEditing({})}>{t('help.faq.add')}</Button>}
          <nav aria-label={t('help.title')}>
            <Menu className="app-help-menu" mode="inline" selectedKeys={[sel]} items={menuItems} onClick={(e) => pick(String(e.key))} />
          </nav>
        </div>
        <Card className="app-help-main" id="help-content">
          {q.trim().length >= 2 ? (
            results.length ? (
              <div>
                <Title level={2} style={{ fontSize: 18, marginTop: 0 }}>{results.length} {t('help.results')}</Title>
                {results.map((r, i) => (
                  <div key={i} className="app-help-result" role="button" tabIndex={0} onClick={r.go} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); r.go(); } }}>
                    <Text strong>{r.label}</Text><br /><Text type="secondary">{r.sub}</Text>
                  </div>
                ))}
              </div>
            ) : <Empty description={t('help.none')} />
          ) : kind === 'info' ? (
            <div>
              <Title level={2} style={{ fontSize: 18, marginTop: 0 }}>{id === 'release' ? t('release.title') : t('help.contact')}</Title>
              {id === 'release' ? <ReleaseList /> : contact}
            </div>
          ) : journey ? <JourneyView j={journey} allowed={allowed} onOpen={open} />
            : topic ? <TopicView key={topic.id} openProc={focus.proc} openNonce={focus.n} topic={topic} localFaq={forTopic(topic.id)} faqActions={actions} onOpenTopic={(x) => open(x)} onGoToScreen={(p) => navigate(p)} allowed={allowed} />
              : (
                <div>
                  <Title level={2} style={{ fontSize: 18, marginTop: 0 }}>{t('help.general')}</Title>
                  {generalFaq(kind === 'faq' && id !== 'all' ? `c${id}` : undefined)}
                </div>
              )}
        </Card>
      </div>
      <FaqModal open={editing !== null} initial={editing || undefined} onClose={() => setEditing(null)} onSaved={loadFaq} />
    </div>
  );
}
