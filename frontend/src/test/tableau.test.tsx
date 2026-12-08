/**
 * Tableau de bord par rôle à l'écran, version 0.6.0 (CDC CE-125) : ce que le registre voit ET ce qu'un agent ne voit pas ; chaque chiffre
 * mène à sa liste ; un pli garde son objet fixe. Réponses fictives à la forme exacte de celles du serveur (tableau.test.js).
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';

const state = vi.hoisted(() => ({ user: { id: 7, email: 's@exemple.test', first_name: 'Sec', last_name: 'Fictif', role: 'agent', ui_mode: 'complet',
  entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'secretariat', service_ids: [] }] } as Record<string, unknown>, isAdmin: false }));
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: state.user, loading: false, isAdmin: state.isAdmin, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import DashboardPage from '../pages/DashboardPage';
import HeaderEntity from '../components/HeaderEntity';

const calls: { method: string; url: string }[] = [];
let dash: Record<string, unknown> = {};
let failDash = false;

const row = (id: number, extra: Record<string, unknown> = {}) => ({
  id, number: `AC-2026-00000${id}`, entity_code: 'AC', received_date: '2026-06-01', subject: `Objet ${id}`, status: 'enregistre', confidentiality: 'normal', due_date: '2026-06-10', late: false,
  sender_kind: 'personne', sender_name: 'Exemple', sender_first_name: 'Marie', sender_organisation: null, type_label_fr: 'Demande', type_label_nl: 'Aanvraag', service_name_fr: 'Service A', service_name_nl: null, ...extra,
});
const base = (view: 'registre' | 'service') => ({
  entity: { id: 1, code: 'AC' }, entities: [{ id: 1, code: 'AC' }], view, today: '2026-11-24',
  counts: { a_traiter: 12, en_retard: 3, echeances_semaine: 5, taches_ouvertes: 2, taches_en_retard: 0, ...(view === 'registre' ? { a_enregistrer: 4, sans_service: 6 } : {}) },
  late: [row(1, { late: true, due_date: '2026-05-01' })], due_week: [row(2, { due_date: '2026-11-27' })], recent: [row(3), row(4, { confidentiality: 'confidentiel', subject: 'Pli confidentiel remis fermé' })],
});

beforeEach(() => {
  calls.length = 0;
  failDash = false;
  dash = base('registre');
  state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'secretariat', service_ids: [] }] };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string }) => {
    calls.push({ method: init?.method || 'GET', url });
    const reply = (data: unknown, extra: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, ...extra }) });
    if (url.startsWith('/api/dashboard')) return failDash ? { ok: false, status: 403, statusText: 'No', json: async () => ({ error: true, code: 'FORBIDDEN', message: 'Accès refusé.' }) } : reply(dash);
    if (/^\/api\/mails\/\d+$/.test(url)) return reply({ ...row(1), pieces: [], timeline: [], designees: [], rights: {} });
    if (url.startsWith('/api/entities')) return reply([{ id: 1, code: 'AC', name_fr: 'Administration communale', name_nl: 'Gemeentebestuur', is_active: 1 }, { id: 2, code: 'CPAS', name_fr: 'CPAS', name_nl: 'OCMW', is_active: 1 }], { pagination: { total: 2, limit: 50, offset: 0 } });
    return reply([], { pagination: { total: 0, limit: 20, offset: 0 } });
  }));
});

function Where() { const l = useLocation(); return <div data-testid="where">{l.pathname}{l.search}</div>; }
const wrap = (ui: React.ReactElement, at = '/tableau-de-bord', lang: 'fr' | 'nl' = 'fr') => (
  <SettingsProvider value={{ settings: FALLBACK_SETTINGS, reload: async () => {} }}>
    <I18nProvider defaultLang={lang}><MemoryRouter initialEntries={[at]}>{ui}<Where /></MemoryRouter></I18nProvider>
  </SettingsProvider>
);
const tile = (title: string) => screen.getByText(title, { selector: '.ant-statistic-title' }).closest('.ant-card') as HTMLElement;
const href = (title: string) => within(tile(title)).getByRole('link', { name: 'Voir la liste' }).getAttribute('href');

describe('tableau de bord', () => {
  it('le registre : les chiffres de l’entité, la file « À enregistrer » et les courriers sans service', async () => {
    render(wrap(<DashboardPage />));
    await screen.findByText('À traiter');
    expect(within(tile('À traiter')).getByText('12')).toBeTruthy();
    expect(within(tile('En retard')).getByText('3')).toBeTruthy();
    expect(within(tile('Échéances de la semaine')).getByText('5')).toBeTruthy();
    expect(within(tile('À enregistrer')).getByText('4')).toBeTruthy();
    expect(within(tile('Sans service')).getByText('6')).toBeTruthy();
    expect(screen.getByText('Vue du registre : tous les courriers de l’entité.')).toBeTruthy();
    expect(calls.find((c) => c.url.startsWith('/api/dashboard'))!.url).toContain('entity_id=1');
  });

  it('un agent ne voit ni la file « À enregistrer » ni les courriers sans service', async () => {
    dash = base('service');
    state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'agent', service_ids: [3] }] };
    render(wrap(<DashboardPage />));
    await screen.findByText('À traiter');
    expect(screen.queryByText('À enregistrer')).toBeNull();
    expect(screen.queryByText('Sans service')).toBeNull();
    expect(screen.getByText(/Vue de votre service/)).toBeTruthy();
    expect(href('À traiter')).toBe('/bannettes?entite=AC');
    expect(href('En retard')).toBe('/bannettes?entite=AC&retard=1');
  });

  it('chaque chiffre mène à la liste qui le détaille', async () => {
    render(wrap(<DashboardPage />));
    await screen.findByText('À traiter');
    expect(href('À traiter')).toBe('/registre?entite=AC');
    expect(href('En retard')).toBe('/registre?entite=AC&retard=1');
    expect(href('Échéances de la semaine')).toBe('/registre?entite=AC&tri=due&ordre=asc');
    expect(href('À enregistrer')).toBe('/a-enregistrer?entite=AC');
    expect(href('Sans service')).toBe('/bannettes?entite=AC&onglet=a_attribuer');
    expect(href('Mes tâches ouvertes')).toBe('/taches');
    expect(href('Mes tâches en retard')).toBe('/taches');
  });

  it('« En retard » passe au rouge quand il y en a, pas à zéro', async () => {
    render(wrap(<DashboardPage />));
    await screen.findByText('À traiter');
    const val = (title: string) => tile(title).querySelector('.ant-statistic-content') as HTMLElement;
    expect(val('En retard').style.color).not.toBe('');
    expect(val('À traiter').style.color).toBe('');
    expect(val('Mes tâches en retard').style.color).toBe('');
  });

  it('les listes : en retard avec son étiquette, échéances de la semaine, derniers courriers ; un pli garde son objet fixe', async () => {
    render(wrap(<DashboardPage />));
    await screen.findByText('Courriers en retard (les plus anciens d’abord)');
    expect(screen.getByText('AC-2026-000001')).toBeTruthy();
    expect(screen.getAllByText('En retard').length).toBeGreaterThan(1);
    expect(screen.getByText('AC-2026-000002')).toBeTruthy();
    expect(screen.getByText('Échéances des 7 prochains jours')).toBeTruthy();
    expect(screen.getByText('Derniers courriers')).toBeTruthy();
    expect(screen.getByText('AC-2026-000004')).toBeTruthy();
    expect(screen.getAllByText('Pli confidentiel remis fermé').length).toBeGreaterThan(0);
  });

  it('des listes vides se disent « Aucun courrier. »', async () => {
    dash = { ...base('registre'), late: [], due_week: [], recent: [] };
    render(wrap(<DashboardPage />));
    await screen.findByText('À traiter');
    expect(screen.getAllByText('Aucun courrier.')).toHaveLength(3);
  });

  it('un clic sur une ligne ouvre la fiche du courrier', async () => {
    render(wrap(<DashboardPage />));
    fireEvent.click(await screen.findByText('AC-2026-000001'));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/mails/1')).toBe(true));
  });

  it('deux entités : la liste « Entité active » de l’en-tête choisit celle du tableau, qui se recharge (E3)', async () => {
    state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'secretariat', service_ids: [] }, { entity_id: 2, entity_code: 'CPAS', role: 'agent', service_ids: [4] }] };
    window.localStorage.clear();
    render(wrap(<><HeaderEntity /><DashboardPage /></>));
    await screen.findByText('À traiter');
    expect(screen.queryByRole('radio', { name: /CPAS/ })).toBeNull();
    const select = await screen.findByRole('combobox', { name: 'Entité active' });
    fireEvent.mouseDown(select);
    fireEvent.click(await screen.findByTitle('CPAS · CPAS'));
    await waitFor(() => expect(calls.some((c) => c.url.startsWith('/api/dashboard') && c.url.includes('entity_id=2'))).toBe(true));
    expect(screen.getByTestId('where').textContent).toContain('entite=CPAS');
    expect(window.localStorage.getItem('courrier.entite')).toBe('CPAS');
  });

  it('entité retenue : sans paramètre dans l’adresse, l’écran reprend l’entité choisie la dernière fois', async () => {
    state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'secretariat', service_ids: [] }, { entity_id: 2, entity_code: 'CPAS', role: 'agent', service_ids: [4] }] };
    window.localStorage.setItem('courrier.entite', 'CPAS');
    render(wrap(<DashboardPage />));
    await waitFor(() => expect(calls.some((c) => c.url.startsWith('/api/dashboard') && c.url.includes('entity_id=2'))).toBe(true));
    window.localStorage.clear();
  });

  it('une seule entité : la liste de l’en-tête n’est pas affichée', async () => {
    render(wrap(<><HeaderEntity /><DashboardPage /></>));
    await screen.findByText('À traiter');
    expect(screen.queryByRole('combobox', { name: 'Entité active' })).toBeNull();
  });

  it('un refus du serveur s’affiche et ne montre aucun chiffre', async () => {
    failDash = true;
    render(wrap(<DashboardPage />));
    expect(await screen.findByText('Accès refusé.')).toBeTruthy();
    expect(screen.queryByText('À traiter')).toBeNull();
  });

  it('en néerlandais, les titres et les cases sont traduits', async () => {
    render(wrap(<DashboardPage />, '/tableau-de-bord', 'nl'));
    expect(await screen.findByText('Te behandelen')).toBeTruthy();
    expect(screen.getByText('Te laat', { selector: '.ant-statistic-title' })).toBeTruthy();
    expect(screen.getByText('Vervaldatums van de week')).toBeTruthy();
    expect(screen.getByText('Laatste brieven')).toBeTruthy();
  });
});
