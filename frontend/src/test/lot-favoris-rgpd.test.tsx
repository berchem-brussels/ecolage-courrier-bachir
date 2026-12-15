/**
 * Version 0.6.7 à l'écran : traitement en lot (CE-154), étoile et filtres enregistrés (CE-155), écran RGPD (CG-014). Le serveur est simulé ;
 * données fictives.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import axe from 'axe-core';
import { I18nProvider } from '../contexts/I18nContext';
import BatchBar from '../components/BatchBar';
import FavoriteStar from '../components/FavoriteStar';
import SavedFilters, { normalizeQuery } from '../components/SavedFilters';
import GdprPage from '../pages/GdprPage';

const calls: { method: string; url: string; body?: unknown }[] = [];
let gdpr: Record<string, unknown> = {};
let batchReply: Record<string, unknown> = {};
let filters: Record<string, unknown>[] = [];

beforeEach(() => {
  calls.length = 0;
  filters = [{ id: 4, screen: 'registre', name: 'Clos de décembre', query: 'statut=clos&du=2026-12-01' }];
  batchReply = { action: 'attribute', total: 3, done: 2, failed: 1, results: [{ id: 1, number: 'AC-2026-000001', ok: true }, { id: 2, number: 'AC-2026-000002', ok: false, code: 'REASON_REQUIRED' }, { id: 3, number: null, ok: false, code: 'FORBIDDEN' }] };
  gdpr = { register_fr: 'Registre fictif', register_nl: 'Fictief register', rights_fr: '', rights_nl: '', dpo_contact: 'dpo@exemple.test', aipd_status: 'en_cours', aipd_ref: '',
    retention: [{ id: 3, entity_code: 'AC', label_fr: 'Type fictif', label_nl: 'Fictief type', is_active: 1, retention_years: 10, retention_ref: 'Tableau fictif' }],
    recipients: [{ key: 'smtp', active: false, data: 'mail' }, { key: 'entra', active: true, data: 'account' }, { key: 'mcp', active: true, data: 'mcp' }], can_edit: true, anonymisations: [] };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body });
    const reply = (data: unknown, extra: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, ...extra }) });
    if (url.startsWith('/api/services')) return reply([{ id: 8, name_fr: 'Service fictif', name_nl: 'Fictieve dienst' }], { pagination: { total: 1, limit: 200, offset: 0 } });
    if (url.startsWith('/api/close-reasons')) return reply([{ id: 2, label_fr: 'Traité sans réponse', label_nl: 'Behandeld zonder antwoord' }], { pagination: { total: 1, limit: 200, offset: 0 } });
    if (url === '/api/mails/batch') return reply(batchReply);
    if (url.includes('/favorite')) return reply({ id: 5, favorite: (JSON.parse(String(init?.body)) as { favorite: boolean }).favorite });
    if (url.startsWith('/api/saved-filters') && method === 'GET') return reply(filters);
    if (url.startsWith('/api/saved-filters') && method === 'POST') return reply({ id: 9 });
    if (url === '/api/gdpr' && method === 'GET') return reply(gdpr);
    if (url.startsWith('/api/gdpr')) return reply(gdpr);
    return reply(null);
  }));
});

const Where = () => { const l = useLocation(); return <output data-testid="where">{l.search}</output>; };
const wrap = (node: React.ReactNode, at = '/') => render(<I18nProvider><MemoryRouter initialEntries={[at]}>{node}<Where /></MemoryRouter></I18nProvider>);

describe('0.6.7 : lot, favoris, filtres, RGPD', () => {
  it('lot : attribuer la sélection envoie les identifiants et le service ; le bilan donne la raison de chaque refus', async () => {
    const done = vi.fn();
    wrap(<BatchBar entityId={1} ids={[1, 2, 3]} actions={['attribute']} exportQuery={{ entity_id: 1 }} onDone={done} onClear={vi.fn()} />);
    expect(screen.getByText('3 courrier(s) sélectionné(s)')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Prendre en charge la sélection/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Attribuer la sélection/ }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.mouseDown(within(dialog).getByRole('combobox', { name: /Service traitant/ }));
    fireEvent.click(await screen.findByText('Service fictif'));
    fireEvent.change(within(dialog).getByRole('textbox', { name: /Motif/ }), { target: { value: 'Réorganisation fictive' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Attribuer la sélection' }));
    await waitFor(() => expect(calls.find((c) => c.url === '/api/mails/batch')?.body).toEqual({ action: 'attribute', ids: [1, 2, 3], service_id: 8, reason: 'Réorganisation fictive' }));
    expect(await screen.findByText(/AC-2026-000002 : il a déjà un service/)).toBeTruthy();
    expect(screen.getByText(/Courrier non visible : votre rôle ne permet pas/)).toBeTruthy();
    expect(done).toHaveBeenCalled();
  });

  it('lot : clore demande un motif de clôture ; sans sélection, la barre disparaît', async () => {
    const { rerender } = wrap(<BatchBar entityId={1} ids={[1]} actions={['take', 'close']} exportQuery={{}} onDone={vi.fn()} onClear={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Clore la sélection/ }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Clore la sélection' }));
    await waitFor(() => expect(within(dialog).getAllByText('Motif de clôture').length).toBeGreaterThan(1));
    expect(calls.some((c) => c.url === '/api/mails/batch')).toBe(false);
    rerender(<I18nProvider><MemoryRouter><BatchBar entityId={1} ids={[]} actions={['take']} exportQuery={{}} onDone={vi.fn()} onClear={vi.fn()} /></MemoryRouter></I18nProvider>);
    expect(screen.queryByText(/sélectionné/)).toBeNull();
  });

  it('étoile : un clic pose l’étoile sans propager le clic à la ligne', async () => {
    const row = vi.fn();
    const change = vi.fn();
    wrap(<div role="presentation" onClick={row} onKeyDown={row}><FavoriteStar id={5} value={false} onChange={change} /></div>);
    const b = screen.getByRole('button', { name: 'Ajouter aux favoris' });
    expect(b.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(b);
    await waitFor(() => expect(change).toHaveBeenCalledWith(true));
    expect(calls.find((c) => c.url === '/api/mails/5/favorite')?.body).toEqual({ favorite: true });
    expect(row).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Retirer des favoris' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('filtres enregistrés : choisir un filtre règle l’adresse ; enregistrer envoie la liste sans la page', async () => {
    expect(normalizeQuery('?page=2&b=1&a=2&courrier=4')).toBe('a=2&b=1');
    wrap(<SavedFilters screen="registre" />, '/registre?annee=toutes&page=3');
    const select = await screen.findByRole('combobox', { name: 'Filtres enregistrés' });
    fireEvent.mouseDown(select);
    fireEvent.click(await screen.findByText('Clos de décembre'));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('?statut=clos&du=2026-12-01'));
    expect(await screen.findByRole('button', { name: /Supprimer ce filtre Clos de décembre/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer ce filtre/ }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByRole('textbox', { name: /Nom du filtre/ }), { target: { value: 'Mon filtre fictif' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(calls.find((c) => c.method === 'POST' && c.url === '/api/saved-filters')?.body).toEqual({ screen: 'registre', name: 'Mon filtre fictif', query: 'statut=clos&du=2026-12-01' }));
  });

  it('écran RGPD : six onglets, durée modifiable, textes enregistrés ; lecture seule pour l’auditeur ; accessible', async () => {
    const { unmount } = wrap(<GdprPage />, '/rgpd');
    expect(await screen.findByRole('heading', { name: 'Protection des données (RGPD)' })).toBeTruthy();
    for (const tab of ['Conservation', 'Droits des personnes', 'Registre article 30', 'AIPD et DPO', 'Tiers destinataires', 'Journal et anonymisations']) expect(screen.getByRole('tab', { name: tab })).toBeTruthy();
    expect(screen.getByText(/ne sont pas encore appliquées/)).toBeTruthy();
    fireEvent.change(screen.getByRole('spinbutton', { name: /Durée en années pour Type fictif/ }), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(calls.find((c) => c.url === '/api/gdpr/retention/3')?.body).toEqual({ retention_years: 12, retention_ref: 'Tableau fictif' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Registre article 30' }));
    const fr = await screen.findByRole('textbox', { name: /Registre article 30 \(français\)/ });
    fireEvent.change(fr, { target: { value: 'Registre fictif modifié' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Enregistrer' }).find((b) => !b.hasAttribute('disabled') && b.closest('[role="tabpanel"]')?.getAttribute('aria-hidden') !== 'true') as HTMLElement);
    await waitFor(() => expect(calls.find((c) => c.method === 'PUT' && c.url === '/api/gdpr')?.body).toEqual({ register_fr: 'Registre fictif modifié', register_nl: 'Fictief register' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Tiers destinataires' }));
    expect(await screen.findByText('Microsoft Entra ID (connexion Microsoft 365)')).toBeTruthy();
    const r = await axe.run(document.body, { rules: { region: { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
    unmount();
    gdpr = { ...gdpr, can_edit: false };
    wrap(<GdprPage />, '/rgpd');
    expect(await screen.findByText('Lecture seule')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Enregistrer' })).toBeNull();
    expect(screen.getByText(/10 ans · Tableau fictif/)).toBeTruthy();
  });
});
