/**
 * Suppléances à l'écran, version 0.6.0 (CDC CE-003) : ce que chaque rôle voit ET ne voit pas ; la règle de la période ; le bandeau du
 * suppléant ; l'historique d'un courrier. Réponses fictives à la forme exacte de celles du serveur (suppleances.test.js).
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import dayjs from 'dayjs';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';

const state = vi.hoisted(() => ({ user: { id: 7, email: 'a@exemple.test', first_name: 'Agnès', last_name: 'Fictive', role: 'agent', ui_mode: 'complet',
  entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'agent', service_ids: [3] }], substituting: [] } as Record<string, unknown>, isAdmin: false }));
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: state.user, loading: false, isAdmin: state.isAdmin, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import SubstitutionsPage from '../pages/SubstitutionsPage';
import SubstitutionBanner from '../components/SubstitutionBanner';
import TraitementCard from '../components/TraitementCard';

const calls: { method: string; url: string; body?: Record<string, unknown> }[] = [];
let rows: Record<string, unknown>[] = [];
let failPost = false;
const L = (d: string) => dayjs(d).format('L');
const row = (extra: Record<string, unknown> = {}) => ({
  id: 1, entity_id: 1, entity_code: 'AC', absent_id: 7, absent_first_name: 'Agnès', absent_last_name: 'Fictive', substitute_id: 8, substitute_first_name: 'Bruno', substitute_last_name: 'Fictif',
  starts_on: '2026-11-20', ends_on: '2026-12-01', cancelled_at: null, status: 'en_cours', can_cancel: true, ...extra,
});

beforeEach(() => {
  calls.length = 0;
  failPost = false;
  rows = [];
  state.isAdmin = false;
  state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'agent', service_ids: [3] }], substituting: [] };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined });
    const reply = (data: unknown, extra: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, ...extra }) });
    if (url.startsWith('/api/entities')) return reply([{ id: 1, code: 'AC', name_fr: 'Administration communale', name_nl: 'Gemeentebestuur', is_active: 1 }], { pagination: { total: 1, limit: 50, offset: 0 } });
    if (url.startsWith('/api/substitutions/candidates')) return reply([{ id: 7, first_name: 'Agnès', last_name: 'Fictive' }, { id: 8, first_name: 'Bruno', last_name: 'Fictif' }, { id: 9, first_name: 'Chloé', last_name: 'Fictive' }]);
    if (url.startsWith('/api/substitutions') && method === 'POST') return failPost ? { ok: false, status: 409, statusText: 'No', json: async () => ({ error: true, code: 'SUBSTITUTION_OVERLAP', message: 'Cette personne remplace déjà la même personne sur cette période.' }) } : reply({ id: 2 });
    if (url.startsWith('/api/substitutions') && method === 'DELETE') return reply({ id: 1, status: 'annulee' });
    if (url.startsWith('/api/substitutions')) return reply(rows);
    return reply([], { pagination: { total: 0, limit: 20, offset: 0 } });
  }));
});

const wrap = (ui: React.ReactElement, lang: 'fr' | 'nl' = 'fr') => (
  <SettingsProvider value={{ settings: FALLBACK_SETTINGS, reload: async () => {} }}><I18nProvider defaultLang={lang}><MemoryRouter>{ui}</MemoryRouter></I18nProvider></SettingsProvider>
);
const settle = () => new Promise((r) => setTimeout(r, 200));
const bodyOf = (method: string) => calls.find((c) => c.method === method && c.url.startsWith('/api/substitutions'))?.body;
/** Choisit une option dans le menu qui appartient au champ cliqué (lien aria-controls), jamais dans un menu voisin encore présent dans la page. */
const pick = async (input: HTMLElement, title: string) => {
  fireEvent.mouseDown(input);
  const hit = await waitFor(() => {
    const id = input.getAttribute('aria-controls') || input.getAttribute('aria-owns');
    const menu = id ? document.getElementById(id)?.closest('.ant-select-dropdown') : null;
    if (!menu) throw new Error('menu du champ introuvable');
    const el = [...menu.querySelectorAll('.ant-select-item-option')].find((e) => e.getAttribute('title') === title);
    if (!el) throw new Error(`option « ${title} » introuvable`);
    return el;
  });
  fireEvent.click(hit);
};
const typeDate = (label: string, value: string) => {
  const input = screen.getByLabelText(label);
  fireEvent.mouseDown(input); fireEvent.change(input, { target: { value } }); fireEvent.keyDown(input, { key: 'Enter' });
};
const typeRange = (from: string, to: string) => { typeDate('Premier jour de la suppléance', from); typeDate('Dernier jour de la suppléance', to); };

