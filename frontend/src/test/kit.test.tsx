/**
 * Kit de Renaud (0.11.0) : menu à groupes repliables, « Trouver un écran », Par thèmes / Par parcours, barre latérale claire.
 * Comme dans le kit, les entrées d'un groupe n'entrent dans la page qu'à sa première ouverture : on ouvre le groupe avant de cliquer.
 */
import React from 'react';
import fs from 'fs';
import path from 'path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import { translations } from '../i18n';
import SideMenu, { MENU_VIEW_STORE } from '../kit/SideMenu';
import { MENU, THEMES, JOURNEY, JOURNEY_ORDER, HELP_GROUP_KEY, capsOf, findScreens, navGroups, placeOf, selectedKeyFor, type MenuCaps } from '../kit/menu';
import { mix } from '../settings';
import { HEADER_ROOM, headerFit, headerRoom } from '../kit/header';

const t = (k: string) => translations[k]?.fr || k;
const ALL: MenuCaps = { isAdmin: true, treats: true, keepsRegister: true, audits: true, managesTypes: true, seesStats: true };
const AGENT = capsOf({ entity_roles: [{ role: 'agent' }] }, false);
const SECRETARIAT = capsOf({ entity_roles: [{ role: 'secretariat' }] }, false);
const AUDITOR = capsOf({ entity_roles: [{ role: 'auditeur' }] }, false);
const ADMIN_ONLY = capsOf({ entity_roles: [] }, true);
const keys = (g: ReturnType<typeof navGroups>) => g.flatMap((x) => x.children.map((i) => i.key));

beforeEach(() => { localStorage.clear(); });

