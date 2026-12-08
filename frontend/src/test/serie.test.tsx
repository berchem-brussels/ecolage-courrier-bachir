/**
 * Version 0.6.3 : document final d'un courrier sortant (CDC CE-103, E66) et envoi en série (CE-107, E89), à l'écran. Le cadre « Document
 * final » suit le droit annoncé par le serveur ; la page « Envoi en série » est réservée au registre, imprime la série (toute ou cochée), note
 * l'envoi par la poste des courriers cochés et imprime la liste de dépôt postal. Données fictives ; le serveur est simulé.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axe from 'axe-core';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';

const state = vi.hoisted(() => ({ user: { id: 7, email: 'a@exemple.test', first_name: 'Sec', last_name: 'Fictif', role: 'agent', ui_mode: 'complet',
  entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'secretariat', service_ids: [] }], substituting: [] } as Record<string, unknown> }));
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: state.user, loading: false, isAdmin: false, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import OutgoingBatchPage from '../pages/OutgoingBatchPage';
import OutgoingDrawer from '../components/OutgoingDrawer';

const calls: { method: string; url: string; body?: unknown }[] = [];
let detail: Record<string, unknown> = {};
let toPrint: Record<string, unknown>[] = [];
let posted: Record<string, unknown>[] = [];

const row = (id: number, extra: Record<string, unknown> = {}) => ({ id, number: `D-AC-2026-00000${id}`, status: 'valide', lang: 'fr', subject: 'Objet fictif', validated_at: '2026-12-08 09:00:00', sent_at: null,
  send_mode: null, tracking_number: null, recipient_kind: 'personne', recipient_name: 'Dupont', recipient_first_name: 'Marie', recipient_organisation: null, recipient_street: 'Rue Fictive 1',
  recipient_postal_code: '1082', recipient_city: 'Berchem-Sainte-Agathe', recipient_country: null, has_document: false, ...extra });
const full = (extra: Record<string, unknown> = {}, rights: Record<string, boolean> = {}) => ({
  id: 5, entity_id: 1, entity_code: 'AC', service_id: 3, service_name_fr: 'Service fictif', service_name_nl: null, number: 'D-AC-2026-000005', status: 'valide', in_reply_to: null, in_reply_to_number: null,
  recipient_contact_id: 9, recipient_kind: 'personne', recipient_name: 'Dupont', recipient_first_name: 'Marie', recipient_organisation: null, lang: 'fr', subject: 'Objet fictif', your_reference: null,
  author_id: 7, author_first_name: 'Sec', author_last_name: 'Fictif', sent_at: null, send_mode: null, tracking_number: null, return_reason: null, abandon_reason: null, created_at: '2026-12-08 08:00:00',
  updated_at: '2026-12-08 09:00:00', body: 'Texte fictif', signer: null, validation_required: false, document: null, documents_count: 0,
  timeline: [{ id: 1, type: 'validation', reason: null, at: '2026-12-08 09:00:00', author_first_name: 'Sec', author_last_name: 'Fictif' }],
  rights: { edit: false, submit: false, abandon: false, validate: false, return: false, send: true, pdf: true, document: true, ...rights }, ...extra });

beforeEach(() => {
  calls.length = 0;
  detail = full();
  toPrint = [row(1), row(2), row(3, { has_document: true })];
  posted = [row(4, { status: 'envoye', send_mode: 'recommande', tracking_number: 'RR000000001BE', sent_at: '2026-12-08 15:00:00' })];
  state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'secretariat', service_ids: [] }] };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body });
    const reply = (data: unknown, extra: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, ...extra }) });
    const pdf = (name: string) => ({ ok: true, status: 200, statusText: 'OK', headers: { get: () => `attachment; filename="${name}"` }, blob: async () => new Blob(['%PDF-']) });
    if (url.startsWith('/api/entities')) return reply([{ id: 1, code: 'AC', name_fr: 'Administration communale', name_nl: 'Gemeentebestuur', is_active: 1 }], { pagination: { total: 1, limit: 50, offset: 0 } });
    if (url.startsWith('/api/services')) return reply([{ id: 3, name_fr: 'Service fictif', name_nl: null }], { pagination: { total: 1, limit: 200, offset: 0 } });
    if (url.startsWith('/api/outgoing/batch/letters')) return pdf('serie-2026-12-08.pdf');
    if (url.startsWith('/api/outgoing/batch/deposit-list')) return pdf('depot-2026-12-08.pdf');
    if (url.startsWith('/api/outgoing/batch/send')) return reply({ sent: 2, numbers: [] });
    if (url.startsWith('/api/outgoing/batch')) return reply({ entity_id: 1, date: '2026-12-08', to_print: toPrint, posted });
    if (/\/api\/outgoing\/\d+\/document$/.test(url) && method === 'POST') {
      return reply(full({ document: { id: 1, original_name: 'Lettre signée.pdf', size_bytes: 1234, sha256: 'a'.repeat(64), created_at: '2026-12-08 10:00:00', created_by_first_name: 'Sec', created_by_last_name: 'Fictif' }, documents_count: 1 }));
    }
    if (/^\/api\/outgoing\/\d+$/.test(url)) return reply(detail);
    return reply([], { pagination: { total: 0, limit: 20, offset: 0 } });
  }));
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() }));
});

const wrap = (ui: React.ReactElement, at = '/sortant/serie', lang: 'fr' | 'nl' = 'fr') => (
  <SettingsProvider value={{ settings: FALLBACK_SETTINGS, reload: async () => {} }}><I18nProvider defaultLang={lang}><MemoryRouter initialEntries={[at]}>{ui}</MemoryRouter></I18nProvider></SettingsProvider>
);
const called = (method: string, re: RegExp) => calls.filter((c) => c.method === method && re.test(c.url));

describe('document final sur la fiche d’un courrier sortant', () => {
  it('sans document : le cadre le dit et propose le dépôt ; le PDF part au serveur et le document s’affiche avec son lien', async () => {
    render(wrap(<OutgoingDrawer target={5} entityId={1} onClose={() => {}} onChanged={() => {}} />));
    expect(await screen.findByText('Document final')).toBeTruthy();
    expect(screen.getByText('Aucun document final : c’est la lettre produite par l’application qui partira.')).toBeTruthy();
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input.getAttribute('accept')).toBe('.pdf,application/pdf');
    fireEvent.change(input, { target: { files: [new File(['%PDF-1.4'], 'Lettre signée.pdf', { type: 'application/pdf' })] } });
    await waitFor(() => expect(called('POST', /\/api\/outgoing\/5\/document$/)).toHaveLength(1));
    expect(called('POST', /\/document$/)[0].body).toBeInstanceOf(FormData);
    expect(await screen.findByText('Lettre signée.pdf')).toBeTruthy();
    const link = screen.getByRole('link', { name: /Ouvrir le document/ });
    expect(link.getAttribute('href')).toBe('/api/outgoing/5/document');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(screen.getByRole('button', { name: /Remplacer le document final/ })).toBeTruthy();
  });

  it('sans le droit et sans document : pas de cadre ; avec un document, le lien reste et le dépôt disparaît', async () => {
    detail = full({}, { document: false });
    const { unmount } = render(wrap(<OutgoingDrawer target={5} entityId={1} onClose={() => {}} onChanged={() => {}} />));
    await screen.findByText('Texte de la lettre');
    expect(screen.queryByText('Document final')).toBeNull();
    unmount();
    detail = full({ status: 'envoye', document: { id: 1, original_name: 'Signée.pdf', size_bytes: 10, sha256: 'b'.repeat(64), created_at: '2026-12-08 10:00:00', created_by_first_name: 'Sec', created_by_last_name: 'Fictif' }, documents_count: 3 }, { document: false, send: false });
    render(wrap(<OutgoingDrawer target={5} entityId={1} onClose={() => {}} onChanged={() => {}} />));
    expect(await screen.findByText('Signée.pdf')).toBeTruthy();
    expect(screen.getByText(/2 dépôts précédents conservés/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Déposer le document final|Remplacer le document final/ })).toBeNull();
  });
});

describe('envoi en série', () => {
  it('la série du jour : à poster avec adresse et document à imprimer ; postés avec mode et suivi', async () => {
    render(wrap(<OutgoingBatchPage />));
    expect(await screen.findByText('D-AC-2026-000001')).toBeTruthy();
    expect(called('GET', /^\/api\/outgoing\/batch\?entity_id=1$/)).toHaveLength(1);
    const cards = screen.getAllByText(/À imprimer et poster|Postés ce jour/).map((e) => e.closest('.ant-card') as HTMLElement);
    expect(within(cards[0]).getAllByText('Rue Fictive 1, 1082 Berchem-Sainte-Agathe')).toHaveLength(3);
    expect(within(cards[0]).getAllByText('Lettre (dans le PDF de la série)')).toHaveLength(2);
    expect(within(cards[0]).getByText('Document final, à imprimer depuis son lien')).toBeTruthy();
    expect(within(cards[0]).getByRole('link', { name: /Ouvrir le document/ }).getAttribute('href')).toBe('/api/outgoing/3/document');
    expect(within(cards[1]).getByText('Recommandé')).toBeTruthy();
    expect(within(cards[1]).getByText('RR000000001BE')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Envoyés par la poste/ }).hasAttribute('disabled')).toBe(true);
  });

  it('imprimer : toute la série sans coche, la sélection avec des coches ; la liste de dépôt dans la langue de l’écran', async () => {
    render(wrap(<OutgoingBatchPage />, '/sortant/serie', 'nl'));
    await screen.findByText('D-AC-2026-000001');
    fireEvent.click(screen.getByRole('button', { name: /Brieven afdrukken/ }));
    await waitFor(() => expect(called('GET', /\/batch\/letters/)).toHaveLength(1));
    expect(called('GET', /\/batch\/letters/)[0].url).toBe('/api/outgoing/batch/letters?entity_id=1&date=2026-12-08');
    fireEvent.click(screen.getByRole('checkbox', { name: 'D-AC-2026-000002 aangevinkt' }));
    fireEvent.click(screen.getByRole('button', { name: /Brieven afdrukken/ }));
    await waitFor(() => expect(called('GET', /\/batch\/letters/)).toHaveLength(2));
    expect(called('GET', /\/batch\/letters/)[1].url).toBe('/api/outgoing/batch/letters?entity_id=1&date=2026-12-08&ids=2');
    fireEvent.click(screen.getByRole('button', { name: /Lijst van postafgifte/ }));
    await waitFor(() => expect(called('GET', /\/batch\/deposit-list/)).toHaveLength(1));
    expect(called('GET', /\/batch\/deposit-list/)[0].url).toBe('/api/outgoing/batch/deposit-list?entity_id=1&date=2026-12-08&lang=nl');
  });

  it('« envoyés par la poste » : seulement les courriers cochés, après confirmation ; la série se recharge', async () => {
    render(wrap(<OutgoingBatchPage />));
    await screen.findByText('D-AC-2026-000001');
    fireEvent.click(screen.getByRole('checkbox', { name: 'D-AC-2026-000001 cochés' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'D-AC-2026-000002 cochés' }));
    fireEvent.click(screen.getByRole('button', { name: /Envoyés par la poste \(2\)/ }));
    expect(called('POST', /\/batch\/send/)).toHaveLength(0);
    const pop = await screen.findByRole('tooltip');
    fireEvent.click(within(pop).getByRole('button', { name: 'Envoyés par la poste' }));
    await waitFor(() => expect(called('POST', /\/batch\/send/)).toHaveLength(1));
    expect(called('POST', /\/batch\/send/)[0].body).toEqual({ entity_id: 1, ids: [1, 2] });
    await waitFor(() => expect(called('GET', /^\/api\/outgoing\/batch\?/)).toHaveLength(2));
  });

  it('le jour se choisit et reste dans l’adresse ; rien à imprimer : boutons grisés et listes vides qui le disent', async () => {
    toPrint = []; posted = [];
    render(wrap(<OutgoingBatchPage />, '/sortant/serie?jour=2026-12-01'));
    expect(await screen.findByText('Aucun courrier validé n’attend d’être posté.')).toBeTruthy();
    expect(screen.getByText('Aucun courrier posté ce jour.')).toBeTruthy();
    expect(called('GET', /^\/api\/outgoing\/batch\?/)[0].url).toBe('/api/outgoing/batch?entity_id=1&date=2026-12-01');
    expect(screen.getByRole('button', { name: /Imprimer les lettres/ }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: /Liste de dépôt postal/ }).hasAttribute('disabled')).toBe(true);
  });

  it('un agent sans rôle de registre : la page le dit et n’appelle pas la série', async () => {
    state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'agent', service_ids: [3] }] };
    render(wrap(<OutgoingBatchPage />));
    expect(await screen.findByText('L’envoi en série est réservé au secrétariat et au gestionnaire du registre d’une entité.')).toBeTruthy();
    expect(called('GET', /\/batch/)).toHaveLength(0);
  });

  for (const lang of ['fr', 'nl'] as const) {
    it(`la page (${lang}) passe l’audit axe-core`, async () => {
      const { container } = render(wrap(<OutgoingBatchPage />, '/sortant/serie', lang));
      await screen.findByText('D-AC-2026-000001');
      const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });
  }
});
