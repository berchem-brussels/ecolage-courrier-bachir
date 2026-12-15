/**
 * Note de version (standard 13.1 et 17.8, écart E18, version 0.9.0).
 * À la première connexion qui suit une mise à jour, une fenêtre dit à la personne ce qui change pour elle ; « J'ai compris » l'inscrit
 * dans son compte (serveur) : la note ne revient pas, sur aucun poste, avant la mise à jour suivante. Fermée par la croix ou par Échap,
 * elle n'est pas inscrite et revient à la connexion suivante. Elle se relit à tout moment par le
 * menu du compte, « Nouveautés », avec les notes des versions précédentes. La fenêtre ne s'ouvre pas d'elle-même quand le navigateur est
 * piloté par un outil d'essai (`navigator.webdriver`), pour ne pas masquer l'écran aux scripts de recette, ni par-dessus le changement de
 * mot de passe imposé.
 */
import { useEffect, useState } from 'react';
import { Collapse, Modal, Typography } from 'antd';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';

interface Side { title: string; items: string[] }
interface Note { version: string; date: string; fr: Side; nl: Side }
interface Notes { current: string; pending: boolean; notes: Note[] }

const automated = () => typeof navigator !== 'undefined' && (navigator as Navigator & { webdriver?: boolean }).webdriver === true;

export default function ReleaseNotes({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, refresh } = useAuth();
  const { t, lang } = useI18n();
  const [data, setData] = useState<Notes | null>(null);
  const [auto, setAuto] = useState(false);
  const pending = !!user?.release_note_pending && user.must_change_password !== 1;

  useEffect(() => {
    if (!open && !(pending && !automated())) return;
    let alive = true;
    api.get<Notes>('/auth/release-notes').then((d) => { if (!alive) return; setData(d); if (!open && d.pending && d.notes.length > 0) setAuto(true); }).catch(() => { /* la note n'est pas indispensable à l'écran */ });
    return () => { alive = false; };
  }, [open, pending]);

  /** Fermeture par la croix ou Échap : « plus tard », la note reviendra à la prochaine connexion. */
  const later = () => { setAuto(false); onClose(); };
  /** « J'ai compris » : inscrit dans le compte, la note ne revient plus d'elle-même avant la mise à jour suivante. */
  const understood = async () => {
    const wasPending = !!data?.pending;
    later();
    if (wasPending) {
      try { await api.post('/auth/release-notes/seen', {}); setData((d) => (d ? { ...d, pending: false } : d)); await refresh(); } catch { /* elle sera reproposée à la prochaine ouverture */ }
    }
  };

  const shown = (open || auto) && !!data;
  if (!shown || !data) return null;
  const [first, ...older] = data.notes;
  const list = (n: Note) => <ul className="release-note-list" style={{ paddingLeft: 22, marginBottom: 0 }}>{n[lang].items.map((i) => <li key={i} style={{ marginBottom: 6 }}>{i}</li>)}</ul>;
  const when = (n: Note) => `${t('release.version')} ${n.version} · ${n.date.split('-').reverse().join('/')}`;
  return (
    <Modal open title={t('release.title')} okText={t('release.ok')} onOk={understood} onCancel={later} cancelButtonProps={{ style: { display: 'none' } }} width={640}>
      {!first && <Typography.Paragraph>{t('release.none')}</Typography.Paragraph>}
      {first && (
        <>
          <Typography.Title level={2} style={{ fontSize: 16, marginTop: 0 }}>{first[lang].title}</Typography.Title>
          <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>{when(first)}</Typography.Paragraph>
          {list(first)}
        </>
      )}
      {older.length > 0 && (
        <Collapse ghost style={{ marginTop: 16 }} items={[{ key: 'older', label: t('release.older'), children: older.map((n) => (
          <div key={n.version} style={{ marginBottom: 12 }}>
            <Typography.Text strong>{n[lang].title}</Typography.Text>
            <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 4 }}>{when(n)}</Typography.Paragraph>
            {list(n)}
          </div>
        )) }]} />
      )}
    </Modal>
  );
}