describe('définition du menu', () => {
  it('chaque entrée a un libellé FR et NL, un groupe par thèmes et un groupe par parcours existants, des mots de recherche', () => {
    const themeKeys = THEMES.map((g) => g.key) as string[];
    const journeyKeys = [...JOURNEY.map((j) => j.key), HELP_GROUP_KEY] as string[];
    expect(new Set(MENU.map((e) => e.path)).size).toBe(MENU.length);
    for (const e of MENU) {
      expect(translations[e.labelKey]?.fr, e.path).toBeTruthy();
      expect(translations[e.labelKey]?.nl, e.path).toBeTruthy();
      expect(themeKeys, e.path).toContain(e.theme);
      expect(journeyKeys, e.path).toContain(e.journey);
      expect(e.words.length, e.path).toBeGreaterThan(5);
      expect(e.words, e.path).toBe(e.words.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
    }
    for (const g of [...THEMES, ...JOURNEY]) expect(translations[g.labelKey]?.nl, g.key).toBeTruthy();
  });

  it('chaque route de l\'application qui figure au menu a son entrée, et inversement', () => {
    const app = fs.readFileSync(path.resolve(process.cwd(), 'src', 'App.tsx'), 'utf8');
    const routes = new Set([...app.matchAll(/<Route path="([a-z][a-z/-]*)"/g)].map((m) => `/${m[1]}`));
    for (const e of MENU) expect(routes.has(e.path), e.path).toBe(true);
  });

  it('vue par parcours : rangement validé par le conducteur le 16/12/2026 (DECISIONS.md)', () => {
    expect([...JOURNEY_ORDER].sort()).toEqual(MENU.map((e) => e.path).sort());
    const j = navGroups(ALL, 'journey', t);
    const of = (key: string) => j.find((g) => g.key === key)?.children.map((i) => i.key);
    expect(of('j-recevoir')).toEqual(['/a-enregistrer', '/enregistrer']);
    expect(of('j-repartir')).toEqual(['/registre', '/bannettes']);
    expect(of('j-traiter')).toEqual(['/taches', '/suppleances', '/college', '/contacts']);
    expect(of('j-repondre')).toEqual(['/sortant', '/sortant/serie']);
    expect(of('j-suivre')).toEqual(['/tableau-de-bord', '/statistiques', '/consultations', '/rgpd']);
    expect(of('j-parametrer')).toEqual(['/admin/utilisateurs', '/admin/registres', '/admin/services', '/admin/types', '/admin/circuits', '/admin/parametres', '/admin/import', '/admin/connecteurs']);
    expect(of('g-aide')).toEqual(['/help', '/tickets', '/accessibility']);
  });

  it('pour chaque profil, les deux vues rangent les mêmes écrans, chacun une fois ; Aide en bas ; un groupe vide disparaît', () => {
    for (const caps of [ALL, AGENT, SECRETARIAT, AUDITOR, ADMIN_ONLY]) {
      const th = navGroups(caps, 'themes', t);
      const jo = navGroups(caps, 'journey', t);
      expect(new Set(keys(th)).size).toBe(keys(th).length);
      expect(new Set(keys(jo)).size).toBe(keys(jo).length);
      expect([...keys(jo)].sort()).toEqual([...keys(th)].sort());
      expect(th[th.length - 1].key).toBe(HELP_GROUP_KEY);
      expect(jo[jo.length - 1].key).toBe(HELP_GROUP_KEY);
      for (const g of [...th, ...jo]) expect(g.children.length, g.key).toBeGreaterThan(0);
    }
  });

  it('filtrage par rôle : l\'agent n\'a ni registre ni administration ; l\'auditeur a les consultations ; l\'administrateur sans rôle d\'entité a l\'accueil', () => {
    const a = keys(navGroups(AGENT, 'themes', t));
    expect(a).toEqual(expect.arrayContaining(['/tableau-de-bord', '/bannettes', '/sortant', '/help']));
    for (const p of ['/registre', '/a-enregistrer', '/admin/utilisateurs', '/consultations', '/sortant/serie']) expect(a).not.toContain(p);
    expect(keys(navGroups(AUDITOR, 'themes', t))).toEqual(expect.arrayContaining(['/accueil', '/consultations', '/statistiques', '/rgpd']));
    const ad = keys(navGroups(ADMIN_ONLY, 'themes', t));
    expect(ad).toEqual(expect.arrayContaining(['/accueil', '/admin/utilisateurs', '/admin/connecteurs', '/rgpd']));
    expect(ad).not.toContain('/bannettes');
  });

  it('« Trouver un écran » : sans accents ni casse, tous les mots, mots voisins, nom qui commence par le mot devant', () => {
    const g = navGroups(ALL, 'themes', t);
    expect(findScreens(g, 'REGISTRE')[0].key).toBe('/registre');
    expect(findScreens(g, 'parametres')[0].key).toBe('/admin/parametres');
    expect(findScreens(g, 'scan').map((x) => x.key)).toContain('/a-enregistrer');
    expect(findScreens(g, 'poste depot').map((x) => x.key)).toContain('/sortant/serie');
    expect(findScreens(g, 'absence').map((x) => x.key)).toContain('/suppleances');
    expect(findScreens(g, 'zzzz')).toEqual([]);
    expect(findScreens(navGroups(AGENT, 'themes', t), 'registre')).toEqual([]);
    expect(findScreens(g, 'courrier')[0].group).toBeTruthy();
  });

  it('écran affiché : la clé la plus longue qui préfixe l\'adresse ; « Où le trouver » d\'un écran du menu', () => {
    const k = keys(navGroups(ALL, 'themes', t));
    expect(selectedKeyFor('/sortant/serie', k)).toBe('/sortant/serie');
    expect(selectedKeyFor('/sortant', k)).toBe('/sortant');
    expect(selectedKeyFor('/registre', k)).toBe('/registre');
    expect(placeOf('/registre')?.theme.key).toBe('g-reception');
    expect(placeOf('/registre')?.journey.key).toBe('j-repartir');
    expect(placeOf('/help')?.journey.key).toBe('g-aide');
    expect(placeOf('/recherche')).toBeUndefined();
  });

  it('fond de l\'élément choisi tiré de la couleur de l\'institution', () => {
    expect(mix('#006265', '#ffffff', 0.1)).toBe('#e6eff0');
    expect(mix('#006265', '#1f1f1f', 0.3)).toBe('#163334');
    expect(mix('rouge', '#ffffff', 0.1)).toBe('#ffffff');
  });
});

function menu(props: Partial<React.ComponentProps<typeof SideMenu>> = {}) {
  const onNavigate = vi.fn();
  const onViewChange = vi.fn();
  const r = render(<nav aria-label="Menu"><SideMenu caps={ALL} t={t} pathname="/registre" onNavigate={onNavigate} onViewChange={onViewChange} {...props} /></nav>);
  return { ...r, onNavigate, onViewChange };
}
const openGroups = () => document.querySelectorAll('.app-nav .ant-menu-submenu-open');

describe('menu latéral', () => {
  it('un seul groupe ouvert : celui de l\'écran affiché ; ouvrir un autre groupe ferme le premier', async () => {
    menu();
    expect(openGroups().length).toBe(1);
    expect(openGroups()[0].textContent).toContain('Réception du courrier');
    // Un groupe jamais ouvert n'a pas encore ses entrées dans la page, et aucune copie cachée n'est ajoutée au corps de la page.
    expect(document.querySelector('.app-nav')?.textContent).not.toContain('Utilisateurs');
    expect(document.querySelectorAll('.ant-menu-submenu-popup').length).toBe(0);
    await act(async () => { fireEvent.click(screen.getByText('Administration')); });
    expect(openGroups().length).toBe(1);
    expect(openGroups()[0].textContent).toContain('Utilisateurs');
    expect(screen.getAllByText('Utilisateurs').length).toBe(1);
  });

  it('un clic sur une entrée ouvre l\'écran ; un clic sur un titre de groupe n\'ouvre rien', async () => {
    const { onNavigate } = menu();
    expect(screen.queryByText('Bannettes')).toBeNull();
    await act(async () => { fireEvent.click(screen.getByText('Mon travail')); });
    expect(onNavigate).not.toHaveBeenCalled();
    expect(openGroups()[0].textContent).toContain('Mon travail');
    await act(async () => { fireEvent.click(screen.getByText('Bannettes')); });
    expect(onNavigate).toHaveBeenCalledWith('/bannettes');
  });

  it('« Trouver un écran » : la liste remplace le menu, Entrée ouvre le premier, Échap vide le champ', async () => {
    const { onNavigate } = menu();
    const input = screen.getByRole('textbox', { name: 'Trouver un écran' });
    fireEvent.change(input, { target: { value: 'scan' } });
    const list = screen.getByRole('listbox', { name: 'Trouver un écran' });
    expect(within(list).getAllByRole('option')[0].textContent).toContain('À enregistrer');
    expect(document.querySelector('.app-nav')?.className).toContain('app-menu-hidden');
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', keyCode: 13, charCode: 13 });
    expect(onNavigate).toHaveBeenCalledWith('/a-enregistrer');
    fireEvent.change(input, { target: { value: 'zzzz' } });
    expect(screen.getByText('Aucun écran ne correspond.')).toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Escape', code: 'Escape' });
    expect((input as HTMLInputElement).value).toBe('');
  });

  it('Par parcours : groupes du parcours, choix gardé dans le navigateur et envoyé au compte', async () => {
    const { onViewChange } = menu();
    await act(async () => { fireEvent.click(screen.getByText('Par parcours')); });
    expect(onViewChange).toHaveBeenCalledWith('journey');
    expect(localStorage.getItem(MENU_VIEW_STORE)).toBe('journey');
    expect(document.querySelector('.app-nav')?.textContent).toContain('Répartir');
    expect(openGroups()[0].textContent).toContain('Répartir');
  });

  it('la préférence du compte l\'emporte sur celle du navigateur', () => {
    localStorage.setItem(MENU_VIEW_STORE, 'themes');
    menu({ initialView: 'journey' });
    expect(document.querySelector('.app-nav')?.textContent).toContain('Recevoir');
    expect(localStorage.getItem(MENU_VIEW_STORE)).toBe('journey');
  });

  it('barre repliée : ni recherche ni sélecteur ; dépliée de nouveau, le groupe de l\'écran est rouvert seul', async () => {
    const r = menu({ collapsed: true });
    expect(screen.queryByRole('textbox', { name: 'Trouver un écran' })).toBeNull();
    const props = { caps: ALL, t, pathname: '/registre', onNavigate: r.onNavigate, onViewChange: r.onViewChange };
    await act(async () => { r.rerender(<nav aria-label="Menu"><SideMenu {...props} collapsed={false} /></nav>); });
    expect(openGroups().length).toBe(1);
    expect(openGroups()[0].textContent).toContain('Réception du courrier');
    expect(screen.getByRole('textbox', { name: 'Trouver un écran' })).toBeInTheDocument();
  });

  it('les entrées se lisent par leur libellé seul, sans le nom anglais de leur icône (0.11.1)', () => {
    menu();
    expect(screen.getByRole('menuitem', { name: 'Mon travail' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Réception du courrier' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Registre des entrées' })).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('accessibilité (axe)', async () => {
    menu();
    const r = await axe.run(document.body, { rules: { region: { enabled: false } } });
    expect(r.violations.map((v) => `${v.id} : ${v.nodes.length}`)).toEqual([]);
  });
});

describe('en-tête adaptatif', () => {
  it('largeur utile : fenêtre moins la barre latérale (230 dépliée, 80 repliée, rien sur téléphone)', () => {
    expect(headerRoom(1440, false, false)).toBe(1210);
    expect(headerRoom(1440, false, true)).toBe(1360);
    expect(headerRoom(360, true, false)).toBe(360);
  });

  it('les éléments quittent l\'en-tête du plus large au plus étroit, jamais l\'inverse', () => {
    const order = ['modeLang', 'name', 'labels', 'theme', 'tag', 'searchBox'] as const;
    for (let i = 1; i < order.length; i += 1) expect(HEADER_ROOM[order[i - 1]], order[i]).toBeGreaterThan(HEADER_ROOM[order[i]]);
    for (let room = 300; room <= 2000; room += 10) {
      const f = headerFit(room);
      for (let i = 1; i < order.length; i += 1) if (f[order[i - 1]]) expect(f[order[i]], `${room} ${order[i]}`).toBe(true);
    }
  });

  it('téléphone, tablette, portable et grand écran', () => {
    expect(headerFit(headerRoom(360, true, false))).toEqual({ modeLang: false, name: false, labels: false, theme: false, tag: false, searchBox: false });
    expect(headerFit(headerRoom(768, false, false))).toEqual({ modeLang: false, name: false, labels: false, theme: false, tag: false, searchBox: false });
    expect(headerFit(headerRoom(768, false, true)).searchBox).toBe(true);
    expect(headerFit(headerRoom(1280, false, false))).toEqual({ modeLang: false, name: false, labels: true, theme: true, tag: true, searchBox: true });
    expect(headerFit(headerRoom(1440, false, false))).toEqual({ modeLang: false, name: true, labels: true, theme: true, tag: true, searchBox: true });
    expect(headerFit(headerRoom(1920, false, false))).toEqual({ modeLang: true, name: true, labels: true, theme: true, tag: true, searchBox: true });
  });

  it('sans étiquette d\'environnement (production), les autres éléments gardent la place qu\'elle laisse', () => {
    expect(headerFit(headerRoom(1440, false, false), false)).toEqual({ modeLang: true, name: true, labels: true, theme: true, tag: false, searchBox: true });
    expect(headerFit(headerRoom(1280, false, false), false)).toEqual({ modeLang: false, name: true, labels: true, theme: true, tag: false, searchBox: true });
    expect(headerFit(headerRoom(360, true, false), false).searchBox).toBe(false);
  });

  it('ce qui quitte l\'en-tête reste accessible : menu de la personne, icône avec son nom, loupe', () => {
    const layout = fs.readFileSync(path.resolve(process.cwd(), 'src', 'components', 'AppLayout.tsx'), 'utf8');
    expect(layout).toMatch(/!fit\.modeLang \? \[/);
    expect(layout).toMatch(/key: `mode:\$\{m\}`/);
    expect(layout).toMatch(/key: 'lang:fr'/);
    expect(layout).toMatch(/!fit\.theme \? \[\{ key: 'theme'/);
    expect(layout).toMatch(/aria-label=\{t\('search\.global'\)\} icon=\{<SearchOutlined \/>\}/);
    expect(layout).toMatch(/aria-label=\{t\('tickets\.report'\)\}/);
  });
});

describe('style du kit', () => {
  it('barre latérale claire : plus de menu sombre ni de couleur de menu de l\'institution dans la mise en page', () => {
    const layout = fs.readFileSync(path.resolve(process.cwd(), 'src', 'components', 'AppLayout.tsx'), 'utf8');
    expect(layout).not.toMatch(/theme="dark"|--app-menu-bg/);
    expect(layout).toMatch(/className="app-sider"/);
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src', 'kit', 'kit.css'), 'utf8');
    expect(css).toMatch(/\.app-nav \.ant-menu-item-selected[^{]*\{[^}]*box-shadow: inset -3px 0 0 var\(--app-primary\)/);
  });
});
