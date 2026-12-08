/**
 * Filtres, tri, recherche globale, export et impression du courrier entrant, version A (CDC CE-121, CE-122, CE-127, CR-023) :
 * ce que la personne voit et ce que l'écran demande au serveur. Réponses fictives à la forme exacte de celles du serveur
 * (listes.test.js). Le serveur recontrôle tous les droits ; l'écran ne fait que transmettre filtres, tri et choix d'export.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';

const state = vi.hoisted(() => ({ user: { id: 7, email: 'sec@exemple.test', first_name: 'Sec', last_name: 'Fictif', role: 'agent', ui_mode: 'complet',
  entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'secretariat', service_ids: [] }] } as Record<string, unknown>, isAdmin: false }));
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: state.user, loading: false, isAdmin: state.isAdmin, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import RegisterPage from '../pages/RegisterPage';
import BannettesPage from '../pages/BannettesPage';
import SearchPage from '../pages/SearchPage';
import PrintableList from '../components/PrintableList';
import { applySort, filtersFromParams, sortFromParams, sorterProps, fetchAll } from '../listQuery';

const mail = (id: number, extra: Record<string, unknown> = {}) => ({
  id, entity_id: 1, entity_code: 'AC', number: `AC-2026-00000${id}`, year: 2026, seq: id, received_date: '2026-11-0' + id, registered_at: '2026-11-0' + id + ' 10:00:00', channel: 'courrier',
  sender_contact_id: 3, sender_kind: 'personne', sender_name: 'Exemple', sender_first_name: 'Marie', sender_organisation: null, subject: `Objet ${id}`, type_label_fr: 'Demande', type_label_nl: 'Aanvraag',
  urgency: 'normale', status: 'enregistre', confidentiality: 'normal', files_count: 0, created_by_first_name: 'Sec', created_by_last_name: 'Fictif', ...extra,
});
const rows = [mail(2), mail(1, { confidentiality: 'confidentiel', subject: 'Secret écrit' })];

const calls: { method: string; url: string }[] = [];
let exportReply: 'ok' | 'toolarge' = 'ok';
const urlOf = (c: { url: string }) => new URL(c.url, 'http://x');

beforeEach(() => {
  calls.length = 0;
  exportReply = 'ok';
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string }) => {
    calls.push({ method: init?.method || 'GET', url });
    const reply = (data: unknown, extra: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, ...extra }) });
    if (url.startsWith('/api/entities')) return reply([{ id: 1, code: 'AC', name_fr: 'Administration communale', name_nl: 'Gemeentebestuur', is_active: 1 }], { pagination: { total: 1, limit: 50, offset: 0 } });
    if (url.startsWith('/api/mails/export')) {
      if (exportReply === 'toolarge') return { ok: false, status: 413, statusText: 'Too Large', json: async () => ({ code: 'EXPORT_TOO_LARGE', message: 'Trop de lignes pour un export : affinez les filtres.' }) };
      return { ok: true, status: 200, statusText: 'OK', headers: { get: () => 'attachment; filename="registre-2026-11-24.csv"' }, blob: async () => new Blob(['x']) };
    }
    if (url.startsWith('/api/mails/counts')) return reply({ a_attribuer: 1, mon_service: 1, moi: 0, en_copie: 0, clos: 0 });
    if (/^\/api\/mails\/\d+$/.test(url)) return reply({ ...mail(2), pieces: [], timeline: [], designees: [], rights: {} });
    if (url.startsWith('/api/mails')) return reply(rows, { pagination: { total: 2, limit: 20, offset: 0 } });
    if (url.startsWith('/api/search')) return reply([{ id: 2, number: 'AC-2026-000002', entity_code: 'AC', received_date: '2026-11-02', subject: 'Objet 2', status: 'enregistre', confidentiality: 'normal', sender_kind: 'personne', sender_name: 'Exemple', sender_first_name: 'Marie', sender_organisation: null },
      { id: 1, number: 'AC-2026-000001', entity_code: 'CPAS', received_date: '2026-11-01', subject: 'Pli confidentiel remis fermé', status: 'annule', confidentiality: 'confidentiel', sender_kind: 'personne', sender_name: 'Autre', sender_first_name: null, sender_organisation: null }]);
    if (url.startsWith('/api/mail-types')) return reply([{ id: 4, label_fr: 'Facture', label_nl: 'Factuur' }, { id: 5, label_fr: 'Plainte', label_nl: null }]);
    if (url.startsWith('/api/services')) return reply([{ id: 8, name_fr: 'Service A', name_nl: 'Dienst A' }]);
    return reply({});
  }));
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() }));
});

function Where() { const l = useLocation(); return <div data-testid="where">{l.pathname}{l.search}</div>; }
const wrap = (ui: React.ReactElement, at = '/', lang: 'fr' | 'nl' = 'fr') => (
  <SettingsProvider value={{ settings: FALLBACK_SETTINGS, reload: async () => {} }}>
    <I18nProvider defaultLang={lang}><MemoryRouter initialEntries={[at]}>{ui}<Where /></MemoryRouter></I18nProvider>
  </SettingsProvider>
);
const settle = () => new Promise((r) => setTimeout(r, 200));
const lastList = () => urlOf([...calls].reverse().find((c) => c.url.startsWith('/api/mails?'))!);
const where = () => screen.getByTestId('where').textContent;

describe('adresse ⇄ API (listQuery)', () => {
  it('les filtres de l’adresse prennent les noms de l’API ; un tri inconnu est ignoré ; le numéro descend par défaut', () => {
    const p = new URLSearchParams('du=2026-01-01&type=4&urgence=urgente&niveau=restreint&inconnu=1&tri=password&ordre=asc');
    expect(filtersFromParams(p)).toEqual({ date_from: '2026-01-01', type_id: '4', urgency: 'urgente', confidentiality: 'restreint' });
    expect(sortFromParams(p)).toEqual({});
    expect(sortFromParams(new URLSearchParams('tri=subject&ordre=asc'))).toEqual({ sort: 'subject', order: 'asc' });
    expect(sortFromParams(new URLSearchParams('tri=subject'))).toEqual({ sort: 'subject', order: 'desc' });
    expect(sorterProps('number', new URLSearchParams()).sortOrder).toBe('descend');
    expect(sorterProps('subject', new URLSearchParams()).sortOrder).toBeNull();
    expect(sorterProps('subject', new URLSearchParams('tri=subject&ordre=asc')).sortOrder).toBe('ascend');
  });

  it('applySort écrit tri et ordre, revient à la première page, et annule le tri quand antd le retire', () => {
    const p = new URLSearchParams('page=3&q=x');
    expect(applySort(p, { columnKey: 'sender', order: 'ascend' } as never).toString()).toBe('q=x&tri=sender&ordre=asc');
    expect(applySort(new URLSearchParams('tri=sender&ordre=asc&page=2'), { columnKey: 'sender', order: undefined } as never).toString()).toBe('');
  });

  it('fetchAll lit par pages de 200 jusqu’au total et respecte le plafond', async () => {
    const page = vi.fn(async (offset: number) => ({ data: Array.from({ length: 200 }, (_, i) => offset + i), pagination: { total: 450 } }));
    expect((await fetchAll(page)).length).toBe(600);
    expect(page).toHaveBeenCalledTimes(3);
    expect((await fetchAll(vi.fn(async () => ({ data: [1], pagination: { total: 99999 } })), 400)).length).toBe(2);
  });
});

describe('registre : filtres et tri', () => {
  it('sans filtre ni tri, la liste est demandée comme avant ; le panneau des filtres est replié et ne charge rien', async () => {
    render(wrap(<RegisterPage />, '/registre'));
    await waitFor(() => expect(screen.getByText('AC-2026-000002')).toBeTruthy());
    const u = lastList();
    expect(u.searchParams.has('sort') || u.searchParams.has('urgency') || u.searchParams.has('date_from')).toBe(false);
    expect(screen.getByRole('button', { name: /Filtres/ }).getAttribute('aria-expanded')).toBe('false');
    expect(calls.some((c) => c.url.startsWith('/api/mail-types'))).toBe(false);
  });

  it('un filtre d’urgence est envoyé au serveur, gardé dans l’adresse, compté, puis réinitialisé', async () => {
    render(wrap(<RegisterPage />, '/registre'));
    await waitFor(() => expect(screen.getByText('AC-2026-000002')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Filtres/ }));
    await waitFor(() => expect(calls.some((c) => c.url.startsWith('/api/mail-types'))).toBe(true));
    const group = screen.getByRole('group', { name: 'Filtres' });
    fireEvent.click(within(group).getByLabelText('Urgent'));
    await waitFor(() => expect(lastList().searchParams.get('urgency')).toBe('urgente'));
    expect(where()).toContain('urgence=urgente');
    expect(document.querySelector('.ant-badge-count')?.textContent).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser les filtres' }));
    await waitFor(() => expect(lastList().searchParams.has('urgency')).toBe(false));
    expect(where()).not.toContain('urgence');
  });

  it('les listes de types et de services du panneau viennent de l’entité choisie', async () => {
    render(wrap(<RegisterPage />, '/registre'));
    await waitFor(() => expect(screen.getByText('AC-2026-000002')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Filtres/ }));
    await waitFor(() => expect(calls.some((c) => c.url.startsWith('/api/services'))).toBe(true));
    expect(calls.find((c) => c.url.startsWith('/api/mail-types'))!.url).toContain('entity_id=1');
    expect(calls.find((c) => c.url.startsWith('/api/services'))!.url).toContain('entity_id=1');
  });

  it('un filtre présent dans l’adresse ouvre le panneau et part au serveur dès le départ', async () => {
    render(wrap(<RegisterPage />, '/registre?niveau=restreint&du=2026-10-01'));
    await waitFor(() => expect(lastList().searchParams.get('confidentiality')).toBe('restreint'));
    expect(lastList().searchParams.get('date_from')).toBe('2026-10-01');
    expect(screen.getByRole('group', { name: 'Filtres' })).toBeTruthy();
  });

  it('un clic sur l’en-tête « Objet » trie par objet puis dans l’autre sens ; l’adresse garde le tri', async () => {
    render(wrap(<RegisterPage />, '/registre'));
    await waitFor(() => expect(screen.getByText('AC-2026-000002')).toBeTruthy());
    const head = () => screen.getAllByText('Objet').find((e) => e.closest('th'))!;
    fireEvent.click(head());
    await waitFor(() => expect(lastList().searchParams.get('sort')).toBe('subject'));
    expect(lastList().searchParams.get('order')).toBe('asc');
    expect(where()).toContain('tri=subject');
    fireEvent.click(head());
    await waitFor(() => expect(lastList().searchParams.get('order')).toBe('desc'));
  });

  it('un tri présent dans l’adresse est appliqué dès le départ', async () => {
    render(wrap(<RegisterPage />, '/registre?tri=sender&ordre=asc'));
    await waitFor(() => expect(lastList().searchParams.get('sort')).toBe('sender'));
    expect(lastList().searchParams.get('order')).toBe('asc');
  });

  it('le pli confidentiel garde son objet fixe dans la liste, jamais l’objet écrit', async () => {
    render(wrap(<RegisterPage />, '/registre'));
    await waitFor(() => expect(screen.getByText('AC-2026-000002')).toBeTruthy());
    expect(screen.getByText('Pli confidentiel remis fermé')).toBeTruthy();
    expect(screen.queryByText('Secret écrit')).toBeNull();
  });
});

describe('export et impression', () => {
  const menu = async (label: string) => {
    fireEvent.click(screen.getByRole('button', { name: /Exporter/ }));
    fireEvent.click(await screen.findByText(label));
  };

  it('Excel et CSV : le serveur reçoit les filtres, le tri et le format ; le fichier est proposé au téléchargement', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(wrap(<RegisterPage />, '/registre?urgence=urgente&tri=subject&ordre=asc&annee=toutes'));
    await waitFor(() => expect(screen.getByText('AC-2026-000002')).toBeTruthy());
    await menu('CSV (.csv)');
    await waitFor(() => expect(calls.some((c) => c.url.startsWith('/api/mails/export'))).toBe(true));
    const u = urlOf(calls.find((c) => c.url.startsWith('/api/mails/export'))!);
    expect(u.searchParams.get('format')).toBe('csv');
    expect(u.searchParams.get('urgency')).toBe('urgente');
    expect(u.searchParams.get('sort')).toBe('subject');
    expect(u.searchParams.get('entity_id')).toBe('1');
    expect(u.searchParams.has('limit') || u.searchParams.has('offset') || u.searchParams.has('page')).toBe(false);
    await waitFor(() => expect(click).toHaveBeenCalled());
    await menu('Excel (.xlsx)');
    await waitFor(() => expect(calls.filter((c) => c.url.startsWith('/api/mails/export')).length).toBe(2));
    expect(urlOf(calls.filter((c) => c.url.startsWith('/api/mails/export'))[1]).searchParams.get('format')).toBe('xlsx');
    click.mockRestore();
  });

  it('une bannette s’exporte avec son nom de bannette, pas avec le registre', async () => {
    state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'agent', service_ids: [3] }] };
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(wrap(<BannettesPage />, '/bannettes?onglet=moi'));
    await waitFor(() => expect(screen.getByText('AC-2026-000002')).toBeTruthy());
    await menu('CSV (.csv)');
    await waitFor(() => expect(calls.some((c) => c.url.startsWith('/api/mails/export'))).toBe(true));
    expect(urlOf(calls.find((c) => c.url.startsWith('/api/mails/export'))!).searchParams.get('box')).toBe('moi');
    state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'secretariat', service_ids: [] }] };
  });

  it('un refus du serveur (trop de lignes) s’affiche avec son message, sans fichier', async () => {
    exportReply = 'toolarge';
    render(wrap(<RegisterPage />, '/registre'));
    await waitFor(() => expect(screen.getByText('AC-2026-000002')).toBeTruthy());
    await menu('CSV (.csv)');
    expect(await screen.findByText('Trop de lignes pour un export : affinez les filtres.')).toBeTruthy();
  });

  it('l’impression charge toute la liste filtrée par pages de 200 puis affiche la liste imprimable seule', async () => {
    const print = vi.fn();
    vi.stubGlobal('print', print);
    render(wrap(<RegisterPage />, '/registre?urgence=urgente'));
    await waitFor(() => expect(screen.getByText('AC-2026-000002')).toBeTruthy());
    await menu('Imprimer la liste');
    await waitFor(() => expect(document.querySelector('.print-only')).toBeTruthy());
    const big = calls.filter((c) => c.url.startsWith('/api/mails?') && urlOf(c).searchParams.get('limit') === '200');
    expect(big.length).toBe(1);
    expect(urlOf(big[0]).searchParams.get('urgency')).toBe('urgente');
    await waitFor(() => expect(print).toHaveBeenCalled());
    const printed = document.querySelector('.print-only')!;
    expect(printed.textContent).toContain('Pli confidentiel remis fermé');
    expect(printed.textContent).not.toContain('Secret écrit');
    expect(printed.textContent).toContain('Filtres actifs');
    expect(document.querySelector('.no-print')).toBeTruthy();
  });

  it('la liste imprimable donne son pied : date, personne et nombre de lignes', () => {
    render(wrap(<PrintableList rows={rows as never} title="Registre" filters={[]} />));
    expect(screen.getByText(/Imprimé le/).textContent).toMatch(/Sec Fictif · 2$/);
    expect(screen.queryByText(/Filtres actifs/)).toBeNull();
  });
});

describe('recherche globale', () => {
  it('les résultats montrent entité, cadenas et statut ; un pli garde son objet fixe ; un clic ouvre la fiche', async () => {
    render(wrap(<SearchPage />, '/recherche?q=Objet'));
    await waitFor(() => expect(screen.getByText('AC-2026-000002')).toBeTruthy());
    expect(calls.find((c) => c.url.startsWith('/api/search'))!.url).toContain('q=Objet');
    expect(screen.getByText('CPAS')).toBeTruthy();
    expect(screen.getAllByText('Confidentiel').length).toBeGreaterThan(0);
    expect(screen.getByText('Pli confidentiel remis fermé')).toBeTruthy();
    expect(screen.getByText('Annulé')).toBeTruthy();
    fireEvent.click(screen.getByText('AC-2026-000002'));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/mails/2')).toBe(true));
  });

  it('sans mot, un message explique ; aucun appel au serveur', async () => {
    render(wrap(<SearchPage />, '/recherche'));
    expect(screen.getByText(/Tapez un numéro/)).toBeTruthy();
    await settle();
    expect(calls.some((c) => c.url.startsWith('/api/search'))).toBe(false);
  });

  it('en néerlandais, le titre et les colonnes sont traduits', async () => {
    render(wrap(<SearchPage />, '/recherche?q=Objet', 'nl'));
    await waitFor(() => expect(screen.getByText('AC-2026-000002')).toBeTruthy());
    expect(screen.getByText(/Zoekresultaten/)).toBeTruthy();
    expect(screen.getAllByText('Entiteit').length).toBeGreaterThan(0);
  });
});