describe('page des suppléances', () => {
  it('les miennes : absent, suppléant, période et état se lisent ; « Moi » désigne la personne connectée', async () => {
    rows = [row(), row({ id: 2, absent_id: 9, absent_first_name: 'Chloé', absent_last_name: 'Fictive', substitute_id: 7, substitute_first_name: 'Agnès', substitute_last_name: 'Fictive', status: 'a_venir', can_cancel: false })];
    render(wrap(<SubstitutionsPage />));
    expect(await screen.findByText('Bruno Fictif')).toBeTruthy();
    expect(screen.getByText('Chloé Fictive')).toBeTruthy();
    expect(screen.getAllByText('Moi').length).toBe(2);
    expect(screen.getAllByText(`${L('2026-11-20')} → ${L('2026-12-01')}`)).toHaveLength(2);
    expect(screen.getByText('En cours')).toBeTruthy();
    expect(screen.getByText('À venir')).toBeTruthy();
    expect(calls.find((c) => c.url.startsWith('/api/substitutions?'))!.url).toContain('scope=mine');
  });

  it('« Annuler la suppléance » n’est proposé que quand le serveur l’autorise, et demande confirmation', async () => {
    rows = [row(), row({ id: 2, can_cancel: false, status: 'passee' })];
    render(wrap(<SubstitutionsPage />));
    await waitFor(() => expect(screen.getAllByText('Bruno Fictif')).toHaveLength(2));
    expect(screen.getAllByRole('button', { name: 'Annuler la suppléance' })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Annuler la suppléance' }));
    await settle();
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    fireEvent.click(screen.getAllByRole('button', { name: 'Annuler la suppléance' }).slice(-1)[0]);
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE' && c.url === '/api/substitutions/1')).toBe(true));
  });

  it('un agent ne voit ni le choix de la personne absente ni la vue de toute l’entité', async () => {
    render(wrap(<SubstitutionsPage />));
    await screen.findByText('Nouvelle suppléance');
    expect(screen.queryByLabelText('Personne absente')).toBeNull();
    expect(screen.queryByText('Toute l’entité')).toBeNull();
  });

  it('une suppléance part avec le suppléant et la période ; moi-même n’est pas proposé comme suppléant', async () => {
    render(wrap(<SubstitutionsPage />));
    await waitFor(() => expect(calls.some((c) => c.url.startsWith('/api/substitutions/candidates'))).toBe(true));
    fireEvent.mouseDown(screen.getByLabelText('Suppléant'));
    await waitFor(() => expect(document.querySelectorAll('.ant-select-item-option').length).toBe(2));
    expect([...document.querySelectorAll('.ant-select-item-option')].map((e) => e.getAttribute('title'))).toEqual(['Bruno Fictif', 'Chloé Fictive']);
    fireEvent.click(document.querySelector('.ant-select-item-option') as Element);
    const from = dayjs().add(2, 'day'); const to = dayjs().add(6, 'day');
    typeRange(from.format('DD/MM/YYYY'), to.format('DD/MM/YYYY'));
    fireEvent.click(screen.getByRole('button', { name: 'Créer la suppléance' }));
    await waitFor(() => expect(bodyOf('POST')).toBeTruthy());
    expect(bodyOf('POST')).toEqual({ entity_id: 1, substitute_id: 8, starts_on: from.format('YYYY-MM-DD'), ends_on: to.format('YYYY-MM-DD') });
  });

  it('sans suppléant ni période, rien n’est envoyé', async () => {
    render(wrap(<SubstitutionsPage />));
    await screen.findByText('Nouvelle suppléance');
    fireEvent.click(screen.getByRole('button', { name: 'Créer la suppléance' }));
    await settle();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    expect(document.querySelectorAll('.ant-form-item-explain-error').length).toBeGreaterThan(0);
  });

  it('un refus du serveur s’affiche avec son message', async () => {
    failPost = true;
    render(wrap(<SubstitutionsPage />));
    await waitFor(() => expect(calls.some((c) => c.url.startsWith('/api/substitutions/candidates'))).toBe(true));
    await pick(screen.getByLabelText('Suppléant'), 'Bruno Fictif');
    typeRange(dayjs().add(2, 'day').format('DD/MM/YYYY'), dayjs().add(4, 'day').format('DD/MM/YYYY'));
    fireEvent.click(screen.getByRole('button', { name: 'Créer la suppléance' }));
    expect(await screen.findByText('Cette personne remplace déjà la même personne sur cette période.')).toBeTruthy();
  });

  it('le gestionnaire : il choisit la personne absente, voit toute l’entité, et sa demande part avec absent_id', async () => {
    state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'gestionnaire', service_ids: [] }] };
    render(wrap(<SubstitutionsPage />));
    await waitFor(() => expect(calls.some((c) => c.url.startsWith('/api/substitutions/candidates'))).toBe(true));
    fireEvent.click(screen.getByLabelText('Toute l’entité'));
    await waitFor(() => expect(calls.some((c) => c.url.includes('scope=entity'))).toBe(true));
    await pick(screen.getByLabelText('Personne absente'), 'Chloé Fictive');
    await pick(screen.getByLabelText('Suppléant'), 'Bruno Fictif');
    typeRange(dayjs().add(2, 'day').format('DD/MM/YYYY'), dayjs().add(4, 'day').format('DD/MM/YYYY'));
    fireEvent.click(screen.getByRole('button', { name: 'Créer la suppléance' }));
    await waitFor(() => expect(bodyOf('POST')).toBeTruthy());
    expect(bodyOf('POST')).toMatchObject({ absent_id: 9, substitute_id: 8 });
  });

  it('en néerlandais, les libellés sont traduits', async () => {
    render(wrap(<SubstitutionsPage />, 'nl'));
    expect(await screen.findByText('Nieuwe plaatsvervanging')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Plaatsvervanging aanmaken' })).toBeTruthy();
  });
});

