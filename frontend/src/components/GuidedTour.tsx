/**
 * Visite guidée à la première ouverture de chaque écran principal (CE-157, standard 12.9, E95, version 0.6.2).
 * Les étapes viennent de la fiche d'aide de l'écran (but, puis les zones de l'en-tête commun : entité active, recherche, aide,
 * raccourcis). « Déjà vue » est retenu dans le navigateur (commodité : sans stockage, la visite revient). La visite ne s'ouvre pas
 * quand le navigateur est piloté par un outil d'essai (`navigator.webdriver`), pour ne pas masquer l'écran aux scripts de recette ;
 * elle se relance par le menu de la personne : « Visite guidée de cet écran ».
 */
import { useEffect, useMemo, useState } from 'react';
import { Tour, type TourProps } from 'antd';
import { useLocation } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { topicForPath } from '../help';
import RichText from '../help/RichText';

export const TOUR_SCREENS = ['dashboard', 'bannettes', 'register', 'registration', 'inbox', 'outgoing', 'tasks', 'search'];
const key = (id: string) => `courrier.visite.${id}`;
export function tourSeen(id: string): boolean { try { return window.localStorage.getItem(key(id)) === '1'; } catch { return false; } }
function markSeen(id: string) { try { window.localStorage.setItem(key(id), '1'); } catch { /* sans stockage, la visite reviendra */ } }
const automated = () => typeof navigator !== 'undefined' && (navigator as Navigator & { webdriver?: boolean }).webdriver === true;

export default function GuidedTour() {
  const { t, lang } = useI18n();
  const location = useLocation();
  const topic = topicForPath(location.pathname);
  const [open, setOpen] = useState(false);
  const eligible = !!topic && TOUR_SCREENS.includes(topic.id);

  useEffect(() => {
    setOpen(false);
    if (!eligible || automated() || tourSeen(topic!.id)) return undefined;
    const timer = window.setTimeout(() => setOpen(true), 600);
    return () => window.clearTimeout(timer);
  }, [eligible, topic]);
  useEffect(() => {
    const replay = () => { if (eligible) setOpen(true); };
    window.addEventListener('courrier:tour', replay);
    return () => window.removeEventListener('courrier:tour', replay);
  }, [eligible]);

  const steps = useMemo<TourProps['steps']>(() => {
    if (!topic) return [];
    const q = (sel: string) => () => document.querySelector<HTMLElement>(sel) as HTMLElement;
    const all = [
      { title: t(topic.titleKey), description: <RichText text={topic.purpose[lang]} />, target: q('#main-content h1'), sel: '#main-content h1' },
      { title: t('layout.entity'), description: t('tour.entity'), target: q('[data-testid="header-entity"]'), sel: '[data-testid="header-entity"]' },
      { title: t('search.global'), description: t('tour.search'), target: q('input[name="q-global"]'), sel: 'input[name="q-global"]' },
      { title: t('help.button'), description: t('tour.help'), target: q('[data-tour="help"]'), sel: '[data-tour="help"]' },
      { title: t('shortcut.title'), description: t('tour.shortcuts'), target: null, sel: '' },
    ];
    return all.filter((s) => !s.sel || document.querySelector(s.sel)).map(({ sel: _s, ...s }) => ({ ...s, nextButtonProps: { children: t('tour.next') }, prevButtonProps: { children: t('tour.prev') } }));
  }, [topic, lang, open, t]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); if (topic) markSeen(topic.id); setOpen(false); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, topic]);

  if (!eligible || !steps || steps.length === 0) return null;
  const close = () => { markSeen(topic!.id); setOpen(false); };
  return <Tour open={open} steps={steps} onClose={close} onFinish={close} />;
}
