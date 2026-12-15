/**
 * Version 0.8.0 à l'écran : liens d'un courrier et liste du Collège (CE-066), import en trois temps (CI-020), API et connecteurs
 * (jeton et secret montrés une seule fois, CA-008, CI-024), consentement OAuth du connecteur MCP et assistants connectés.
 * Le serveur est simulé ; données fictives.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axe from 'axe-core';
import { I18nProvider } from '../contexts/I18nContext';
import LinksCard from '../components/LinksCard';
import GrantsModal from '../components/GrantsModal';
import ConnectorsPage from '../pages/ConnectorsPage';
import ImportPage from '../pages/ImportPage';
import OAuthConsentPage, { decodeRequest } from '../pages/OAuthConsentPage';
import { redirector } from '../pages/LoginPage';

const user = { id: 1, email: 'a@exemple.test', first_name: 'Ada', last_name: 'Admin', user_role: 'admin', preferred_lang: 'fr', ui_mode: 'simple', theme: 'clair', must_change_password: 0,
  entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'gestionnaire' }] };
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user, loading: false, isAdmin: true, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

const calls: { method: string; url: string; body?: unknown }[] = [];
let links: Record<string, unknown> = {};
const REQUEST = { client_id: 'mcpc_abcdefghijklmnop', redirect_uri: 'http://127.0.0.1:7777/callback', response_type: 'code', code_challenge: 'x'.repeat(43), code_challenge_method: 'S256', state: 'etat-1' };
const encoded = btoa(JSON.stringify(REQUEST)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

beforeEach(() => {
  calls.length = 0;
  links = { links: [{ id: 3, kind: 'bos', reference: 'BOS-2026-12', label: 'Point fictif', url: 'https://bos.exemple.test/12' }], notes: [{ id: 1, kind: 'traite', body: 'Traité côté métier', created_at: '2026-12-15 10:00:00', app_name: 'Métier fictif' }],
    college: null, can_edit: true, can_college: true };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body;
    calls.push({ method, url, body });
    const reply = (data: unknown, extra: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, ...extra }) });
    if (url === '/api/mails/7/links' && method === 'POST') return reply({ ...links, links: [...(links.links as unknown[]), { id: 4, kind: 'courrier', reference: 'AC-2026-000002', label: null, url: null }] });
    if (url === '/api/mails/7/college') return reply({ ...links, college: { status: 'a_soumettre', session_date: null, note: 'Note fictive', bos_ref: 'BOS-77' } });
    if (url.startsWith('/api/mails/7/links')) return reply(links);
    if (url.startsWith('/api/entities')) return reply([{ id: 1, code: 'AC', name_fr: 'Administration communale', name_nl: 'Gemeentebestuur', is_active: 1 }], { pagination: { total: 1, limit: 50, offset: 0 } });
    if (url === '/api/api-tokens' && method === 'POST') return reply({ id: 9, name: 'Métier fictif', prefix: 'crt_abcd', entity_code: 'AC', scopes: ['mails:read'], token: 'crt_jeton-fictif-montre-une-fois' });
    if (url === '/api/api-tokens') return reply([{ id: 2, name: 'Ancienne application', prefix: 'crt_wxyz', entity_code: 'AC', scopes: ['mails:read', 'mails:comment'], created_at: '2026-12-01 08:00:00', last_used_at: null, revoked_at: null }]);
    if (url === '/api/webhooks' && method === 'POST') return reply({ id: 5, name: 'Abonnement fictif', url: 'https://metier.exemple.test/hook', events: ['mail.created'], secret: 'whs_secret-fictif-montre-une-fois' });
    if (url === '/api/webhooks') return reply([]);
    if (url === '/api/oauth/grants/all') return reply([{ client_id: 'mcpc_abcdefghijklmnop', client_name: 'Assistant fictif', user_id: 4, since: '2026-12-10 09:00:00', last_used_at: null, first_name: 'Nora', last_name: 'Fictive', email: 'nora@exemple.test' }]);
    if (url === '/api/oauth/grants') return reply([{ client_id: 'mcpc_abcdefghijklmnop', client_name: 'Assistant fictif', since: '2026-12-10 09:00:00', last_used_at: null }]);
    if (url.startsWith('/api/oauth/grants/')) return reply({ revoked: true });
    if (url.startsWith('/api/oauth/consent?')) return reply({ client_name: 'Assistant fictif', redirect_host: '127.0.0.1:7777' });
    if (url === '/api/oauth/consent') return reply({ redirect: `http://127.0.0.1:7777/callback?${(body as { approve: boolean }).approve ? 'code=abc' : 'error=access_denied'}&state=etat-1` });
    if (url === '/api/imports') return reply([]);
    if (url === '/api/imports/services/analyse') return reply({ resource: 'services', headers: ['Nom FR', 'Nom NL', 'Entités'], sample: [['Service fictif', 'Fictieve dienst', 'AC']], total: 1, mapping: { name_fr: 0, name_nl: 1, entities: 2 },
      fields: [{ key: 'name_fr', required: true }, { key: 'name_nl', required: false }, { key: 'parent', required: false }, { key: 'entities', required: false }] });
    if (url === '/api/imports/services/run') {
      const simulate = (init?.body as FormData).get('simulate') === '1';
      return reply({ simulate, total: 2, created: 1, updated: 0, unchanged: 0, skipped: 1, lines: [{ line: 2, action: 'created' }, { line: 3, action: 'skipped', reason: 'ENTITY_UNKNOWN' }] });
    }
    return reply(null);
  }));
});

const wrap = (node: React.ReactNode, at = '/') => render(<I18nProvider><MemoryRouter initialEntries={[at]}>{node}</MemoryRouter></I18nProvider>);

describe('0.8.0 : liens, import, API et connecteurs, OAuth', () => {
  it('liens : dossier métier avec son adresse, note d’une application, ajout d’un lien vers un courrier ; accessible', async () => {
    const { container } = wrap(<LinksCard mailId={7} />);
    const link = (await screen.findByRole('link', { name: 'BOS-2026-12' })) as HTMLAnchorElement;
    expect(link.href).toBe('https://bos.exemple.test/12');
    expect(link.rel).toContain('noopener');
    expect(screen.getByText('Signalé traité')).toBeTruthy();
    expect(screen.getByText('Métier fictif')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Ajouter un lien/ }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.mouseDown(within(dialog).getByRole('combobox', { name: 'Lié à' }));
    fireEvent.click(await screen.findByText('Autre courrier', { selector: '.ant-select-item-option-content' }));
    expect(within(dialog).queryByLabelText(/Adresse du dossier/)).toBeNull();
    fireEvent.change(within(dialog).getByLabelText(/Numéro du courrier/), { target: { value: ' AC-2026-000002 ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Ajouter un lien' }));
    await waitFor(() => expect(calls.find((c) => c.method === 'POST' && c.url === '/api/mails/7/links')?.body).toEqual({ kind: 'courrier', reference: 'AC-2026-000002' }));
    expect(await screen.findByText('AC-2026-000002')).toBeTruthy();
    const res = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(res.violations.map((v) => v.id)).toEqual([]);
  });

  it('liste du Collège : inscription depuis la fiche ; rien pour qui n’est pas du registre', async () => {
    wrap(<LinksCard mailId={7} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Inscrire à la liste' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Point BOS/), { target: { value: 'BOS-77' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(calls.find((c) => c.url === '/api/mails/7/college')?.body).toEqual({ status: 'a_soumettre', session_date: null, note: '', bos_ref: 'BOS-77' }));
    expect(await screen.findByText('À soumettre', { selector: '.ant-tag' })).toBeTruthy();
    links = { links: [], notes: [], college: null, can_edit: false, can_college: false };
    const { container } = wrap(<LinksCard mailId={7} />);
    await waitFor(() => expect(calls.filter((c) => c.url === '/api/mails/7/links' && c.method === 'GET').length).toBe(2));
    expect(container.querySelector('.ant-card')).toBeNull();
  });

  it('API et connecteurs : le jeton créé s’affiche une seule fois, puis la liste ne le porte plus ; accessible', async () => {
    const { container } = wrap(<ConnectorsPage />, '/admin/connecteurs');
    expect(await screen.findByText(/\/api\/mcp$/)).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Jetons d’application' }));
    expect(await screen.findByText('Ancienne application')).toBeTruthy();
    expect(screen.getByText('crt_wxyz…')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Nouveau jeton/ }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Nom de l’application/), { target: { value: 'Métier fictif' } });
    fireEvent.mouseDown(within(dialog).getByRole('combobox', { name: 'Entité' }));
    fireEvent.click(await screen.findByText('AC', { selector: '.ant-select-item-option-content' }));
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Lire l’état d’un courrier' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer' }));
    await waitFor(() => expect(calls.find((c) => c.method === 'POST' && c.url === '/api/api-tokens')?.body).toEqual({ name: 'Métier fictif', entity_id: 1, scopes: ['mails:read'] }));
    expect(await screen.findByText('crt_jeton-fictif-montre-une-fois')).toBeTruthy();
    expect(screen.getByText(/ne sera plus jamais affichée/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'J’ai copié la valeur' }));
    await waitFor(() => expect(screen.queryByText('crt_jeton-fictif-montre-une-fois')).toBeNull());
    const res = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(res.violations.map((v) => v.id)).toEqual([]);
  });

  it('webhook : secret montré une fois ; assistants connectés listés pour l’administrateur', async () => {
    wrap(<ConnectorsPage />, '/admin/connecteurs');
    fireEvent.click(await screen.findByRole('tab', { name: 'Webhooks' }));
    fireEvent.click(await screen.findByRole('button', { name: /Nouveau webhook/ }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Nom de l’abonnement/), { target: { value: 'Abonnement fictif' } });
    fireEvent.change(within(dialog).getByLabelText(/Adresse de réception/), { target: { value: 'https://metier.exemple.test/hook' } });
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Courrier enregistré' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer' }));
    await waitFor(() => expect(calls.find((c) => c.method === 'POST' && c.url === '/api/webhooks')?.body).toEqual({ name: 'Abonnement fictif', url: 'https://metier.exemple.test/hook', events: ['mail.created'] }));
    expect(await screen.findByText('whs_secret-fictif-montre-une-fois')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'J’ai copié la valeur' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Assistants connectés' }));
    expect(await screen.findByText('Nora Fictive')).toBeTruthy();
    expect(screen.getByText('Assistant fictif')).toBeTruthy();
  });

  it('import : correspondance proposée, « Importer » fermé tant que la simulation n’est pas jouée, raison de chaque ligne ignorée', async () => {
    const { container } = wrap(<ImportPage />, '/admin/import');
    expect(await screen.findByText('Cliquez ou glissez le fichier ici')).toBeTruthy();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['Nom FR;Nom NL;Entités\nService fictif;Fictieve dienst;AC\n'], 'services.csv', { type: 'text/csv' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByText('Aperçu des premières lignes')).toBeTruthy();
    expect(screen.getByText('Service fictif')).toBeTruthy();
    const run = screen.getByRole('button', { name: 'Importer' }) as HTMLButtonElement;
    expect(run.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Simuler' }));
    expect(await screen.findByText(/rien n’a été écrit/)).toBeTruthy();
    expect(screen.getByText('entité inconnue')).toBeTruthy();
    const sim = calls.find((c) => c.url === '/api/imports/services/run')?.body as FormData;
    expect(sim.get('simulate')).toBe('1');
    expect(JSON.parse(String(sim.get('mapping')))).toEqual({ name_fr: 0, name_nl: 1, entities: 2 });
    await waitFor(() => expect(run.disabled).toBe(false));
    fireEvent.click(run);
    expect(await screen.findByText(/voici ce qui a été fait/)).toBeTruthy();
    expect((calls.filter((c) => c.url === '/api/imports/services/run').pop()?.body as FormData).get('simulate')).toBe('0');
  });

  it('consentement OAuth : demande lue dans le chemin, qui demande et vers où ; autoriser et refuser renvoient chez l’assistant', async () => {
    expect(decodeRequest(encoded)).toEqual(REQUEST);
    expect(decodeRequest('pas-du-base64-json')).toBeNull();
    expect(decodeRequest(btoa(JSON.stringify({ redirect_uri: 'x' })))).toBeNull();
    const go = vi.spyOn(redirector, 'go').mockImplementation(() => {});
    const page = (at: string) => render(<I18nProvider><MemoryRouter initialEntries={[at]}><Routes><Route path="/oauth/consent/:req" element={<OAuthConsentPage />} /></Routes></MemoryRouter></I18nProvider>);
    const first = page(`/oauth/consent/${encoded}`);
    expect(await screen.findByText('Assistant fictif')).toBeTruthy();
    expect(screen.getByText('127.0.0.1:7777')).toBeTruthy();
    expect(screen.getByText(/a@exemple.test/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Autoriser' }));
    await waitFor(() => expect(go).toHaveBeenCalledWith('http://127.0.0.1:7777/callback?code=abc&state=etat-1'));
    expect(calls.find((c) => c.method === 'POST' && c.url === '/api/oauth/consent')?.body).toEqual({ ...REQUEST, approve: true });
    first.unmount();
    page(`/oauth/consent/${encoded}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Refuser' }));
    await waitFor(() => expect(go).toHaveBeenCalledWith('http://127.0.0.1:7777/callback?error=access_denied&state=etat-1'));
    go.mockRestore();
  });

  it('consentement OAuth : une demande illisible ne propose aucun bouton', async () => {
    render(<I18nProvider><MemoryRouter initialEntries={['/oauth/consent/zzz']}><Routes><Route path="/oauth/consent/:req" element={<OAuthConsentPage />} /></Routes></MemoryRouter></I18nProvider>);
    expect(await screen.findByText(/demande de connexion est incomplète/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Autoriser' })).toBeNull();
    expect(calls.some((c) => c.url.startsWith('/api/oauth/consent'))).toBe(false);
  });

  it('assistants connectés : adresse du connecteur, liste, déconnexion', async () => {
    wrap(<GrantsModal open onClose={vi.fn()} />);
    expect(await screen.findByText('Assistant fictif')).toBeTruthy();
    expect(screen.getByText(/\/api\/mcp$/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Déconnecter' }));
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Déconnecter' }).length).toBe(2));
    fireEvent.click(screen.getAllByRole('button', { name: 'Déconnecter' }).pop() as HTMLElement);
    await waitFor(() => expect(calls.find((c) => c.method === 'DELETE')?.url).toBe('/api/oauth/grants/mcpc_abcdefghijklmnop'));
  });
});
