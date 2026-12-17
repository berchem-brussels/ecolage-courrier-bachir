/**
 * Bouton « Aide » de l'en-tête commun : la fiche de l'écran en cours s'ouvre dans un panneau latéral, sans quitter l'écran.
 * 0.11.0 (kit de Renaud) : titre « Aide : écran », « Où le trouver », renvois ouverts dans le même panneau, lien « Mode d'emploi complet »
 * vers l'écran Aide sur la fiche ; le bouton n'est pas proposé sur l'écran Aide lui-même. Comme dans le centre d'aide, les renvois ne
 * proposent que les fiches des rôles de la personne (et celle de l'écran où elle se trouve).
 */
import { useEffect, useMemo, useState } from 'react';
import { Button, Drawer, Grid, Space } from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';
import { Link, useLocation } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { topicById, topicForPath, visibleTopics } from './index';
import TopicView, { type LocalFaq } from './TopicView';

export default function HelpButton({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const location = useLocation();
  const screens = Grid.useBreakpoint();
  const [open, setOpen] = useState(false);
  const [faq, setFaq] = useState<LocalFaq[]>([]);
  const { user, isAdmin } = useAuth();
  const current = topicForPath(location.pathname);
  const allowed = useMemo(() => new Set([...visibleTopics(isAdmin, (user?.entity_roles || []).map((r) => r.role)).map((x) => x.id), ...(current ? [current.id] : [])]), [user, isAdmin, current]);
  const [topicId, setTopicId] = useState<string | undefined>(current?.id);
  useEffect(() => { setTopicId(current?.id); }, [current?.id]);
  const topic = (topicId && topicById(topicId)) || current;
  useEffect(() => {
    if (open && topic) api.page<LocalFaq>(`/faq?topic_id=${topic.id}`).then((r) => setFaq((Array.isArray(r.data) ? r.data : []).filter((f) => f.is_active !== 0))).catch(() => setFaq([]));
  }, [open, topic]);
  if (!current || location.pathname === '/help') return null;
  return (
    <>
      <Button size="small" data-tour="help" aria-label={t('help.button')} icon={<QuestionCircleOutlined aria-hidden />} onClick={() => { setTopicId(current.id); setOpen(true); }}>{compact ? null : t('help.button')}</Button>
      <Drawer destroyOnHidden open={open} onClose={() => setOpen(false)} width={screens.md === false ? '100%' : 760}
        title={<Space><QuestionCircleOutlined aria-hidden /><span>{`${t('help.button')} : ${t((topic || current).titleKey)}`}</span></Space>}
        extra={<Link to={`/help?topic=${(topic || current).id}`} onClick={() => setOpen(false)}>{t('help.full')}</Link>}>
        {topic && <TopicView key={topic.id} topic={topic} anchor={false} localFaq={faq} onOpenTopic={setTopicId} allowed={allowed} />}
      </Drawer>
    </>
  );
}
