/**
 * Affichage d'une fiche d'aide (0.11.0, au modèle du kit de Renaud) : à quoi sert l'écran, où le trouver, ouverture de l'écran, capture
 * d'ensemble et zones, procédures pas à pas (quand, étapes, résultat, en cas de problème, captures), questions (code et FAQ locale),
 * renvois. En impression, tout est déplié. Les classes help-topic, help-shot et help-mark sont reprises par les scripts de recette.
 * `openProc` déplie une procédure (pas d'un parcours, résultat de recherche) ; `openNonce` la redéplie si on la redemande après l'avoir
 * refermée. Le parent remonte la fiche (`key`) quand il en change, pour qu'aucune procédure d'une autre fiche ne reste dépliée.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Button, Collapse, Image, Space, Tag, Typography } from 'antd';
import { BookOutlined, CheckCircleOutlined, CompassOutlined, RightOutlined, UserOutlined, WarningOutlined } from '@ant-design/icons';
import { procId, roleKey, type HelpTopic, type L, type Procedure } from './types';
import RichText, { plainTitle } from './RichText';
import { topicById } from './index';
import { placeOf } from '../kit/menu';
import { useI18n } from '../contexts/I18nContext';

export interface LocalFaq { id: number; topic_id?: string | null; question_fr: string; question_nl: string; answer_fr: string; answer_nl: string; is_active?: number }

const { Title, Paragraph, Text } = Typography;

/** « Où le trouver » : écrit dans la fiche pour un écran hors du menu, sinon tiré du menu (vue par thèmes et vue par parcours). */
export function whereText(topic: HelpTopic, lang: 'fr' | 'nl', t: (k: string) => string): string {
  if (topic.where) return topic.where[lang] || topic.where.fr;
  const place = placeOf(topic.path);
  if (!place) return '';
  return t('help.where.menu').replace('{group}', t(place.theme.labelKey)).replace('{entry}', t(place.entry.labelKey)).replace('{journey}', t(place.journey.labelKey));
}

