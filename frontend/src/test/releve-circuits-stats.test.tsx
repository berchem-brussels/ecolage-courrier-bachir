/**
 * Version 0.7.0 à l'écran : circuit de visa d'un courrier (CE-064, CE-065), réglages de la relève (CE-022 à CE-027, secret jamais réaffiché),
 * statistiques (CE-126), conservation appliquée (CG-010) et onglet « À viser ». Le serveur est simulé ; données fictives.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axe from 'axe-core';
import { I18nProvider } from '../contexts/I18nContext';
import CircuitCard, { type CircuitView } from '../components/CircuitCard';
import IntakeSettingsCard from '../components/IntakeSettingsCard';
import StatsPage from '../pages/StatsPage';
import GdprPage from '../pages/GdprPage';
import RegistrationForm from '../components/RegistrationForm';

const user = { id: 1, email: 'a@exemple.test', first_name: 'Ada', last_name: 'Admin', user_role: 'admin', preferred_lang: 'fr', ui_mode: 'simple', theme: 'clair', must_change_password: 0,
  entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'gestionnaire' }] };
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user, loading: false, isAdmin: true, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

const calls: { method: string; url: string; body?: unknown }[] = [];
const circuit = (status: CircuitView['status'], state = 'en_cours'): CircuitView => ({ id: 1, name_fr: 'Visa fictif', name_nl: 'Fictief visum', status, position: 1, can_act: status === 'en_cours',
  steps: [{ position: 1, kind: 'visa', actor: 'secretariat', actor_first_name: null, actor_last_name: null, label_fr: 'Visa du secrétariat', label_nl: null, state, done_by: state === 'en_cours' ? null : 'Ada Admin', done_at: null, remark: null }] });

beforeEach(() => {
  calls.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body });
    const reply = (data: unknown, extra: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, ...extra }) });
    if (url.startsWith('/api/mails/proposal')) return reply({ type_id: 1, type_rule_id: 4, service_id: 8, service_rule_id: 4 });
    if (url === '/api/mails' && method === 'POST') return reply({ id: 5, number: 'AC-2026-000005' });
    if (url === '/api/mails/5/attribution') return reply({ id: 5 });
    if (url.startsWith('/api/contacts')) return reply([{ id: 11, kind: 'personne', name: 'Exemple', first_name: 'Marie', organisation: null, email: 'marie@exemple.test', lang: 'fr', city: 'Ville fictive', is_active: 1 }], { pagination: { total: 1, limit: 5, offset: 0 } });
    if (url.startsWith('/api/mail-types')) return reply([{ id: 1, entity_id: 1, entity_code: 'AC', label_fr: 'Demande', label_nl: 'Aanvraag', is_active: 1 }], { pagination: { total: 1, limit: 200, offset: 0 } });
    if (url.startsWith('/api/services')) return reply([{ id: 8, name_fr: 'Urbanisme fictif', name_nl: 'Fictieve stedenbouw', is_active: 1 }], { pagination: { total: 1, limit: 200, offset: 0 } });
    if (url.startsWith('/api/mails/designable-users')) return reply([]);
    if (url.startsWith('/api/mails/7/circuit')) return reply(circuit('termine', 'vise_remarque'));
    if (url.startsWith('/api/intake') && method === 'GET') return reply({ enabled: false, tenant_id: 'tenant-fictif', client_id: 'client-fictif', secret_set: true, mailboxes: [{ address: 'courrier@exemple.test', entity_id: 1, kind: 'courrier', folder: 'Traités' }], depot_enabled: false, depot_dir: '/data/depot', dedup_days: 30, purge_days: 31, queue: [] });
    if (url.startsWith('/api/intake') && method === 'PUT') return reply({ enabled: false, tenant_id: 'tenant-fictif', client_id: 'client-fictif', secret_set: true, mailboxes: [], depot_enabled: false, depot_dir: '/data/depot', dedup_days: 30, purge_days: 31, queue: [] });
    if (url.startsWith('/api/entities')) return reply([{ id: 1, code: 'AC', name_fr: 'Administration communale', name_nl: 'Gemeentebestuur', is_active: 1 }], { pagination: { total: 1, limit: 50, offset: 0 } });
    if (url.startsWith('/api/stats/report')) return reply({ enabled: false, last_quarter: null, mail_ready: false, next: '2027-01-01' });
    if (url.startsWith('/api/stats')) return reply({ from: '2026-01-01', to: '2026-12-15', group: 'service', rows: [{ key: '8', label: 'Service fictif', received: 12, sent: 3, closed: 9, avg_days: 4.5, in_time_pct: 80, late_now: 1 }], totals: { received: 12, sent: 3, closed: 9, avg_days: 4.5, in_time_pct: 80, late_now: 1 } });
    if (url === '/api/gdpr/retention-run/preview') return reply({ mails: 2, contacts: 1, by_type: [{ type_id: 3, entity_code: 'AC', label_fr: 'Type fictif', retention_years: 10, mails: 2 }] });
    if (url === '/api/gdpr/retention-run/run') return reply({ mails: 2, contacts: 1, pieces: 3 });
    if (url.startsWith('/api/gdpr')) return reply({ register_fr: '', register_nl: '', rights_fr: '', rights_nl: '', dpo_contact: '', aipd_status: 'a_faire', aipd_ref: '', can_edit: true,
      retention: [{ id: 3, entity_code: 'AC', label_fr: 'Type fictif', label_nl: 'Fictief type', is_active: 1, retention_years: 10, retention_ref: '' }],
      recipients: [{ key: 'smtp', active: false }, { key: 'graph', active: false }, { key: 'entra', active: true }, { key: 'mcp', active: true }],
      anonymisations: [{ id: 1, mode: 'auto', mails: 4, pieces: 6, contacts: 1, details_json: '{}', created_at: '2026-12-01 02:00:00' }] });
    return reply(null);
  }));
});

const wrap = (node: React.ReactNode, at = '/') => render(<I18nProvider><MemoryRouter initialEntries={[at]}>{node}</MemoryRouter></I18nProvider>);

describe('0.7.0 : relève, circuits, statistiques, conservation', () => {
  it('circuit : viser avec remarque exige la remarque, puis l’envoie ; accessible', async () => {
    const changed = vi.fn();
    const { container } = wrap(<CircuitCard mailId={7} circuit={circuit('en_cours')} onChanged={changed} />);
    expect(screen.getByText(/Circuit de visa : Visa fictif/)).toBeTruthy();
    expect(screen.getByText('Le secrétariat')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Viser avec remarque' }));
    const dialog = await screen.findByRole('dialog');
    const okBtn = within(dialog).getAllByRole('button', { name: 'Viser avec remarque' }).pop() as HTMLButtonElement;
    expect(okBtn.disabled).toBe(true);
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Remarque' }), { target: { value: 'Remarque fictive' } });
    expect(okBtn.disabled).toBe(false);
    fireEvent.click(okBtn);
    await waitFor(() => expect(calls.find((c) => c.url === '/api/mails/7/circuit')?.body).toEqual({ action: 'vise_remarque', remark: 'Remarque fictive' }));
    await waitFor(() => expect(changed).toHaveBeenCalled());
    const res = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(res.violations.map((v) => v.id)).toEqual([]);
  });

  it('circuit : pas de bouton pour qui n’est pas l’acteur ; réorienté affiche l’avertissement', () => {
    wrap(<CircuitCard mailId={7} circuit={{ ...circuit('interrompu', 'reoriente') }} onChanged={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Viser' })).toBeNull();
    expect(screen.getByText('Réorienté', { selector: '.ant-tag' })).toBeTruthy();
    expect(screen.getByText(/Le secrétariat a été prévenu/)).toBeTruthy();
  });

  it('enregistrement d’un courriel : expéditeur reconnu, règle appliquée, puis attribution au service proposé', async () => {
    const saved = vi.fn();
    wrap(<RegistrationForm entity={{ id: 1, code: 'AC', name_fr: 'Administration communale', name_nl: 'Gemeentebestuur', is_active: 1 } as never} pieceIds={[3]} onSaved={saved}
      prefill={{ subject: 'Demande fictive de permis', senderEmail: 'Marie@exemple.test', mailbox: 'courrier@exemple.test' }} />);
    expect(await screen.findByText(/Type et service proposés par une règle/, {}, { timeout: 3000 })).toBeTruthy();
    expect(calls.some((c) => c.url.startsWith('/api/mails/proposal?') && c.url.includes('sender_contact_id=11') && c.url.includes('mailbox=courrier%40exemple.test'))).toBe(true);
    fireEvent.click(screen.getAllByRole('button', { name: /Enregistrer/ }).pop() as HTMLElement);
    await waitFor(() => expect(calls.find((c) => c.url === '/api/mails/5/attribution')?.body).toEqual({ service_id: 8 }));
    const body = calls.find((c) => c.url === '/api/mails' && c.method === 'POST')?.body as Record<string, unknown>;
    expect(body).toMatchObject({ sender_contact_id: 11, type_id: 1, subject: 'Demande fictive de permis', piece_ids: [3] });
    expect('service_id' in body).toBe(false);
    await waitFor(() => expect(saved).toHaveBeenCalled());
  });

  it('relève : le secret n’est jamais réaffiché ; laissé vide, il n’est pas envoyé', async () => {
    wrap(<IntakeSettingsCard />);
    expect(await screen.findByText('Un secret est enregistré ; laissez vide pour le garder.')).toBeTruthy();
    const secret = screen.getByLabelText(/Secret client/) as HTMLInputElement;
    expect(secret.value).toBe('');
    expect(screen.getByDisplayValue('courrier@exemple.test')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer/ }));
    await waitFor(() => expect(calls.find((c) => c.method === 'PUT' && c.url === '/api/intake')).toBeTruthy());
    const body = calls.find((c) => c.method === 'PUT' && c.url === '/api/intake')?.body as Record<string, unknown>;
    expect('client_secret' in body).toBe(false);
    expect(body.mailboxes).toEqual([{ address: 'courrier@exemple.test', entity_id: 1, kind: 'courrier', folder: 'Traités' }]);
  });

  it('statistiques : tableau par service et lien d’export ; accessible', async () => {
    const { container } = wrap(<StatsPage />, '/statistiques');
    expect(await screen.findByText('Service fictif')).toBeTruthy();
    expect(calls.some((c) => c.url.startsWith('/api/stats?') && c.url.includes('entity_id=1') && c.url.includes('group=service'))).toBe(true);
    expect(screen.getByRole('combobox', { name: 'Regrouper par' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Exporter \(Excel\)/ })).toBeTruthy();
    expect(screen.getByText('Rapport trimestriel')).toBeTruthy();
    const res = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(res.violations.map((v) => v.id)).toEqual([]);
  });

  it('RGPD : simuler n’écrit rien ; appliquer demande confirmation ; historique et Microsoft 365 listés', async () => {
    wrap(<GdprPage />, '/rgpd');
    expect(await screen.findByText(/appliquée chaque nuit/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Simuler' }));
    expect(await screen.findByText(/Courriers à anonymiser : 2/)).toBeTruthy();
    expect(screen.getByText(/AC · Type fictif \(10/)).toBeTruthy();
    expect(calls.some((c) => c.url === '/api/gdpr/retention-run/run')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Appliquer maintenant' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/ne se défait pas/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: /Appliquer maintenant|OK/ }));
    await waitFor(() => expect(calls.find((c) => c.url === '/api/gdpr/retention-run/run')?.method).toBe('POST'));
    fireEvent.click(screen.getByRole('tab', { name: 'Tiers destinataires' }));
    expect(await screen.findByText('Microsoft 365 (relève des boîtes aux lettres)')).toBeTruthy();
  });
});