describe('bandeau du suppléant', () => {
  it('rien sans suppléance en cours', () => {
    const { container } = render(wrap(<SubstitutionBanner />));
    expect(container.querySelector('.ant-alert')).toBeNull();
  });

  it('une ligne par suppléance en cours : qui, dans quelle entité, jusqu’à quand', () => {
    state.user = { ...state.user, substituting: [
      { id: 1, entity_id: 1, entity_code: 'AC', absent_id: 9, first_name: 'Chloé', last_name: 'Fictive', ends_on: '2026-12-01' },
      { id: 2, entity_id: 2, entity_code: 'CPAS', absent_id: 10, first_name: 'Denis', last_name: 'Fictif', ends_on: '2026-12-15' }] };
    render(wrap(<SubstitutionBanner />));
    expect(screen.getByText(`Vous remplacez Chloé Fictive (AC) jusqu’au ${L('2026-12-01')}`)).toBeTruthy();
    expect(screen.getByText(`Vous remplacez Denis Fictif (CPAS) jusqu’au ${L('2026-12-15')}`)).toBeTruthy();
  });
});

describe('historique', () => {
  it('une action en suppléance se lit : qui a agi, pour qui, et ce qu’il a fait', () => {
    const m = { id: 5, entity_id: 1, status: 'en_traitement', rights: {}, timeline: [
      { type: 'suppleance', id: 1, at: '2026-11-24 10:00:00', action: 'prise_en_charge', author_first_name: 'Bruno', author_last_name: 'Fictif', absent_first_name: 'Agnès', absent_last_name: 'Fictive' },
      { type: 'enregistrement', id: 5, at: '2026-11-20 10:00:00', author_first_name: 'Sec', author_last_name: 'Fictif' }] };
    render(wrap(<TraitementCard mail={m as never} onChanged={() => {}} />));
    expect(screen.getByText('Action en suppléance')).toBeTruthy();
    expect(screen.getByText(/en suppléance de Agnès Fictive : prise en charge/)).toBeTruthy();
    expect(screen.getByText(/par Bruno Fictif/)).toBeTruthy();
  });
});
