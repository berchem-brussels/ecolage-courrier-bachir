/**
 * Version 0.9.0 à l'écran : durées générales de conservation (E37, E103), export et import de la configuration (CP-005, E62).
 * Le serveur est simulé ; données fictives. La note de version (E18) a son propre fichier, note-version.test.tsx.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axe from 'axe-core';
import { I18nProvider } from '../contexts/I18nContext';
import GdprPage from '../pages/GdprPage';
import ConfigTransferCard from '../components/ConfigTransferCard';

const calls: { method: string; url: string; body?: unknown }[] = [];
let gdpr: Record<string, unknown> = {};
let me: Record<string, unknown> = {};
let notes: Record<string, unknown> = {};
let history: Record<string, unknown>[] = [];
const SIM = {
  simulate: true, source_version: '0.9.0', sha256: 'a'.repeat(64), simulation_token: 'jeton-de-simulation-fictif',
  totals: { total: 5, created: 1, updated: 1, unchanged: 2, skipped: 1 },
  sections: [
    { section: 'services', total: 3, created: 1, updated: 1, unchanged: 1, skipped: 0, details: [{ key: 'Service importé fictif', action: 'created' }, { key: 'Service A fictif', action: 'updated' }] },
    { section: 'registers', total: 1, created: 0, updated: 0, unchanged: 0, skipped: 1, details: [{ key: 'AC · entree', action: 'skipped', reason: 'REGISTER_IN_USE' }] },
    { section: 'mail_types', total: 1, created: 0, updated: 0, unchanged: 1, skipped: 0, details: [] },
    { section: 'faq', total: 0, created: 0, updated: 0, unchanged: 0, skipped: 0, details: [] },
  ],
};

beforeEach(() => {
  calls.length = 0;
  history = [{ id: 2, direction: 'export', file_sha256: 'b'.repeat(64), app_version: '0.9.0', created_at: '2026-12-15 10:00:00', first_name: 'Admin', last_name: 'Fictif', summary: { counts: { entities: 2 } } }];
  gdpr = { register_fr: '', register_nl: '', rights_fr: '', rights_nl: '', dpo_contact: '', aipd_status: 'a_faire', aipd_ref: '',
    retention_outgoing_years: 10, retention_journal_years: null, retention_tickets_years: 3,
    retention: [{ id: 3, entity_code: 'AC', label_fr: 'Type fictif', label_nl: 'Fictief type', is_active: 1, retention_years: 10, retention_ref: null }],
    recipients: [{ key: 'mcp', active: true, data: 'mcp' }], can_edit: true,
    anonymisations: [{ id: 7, run_at: '2026-12-14 02:00:00', mode: 'auto', mails: 2, pieces: 3, contacts: 1, outgoing: 4, journal: 250, tickets: 6, first_name: null, last_name: null, details: [] }] };
  me = { id: 1, email: 'agent@exemple.test', first_name: 'Agent', last_name: 'Fictif', user_role: 'agent', preferred_lang: 'fr', ui_mode: 'simple', theme: 'clair', must_change_password: 0, entity_roles: [], release_note_pending: true, csrf_token: 'csrf-fictif' };
  notes = { current: '0.9.0', pending: true, notes: [
    { version: '0.9.0', date: '2026-12-15', fr: { title: 'Ce qui change dans la version 0.9.0', items: ['Première ligne fictive.', 'Deuxième ligne fictive.'] }, nl: { title: 'Wat verandert in versie 0.9.0', items: ['Eerste fictieve regel.', 'Tweede fictieve regel.'] } },
    { version: '0.8.0', date: '2026-12-01', fr: { title: 'Version précédente fictive', items: ['Ancienne ligne fictive.'] }, nl: { title: 'Vorige fictieve versie', items: ['Oude fictieve regel.'] } },
  ] };
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() }));
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body });
    const reply = (data: unknown) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 } }) });
    if (url === '/api/gdpr/retention-run/preview') return reply({ today: '2026-12-15', mails: 1, contacts: 0, outgoing: 4, journal: 250, tickets: 6, by_type: [] });
    if (url.startsWith('/api/gdpr')) return reply(gdpr);
    if (url === '/api/config-transfer/export') return { ok: true, status: 200, headers: { get: () => 'attachment; filename="courrier-configuration-2026-12-15.json"' }, blob: async () => new Blob(['{}']) };
    if (url === '/api/config-transfer/simulate') return reply(SIM);
    if (url === '/api/config-transfer/import') return reply({ ...SIM, simulate: false, simulation_token: undefined });
    if (url === '/api/config-transfer') return reply(history);
    if (url === '/api/auth/me') return reply(me);
    if (url === '/api/auth/release-notes') return reply(notes);
    if (url === '/api/auth/release-notes/seen') { me = { ...me, release_note_pending: false }; return reply({ current: '0.9.0', pending: false }); }
    return reply(null);
  }));
});
const wrap = (node: React.ReactNode, at = '/') => render(<I18nProvider><MemoryRouter initialEntries={[at]}>{node}</MemoryRouter></I18nProvider>);
const axeOk = async () => { const r = await axe.run(document.body, { rules: { region: { enabled: false } } }); expect(r.violations.map((v) => v.id)).toEqual([]); };
const pick = async (container: HTMLElement, content: string, name = 'courrier-configuration-2026-12-15.json') => {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  expect(input).toBeTruthy();
  fireEvent.change(input, { target: { files: [new File([content], name, { type: 'application/json' })] } });
};

describe('0.9.0 : conservation étendue à l’écran RGPD', () => {
  it('durées générales : affichées, enregistrées ensemble (vide = rien n’est effacé) ; simulation et historique comptent le sortant, le journal et les tickets', async () => {
    wrap(<GdprPage />, '/rgpd');
    expect(await screen.findByRole('heading', { name: 'Durées générales' })).toBeTruthy();
    const out = screen.getByRole('spinbutton', { name: /Courrier sortant/ }) as HTMLInputElement;
    const journal = screen.getByRole('spinbutton', { name: /Journal/ }) as HTMLInputElement;
    const tickets = screen.getByRole('spinbutton', { name: /Tickets terminés/ }) as HTMLInputElement;
    await waitFor(() => expect(out.value).toBe('10'));
    expect(journal.value).toBe('');
    expect(tickets.value).toBe('3');
    fireEvent.change(journal, { target: { value: '7' } });
    fireEvent.change(tickets, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les durées générales' }));
    await waitFor(() => expect(calls.find((c) => c.method === 'PUT' && c.url === '/api/gdpr')?.body).toEqual({ retention_outgoing_years: 10, retention_journal_years: 7, retention_tickets_years: null }));
    fireEvent.click(screen.getByRole('button', { name: 'Simuler' }));
    expect(await screen.findByText(/Courriers sortants : 4 · Lignes de journal : 250 · Tickets : 6/)).toBeTruthy();
    await axeOk();
    fireEvent.click(screen.getByRole('tab', { name: 'Journal et anonymisations' }));
    for (const h of ['Courriers sortants', 'Lignes de journal', 'Tickets']) expect(await screen.findByRole('columnheader', { name: h })).toBeTruthy();
    const row = (await screen.findByText('250')).closest('tr') as HTMLElement;
    expect(within(row).getByText('4')).toBeTruthy();
    expect(within(row).getByText('6')).toBeTruthy();
  });

  it('auditeur : les durées générales se lisent et ne se modifient pas', async () => {
    gdpr = { ...gdpr, can_edit: false };
    wrap(<GdprPage />, '/rgpd');
    const out = await screen.findByRole('spinbutton', { name: /Courrier sortant/ }) as HTMLInputElement;
    await waitFor(() => expect(out.value).toBe('10'));
    expect(out.disabled).toBe(true);
    expect(screen.queryByRole('button', { name: 'Enregistrer les durées générales' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Simuler' })).toBeNull();
  });
});

describe('0.9.0 : export et import de la configuration', () => {
  it('export : le fichier est téléchargé par la session, sans jeton dans l’adresse ; l’historique se lit', async () => {
    wrap(<ConfigTransferCard />);
    expect(await screen.findByText(/jamais de secret, de compte, de contact ni de courrier/)).toBeTruthy();
    expect(await screen.findByText('b'.repeat(12))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Exporter la configuration/ }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/config-transfer/export' && c.method === 'GET')).toBe(true));
    expect(await screen.findByText('Fichier de configuration téléchargé.')).toBeTruthy();
  });

  it('import : pas d’import sans simulation ; le bilan nomme chaque refus ; l’import envoie le fichier simulé avec son jeton', async () => {
    const { container } = wrap(<ConfigTransferCard />);
    const file = { format: 'courrier-configuration', format_version: 1, services: [{ name_fr: 'Service importé fictif', entities: ['AC'] }] };
    await pick(container, JSON.stringify(file));
    expect(await screen.findByText('courrier-configuration-2026-12-15.json')).toBeTruthy();
    const importer = screen.getByRole('button', { name: 'Importer' }) as HTMLButtonElement;
    expect(importer.disabled).toBe(true);
    expect(calls.some((c) => c.url.startsWith('/api/config-transfer/') && c.method === 'POST')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /Simuler l'import/ }));
    await waitFor(() => expect(calls.find((c) => c.url === '/api/config-transfer/simulate')?.body).toEqual({ config: file }));
    expect(await screen.findByText(/Simulation, rien n'est écrit\. Créés : 1 · Mis à jour : 1 · Inchangés : 2 · Ignorés : 1/)).toBeTruthy();
    // Sections avec des lignes seulement ; la section qui porte un refus est dépliée, avec sa raison en clair.
    expect(screen.getByText('Services')).toBeTruthy();
    expect(screen.getByText('Types de courrier')).toBeTruthy();
    expect(screen.queryByText('FAQ locale')).toBeNull();
    expect(await screen.findByText(/AC · entree : le registre a déjà attribué des numéros/)).toBeTruthy();
    await axeOk();
    await waitFor(() => expect((screen.getByRole('button', { name: 'Importer' }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'Importer' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/sans rien supprimer/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Importer' }));
    await waitFor(() => expect(calls.find((c) => c.url === '/api/config-transfer/import')?.body).toEqual({ config: file, simulation_token: 'jeton-de-simulation-fictif' }));
    expect(await screen.findByText(/Import terminé\. Créés : 1/)).toBeTruthy();
    // Après l'import, le jeton a servi : il faut simuler de nouveau pour importer encore. Depuis la 0.11.7, la confirmation est rendue dans
    // l'application (Modal.useModal) : fermée, elle reste dans jsdom, qui ne joue pas l'animation de sortie ; le bouton se cherche dans la carte.
    await waitFor(() => expect((within(screen.getByTestId('config-transfer')).getByRole('button', { name: 'Importer' }) as HTMLButtonElement).disabled).toBe(true));
  });

  it('import : un fichier illisible ou qui n’est pas un objet est refusé avant tout appel', async () => {
    const { container } = wrap(<ConfigTransferCard />);
    await pick(container, 'ceci n’est pas du JSON');
    expect(await screen.findByText("Ce fichier n'est pas un fichier de configuration lisible.")).toBeTruthy();
    await pick(container, '[1, 2, 3]');
    await waitFor(() => expect(screen.getAllByText("Ce fichier n'est pas un fichier de configuration lisible.").length).toBeGreaterThan(0));
    expect(screen.queryByRole('button', { name: /Simuler l'import/ })).toBeNull();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
  });
});