function Figure({ id, topic }: { id: string; topic: HelpTopic }) {
  const { t, lang } = useI18n();
  const shot = topic.shots.find((s) => s.id === id);
  const caption = shot ? shot.caption[lang] || shot.caption.fr : t(topic.titleKey);
  return (
    <figure className="help-figure">
      <Image src={`/help/${lang}/${id}.jpg`} alt={caption} className="help-shot" preview={{ mask: t('help.enlarge') }} />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function ProcedureBody({ p, topic }: { p: Procedure; topic: HelpTopic }) {
  const { t, lang } = useI18n();
  const tx = (l: L) => l[lang] || l.fr;
  return (
    <div className="help-procedure" id={`proc-${topic.id}-${procId(p)}`}>
      {p.roles && <Paragraph type="secondary"><UserOutlined aria-hidden /> {t('help.reserved')} : {p.roles.map((r) => t(roleKey(r))).join(', ')}</Paragraph>}
      <Paragraph><Text strong>{t('help.when')} </Text><RichText text={tx(p.when)} /></Paragraph>
      <ol className="help-steps">{p.steps.map((s, j) => <li key={j}><RichText text={tx(s)} /></li>)}</ol>
      <Alert type="success" showIcon icon={<CheckCircleOutlined aria-hidden />} style={{ margin: '8px 0' }}
        message={<span><Text strong>{t('help.result')} </Text><RichText text={tx(p.result)} /></span>} />
      {(p.shots || []).map((s) => <Figure key={s} id={s} topic={topic} />)}
      {p.errors && p.errors.length > 0 && (
        <div className="help-errors">
          <Text strong><WarningOutlined aria-hidden /> {t('help.trouble')}</Text>
          {p.errors.map((e, j) => (
            <div key={j} className="help-error">
              <div><Text strong>{t('help.problem')} <RichText text={tx(e.problem)} /></Text></div>
              <div><RichText text={tx(e.solution)} /></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TopicView({ topic, localFaq = [], expanded = false, anchor = true, faqActions, onOpenTopic, onGoToScreen, allowed, openProc, openNonce }: {
  topic: HelpTopic; localFaq?: LocalFaq[]; expanded?: boolean; anchor?: boolean; faqActions?: (f: LocalFaq) => ReactNode;
  onOpenTopic?: (id: string) => void; onGoToScreen?: (path: string) => void; allowed?: Set<string>; openProc?: string; openNonce?: number;
}) {
  const { t, lang } = useI18n();
  const [openProcs, setOpenProcs] = useState<string[]>(() => (openProc ? [openProc] : []));
  useEffect(() => { if (openProc) setOpenProcs((a) => (a.includes(openProc) ? a : [...a, openProc])); }, [openProc, openNonce]);
  const tx = (l: L) => l[lang] || l.fr;
  const where = whereText(topic, lang, t);
  const procItems = topic.procedures.map((p) => ({ key: procId(p), label: <Text strong>{plainTitle(tx(p.title), t)}</Text>, children: <ProcedureBody p={p} topic={topic} /> }));
  const faq = [
    ...topic.faq.map((f, i) => ({ key: `c${i}`, label: <RichText text={tx(f.q)} />, children: <RichText text={tx(f.a)} /> })),
    ...localFaq.map((f) => ({ key: `l${f.id}`, label: lang === 'nl' ? f.question_nl : f.question_fr, children: <Space direction="vertical"><span style={{ whiteSpace: 'pre-wrap' }}>{lang === 'nl' ? f.answer_nl : f.answer_fr}</span>{faqActions?.(f)}</Space> })),
  ];
  const see = topic.seeAlso.filter((id) => !allowed || allowed.has(id));
  return (
    <div className="help-topic" id={anchor ? `help-${topic.id}` : undefined}>
      <Title level={2} style={{ fontSize: 18, marginTop: 0 }} id={anchor ? `help-title-${topic.id}` : undefined}>{t(topic.titleKey)}</Title>
      <Space wrap style={{ marginBottom: 8 }}>{topic.roles.map((r) => <Tag key={r} icon={<UserOutlined aria-hidden />}>{t(roleKey(r))}</Tag>)}</Space>
      <Paragraph style={{ fontSize: 15 }}><RichText text={tx(topic.purpose)} /></Paragraph>
      {where && <Paragraph className="help-where"><CompassOutlined aria-hidden /> <Text strong>{t('help.where')} </Text><RichText text={where} /></Paragraph>}
      {onGoToScreen && <Button size="small" icon={<RightOutlined aria-hidden />} onClick={() => onGoToScreen(topic.path)} style={{ marginBottom: 12 }}>{t('help.open_screen')}</Button>}
      <Title level={3} style={{ fontSize: 15 }}>{t('help.screen')}</Title>
      {topic.overviewShot && <Figure id={topic.overviewShot} topic={topic} />}
      <ul>{topic.layout.map((l, i) => <li key={i}><RichText text={tx(l)} /></li>)}</ul>
      <Title level={3} style={{ fontSize: 15 }}>{t('help.procedures')}</Title>
      {expanded
        ? topic.procedures.map((p) => <div key={procId(p)}><Title level={4} style={{ fontSize: 14, marginTop: 16 }}>{plainTitle(tx(p.title), t)}</Title><ProcedureBody p={p} topic={topic} /></div>)
        : <Collapse items={procItems} activeKey={openProcs} onChange={(k) => setOpenProcs((Array.isArray(k) ? k : [k]).map(String))} />}
      {faq.length > 0 && (
        <>
          <Title level={3} style={{ fontSize: 15, marginTop: 16 }}>{t('help.faq')}</Title>
          {expanded
            ? faq.map((f) => <div key={f.key} style={{ marginBottom: 10 }}><Text strong>{f.label}</Text><div>{f.children}</div></div>)
            : <Collapse ghost items={faq} />}
        </>
      )}
      {see.length > 0 && onOpenTopic && !expanded && (
        <>
          <Title level={3} style={{ fontSize: 15, marginTop: 16 }}>{t('help.see_also')}</Title>
          <Space wrap>{see.map((id) => { const o = topicById(id); return o ? <Button key={id} size="small" icon={<BookOutlined aria-hidden />} onClick={() => onOpenTopic(id)}>{t(o.titleKey)}</Button> : null; })}</Space>
        </>
      )}
    </div>
  );
}
