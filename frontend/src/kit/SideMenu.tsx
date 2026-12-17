/**
 * Menu latéral du kit de Renaud (0.11.0, repris de Stega 7.2.57 par SAGA 0.172.0) : groupes repliables avec une icône, un seul ouvert à
 * la fois (celui de l'écran affiché), champ « Trouver un écran », choix « Par thèmes » ou « Par parcours » gardé dans le navigateur et sur
 * le compte (préférence `ui_menu_view`, pour le retrouver sur un autre poste). Barre repliée : seules les icônes des groupes restent,
 * leurs entrées s'ouvrent au survol (`openKeys` n'est imposé que barre dépliée ; le survol ne change pas le groupe ouvert, et déplier la
 * barre rouvre le groupe de l'écran affiché).
 * Comme dans le kit, les entrées d'un groupe n'entrent dans la page qu'à sa première ouverture (pas de `forceSubMenuRender`, qui
 * ajouterait une copie cachée de chaque entrée dans le corps de la page) : un parcours de recette ouvre le groupe avant de cliquer.
 */
import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Menu, Segmented } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { findScreens, groupOf, navGroups, selectedKeyFor, type MenuCaps, type MenuView, type Translate } from './menu';

export const MENU_VIEW_STORE = 'courrier.menu_view';

function storedView(): MenuView {
  try { return localStorage.getItem(MENU_VIEW_STORE) === 'journey' ? 'journey' : 'themes'; } catch { return 'themes'; }
}

export default function SideMenu({ caps, t, pathname, collapsed = false, onNavigate, initialView, onViewChange }: {
  caps: MenuCaps; t: Translate; pathname: string; collapsed?: boolean; onNavigate: (path: string) => void;
  initialView?: string | null; onViewChange?: (v: MenuView) => void;
}) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string[]>([]);
  const [view, setViewState] = useState<MenuView>(storedView);
  // La préférence du compte l'emporte sur celle du navigateur (autre poste, autre navigateur).
  useEffect(() => {
    if (initialView === 'themes' || initialView === 'journey') {
      setViewState(initialView);
      try { localStorage.setItem(MENU_VIEW_STORE, initialView); } catch { /* navigateur sans stockage */ }
    }
  }, [initialView]);
  const setView = (v: MenuView) => {
    setViewState(v);
    try { localStorage.setItem(MENU_VIEW_STORE, v); } catch { /* navigateur sans stockage */ }
    onViewChange?.(v);
  };

  // Clé des capacités : un objet recréé à chaque rendu ne doit pas refermer le groupe que la personne vient d'ouvrir.
  const capsKey = `${+caps.isAdmin}${+caps.treats}${+caps.keepsRegister}${+caps.audits}${+caps.managesTypes}${+caps.seesStats}`;
  const nav = useMemo(() => navGroups(caps, view, t), [capsKey, view, t]);
  const selected = selectedKeyFor(pathname, nav.flatMap((g) => g.children.map((i) => i.key)));
  const found = q.trim() ? findScreens(nav, q) : [];
  // Changer d'écran, de vue ou de langue, ou déplier la barre, ouvre le groupe de l'écran affiché, et lui seul.
  useEffect(() => { if (collapsed) return; const g = groupOf(nav, selected); if (g) setOpen([g]); }, [selected, view, nav, collapsed]);
  const go = (key: string) => { if (!key.startsWith('/')) return; onNavigate(key); setQ(''); };
  const searching = !collapsed && q.trim().length > 0;

  return (
    <div className="app-side-menu" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {!collapsed && (
        <div className="app-menu-tools">
          <Input size="small" allowClear className="app-menu-find" name="menu-find" autoComplete="off" prefix={<SearchOutlined aria-hidden />} placeholder={t('menu.find')} aria-label={t('menu.find')}
            value={q} onChange={(e) => setQ(e.target.value)} onPressEnter={() => { if (found[0]) go(found[0].key); }} onKeyDown={(e) => { if (e.key === 'Escape') setQ(''); }} />
          <Segmented size="small" block className="app-menu-view" value={view} onChange={(v) => setView(v as MenuView)} aria-label={t('menu.view')}
            options={[{ value: 'themes', label: t('menu.view.themes') }, { value: 'journey', label: t('menu.view.journey') }]} />
        </div>
      )}
      {searching && (
        <div className="app-menu-found" role="listbox" aria-label={t('menu.find')}>
          {found.length ? found.slice(0, 14).map((x, i) => (
            <Button type="text" role="option" aria-selected={i === 0} key={x.key} className={`app-menu-found-item${i === 0 ? ' app-menu-found-first' : ''}`} onClick={() => go(x.key)}>
              <span>{x.label}</span><small>{x.group}</small>
            </Button>
          )) : <div className="app-menu-found-none">{t('menu.none')}</div>}
        </div>
      )}
      <Menu mode="inline" theme="light" className={`app-nav${searching ? ' app-menu-hidden' : ''}`} selectedKeys={[selected]} items={nav}
        onClick={({ key }) => go(String(key))}
        openKeys={collapsed ? undefined : open}
        onOpenChange={(keys) => { if (collapsed) return; const k = keys.map(String); setOpen(k.length ? [k[k.length - 1]] : []); }}
        style={{ background: 'transparent', border: 'none', marginTop: 4, flex: 1, overflow: 'auto' }} inlineCollapsed={collapsed} />
    </div>
  );
}
