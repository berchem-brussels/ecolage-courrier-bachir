/**
 * En-tête adaptatif et barre latérale du kit (0.11.0), sur la mise en page réelle : AppLayout rendu à plusieurs largeurs de fenêtre,
 * en acceptance (étiquette d'environnement) et en production. Les points de rupture d'Ant Design suivent la largeur posée
 * (matchMedia évalué sur window.innerWidth).
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';
import AppLayout from '../components/AppLayout';

const save = vi.fn(async () => {});
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({
    user: { id: 1, email: 'demo@exemple.test', first_name: 'Démo', last_name: 'Essai', user_role: 'agent', preferred_lang: 'fr', ui_mode: 'simple', theme: 'clair', ui_menu_view: null, must_change_password: 0, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'secretariat' }] },
    loading: false, isAdmin: false, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: save,
  }),
}));

const realMatchMedia = window.matchMedia;
function viewport(width: number) {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true, writable: true });
  window.matchMedia = ((query: string) => {
    const min = /min-width:\s*(\d+)px/.exec(query); const max = /max-width:\s*(\d+(?:\.\d+)?)px/.exec(query);
    const matches = (!min || width >= Number(min[1])) && (!max || width <= Number(max[1]));
    return { matches, media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false };
  }) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  save.mockClear();
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data: [], meta: { envelope: 1 }, pagination: { total: 0, limit: 50, offset: 0 } }) })));
});
afterEach(() => { window.matchMedia = realMatchMedia; });

async function layout(width: number, environment: 'acceptance' | 'production') {
  viewport(width);
  const r = render(
    <SettingsProvider value={{ settings: { ...FALLBACK_SETTINGS, environment }, reload: async () => {} }}>
      <I18nProvider defaultLang="fr">
        <MemoryRouter initialEntries={['/registre']}>
          <Routes><Route element={<AppLayout />}><Route path="/registre" element={<h1>Registre des entrées</h1>} /></Route></Routes>
        </MemoryRouter>
      </I18nProvider>
    </SettingsProvider>,
  );
  await screen.findByRole('heading', { name: 'Registre des entrées' });
  await act(async () => { await new Promise((ok) => setTimeout(ok, 50)); });
  return r;
}
const header = () => document.querySelector('header') as HTMLElement;

describe('en-tête adaptatif (mise en page réelle)', () => {
  it('grand écran (1920 px), acceptance : tout l\'en-tête, barre latérale claire avec le menu du kit', async () => {
    await layout(1920, 'acceptance');
    expect(header().querySelector('.ant-segmented')).toBeTruthy();
    expect(header().querySelector('[aria-label="Langue"]')).toBeTruthy();
    expect(header().textContent).toContain('Démo Essai');
    expect(header().textContent).toContain('Signaler');
    expect(header().querySelector('input[name=q-global]')).toBeTruthy();
    expect(document.querySelector('.app-sider .app-nav')).toBeTruthy();
    expect(document.querySelector('.app-sider-version')).toBeTruthy();
    expect(document.querySelector('nav[aria-label="Menu principal"] .app-menu-find')).toBeTruthy();
  });

  it('1440 px, acceptance : « Simple / Complet » et la langue passent dans le menu de la personne, et s\'y choisissent', async () => {
    await layout(1440, 'acceptance');
    expect(header().querySelector('.ant-segmented')).toBeNull();
    expect(header().querySelector('[aria-label="Langue"]')).toBeNull();
    expect(header().textContent).toContain('Acceptance');
    fireEvent.click(screen.getByRole('button', { name: 'Démo Essai' }));
    // 0.11.1 : le nom lu est le libellé seul, sans le nom anglais de l'icône (« check Simple ») ; le choix actif est dit en texte.
    expect(await screen.findByRole('menuitem', { name: 'Simple (choix actuel)' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'FR · Français (choix actuel)' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'NL · Nederlands' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Se déconnecter' })).toBeInTheDocument();
    for (const item of screen.getAllByRole('menuitem')) expect(item.getAttribute('aria-label') || item.textContent, 'nom d\'icône').not.toMatch(/^(check|logout|lock|compass)\b/);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Complet' }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ ui_mode: 'complet' }));
    fireEvent.click(screen.getByRole('button', { name: 'Démo Essai' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /NL · Nederlands/ }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ preferred_lang: 'nl' }));
  });

  it('1440 px en production : sans l\'étiquette d\'environnement, « Simple / Complet » et la langue restent dans l\'en-tête', async () => {
    await layout(1440, 'production');
    expect(header().textContent).not.toContain('Acceptance');
    expect(header().querySelector('.ant-segmented')).toBeTruthy();
    expect(header().querySelector('[aria-label="Langue"]')).toBeTruthy();
  });

  it('téléphone (360 px) : loupe à la place du champ, Aide et Signaler en icônes nommées, menu dans un tiroir', async () => {
    await layout(360, 'acceptance');
    expect(header().querySelector('input[name=q-global]')).toBeNull();
    expect(screen.getByRole('button', { name: 'Recherche globale' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Signaler' }).textContent).toBe('');
    expect(screen.getByRole('button', { name: 'Aide' }).textContent).toBe('');
    expect(document.querySelector('.app-sider')).toBeNull();
    expect(header().textContent).not.toContain('Acceptance');
    fireEvent.click(screen.getByRole('button', { name: 'Recherche globale' }));
    expect(await screen.findByRole('searchbox', { name: 'Recherche globale' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir ou fermer le menu' }));
    await waitFor(() => expect(document.querySelector('.ant-drawer .app-nav')).toBeTruthy());
    expect(document.querySelector('.ant-drawer .app-menu-find')).toBeTruthy();
  });

  it('barre repliée (1440 px) : la place gagnée rend « Simple / Complet » à l\'en-tête', async () => {
    await layout(1440, 'acceptance');
    expect(header().querySelector('.ant-segmented')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir ou fermer le menu' }));
    await waitFor(() => expect(header().querySelector('.ant-segmented')).toBeTruthy());
    expect(document.querySelector('.app-nav.ant-menu-inline-collapsed')).toBeTruthy();
  });
});
