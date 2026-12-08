/**
 * Raccourcis clavier (CE-151, E95, version 0.6.2) sur les écrans d'enregistrement et de traitement, rappelés par une aide affichée
 * sur demande (touche « ? »). Un raccourci ne fait que ce que fait le bouton visible qu'il vise (attribut `data-shortcut`) :
 * sans bouton à l'écran, ou bouton désactivé, rien ne se passe. Le serveur recontrôle tout, comme pour un clic.
 */
import { useEffect, useState } from 'react';
import { Modal, Table, Typography } from 'antd';
import { useI18n } from '../contexts/I18nContext';

export interface ShortcutDef { id: string; keys: string[]; label: string }
/** Touches en clés de traduction (« key.… ») ou en texte tel quel. */
export const SHORTCUTS: ShortcutDef[] = [
  { id: 'save', keys: ['Ctrl', 'key.enter'], label: 'shortcut.save' },
  { id: 'next', keys: ['Alt', 'key.pagedown'], label: 'shortcut.next' },
  { id: 'prev', keys: ['Alt', 'key.pageup'], label: 'shortcut.prev' },
  { id: 'attribute', keys: ['Alt', 'A'], label: 'shortcut.attribute' },
  { id: 'take', keys: ['Alt', 'P'], label: 'shortcut.take' },
  { id: 'help', keys: ['?'], label: 'shortcut.help' },
];

/** Cible visible et active d'un raccourci, ou null. */
function target(id: string): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>(`[data-shortcut="${id}"]`));
  return all.find((el) => !(el as HTMLButtonElement).disabled && el.getAttribute('aria-disabled') !== 'true' && el.getClientRects().length > 0) || all.find((el) => !(el as HTMLButtonElement).disabled) || null;
}

function typing(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

/** Action d'une touche : identifiant du raccourci, ou null. Exportée pour les tests. */
export function shortcutFor(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>, inField: boolean): string | null {
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && !e.altKey && k === 'enter') return 'save';
  if (e.altKey && !e.ctrlKey && k === 'pagedown') return 'next';
  if (e.altKey && !e.ctrlKey && k === 'pageup') return 'prev';
  if (e.altKey && !e.ctrlKey && !e.shiftKey && k === 'a') return 'attribute';
  if (e.altKey && !e.ctrlKey && !e.shiftKey && k === 'p') return 'take';
  if (!inField && !e.ctrlKey && !e.altKey && !e.metaKey && e.key === '?') return 'help';
  return null;
}

export default function Shortcuts() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const id = shortcutFor(e, typing(e));
      if (!id) return;
      if (id === 'help') { e.preventDefault(); setOpen(true); return; }
      const el = target(id);
      if (!el) return;
      e.preventDefault();
      if (id === 'attribute') {
        el.scrollIntoView?.({ block: 'center' });
        (el.querySelector<HTMLElement>('input,textarea,button') || el).focus();
      } else el.click();
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('courrier:shortcuts', onOpen);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('courrier:shortcuts', onOpen); };
  }, []);
  return (
    <Modal open={open} onCancel={() => setOpen(false)} footer={null} title={t('shortcut.title')} destroyOnClose width={620}>
      <Typography.Paragraph type="secondary">{t('shortcut.intro')}</Typography.Paragraph>
      <Table size="small" pagination={false} rowKey="id" dataSource={SHORTCUTS}
        columns={[{ title: t('shortcut.keys'), dataIndex: 'keys', key: 'keys', render: (v: string[]) => <Typography.Text keyboard style={{ whiteSpace: 'nowrap' }}>{v.map((k) => (k.startsWith('key.') ? t(k) : k)).join(' + ')}</Typography.Text> },
          { title: t('shortcut.action'), dataIndex: 'label', key: 'label', render: (v: string) => t(v) }]} />
    </Modal>
  );
}
