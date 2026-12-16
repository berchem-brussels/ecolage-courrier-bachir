/**
 * Version 0.10.0 à l'écran : transfert d'un courrier vers l'autre entité (étape 13, CDC CE-063) et carte « Sécurité » des
 * paramètres (E115). Le serveur est simulé ; données fictives.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axe from 'axe-core';
import { I18nProvider } from '../contexts/I18nContext';
import TransferCard from '../components/TransferCard';
import SecuritySettingsCard from '../components/SecuritySettingsCard';
import type { Mail } from '../components/MailDrawer';

const calls: { method: string; url: string; body?: unknown }[] = [];
let security: Record<string, unknown> = {};
const me = { id: 1, email: 'admin@exemple.test', first_name: 'Admin', last_name: 'Fictif', user_role: 'admin', preferred_lang: 'fr', ui_mode: 'simple', theme: 'clair', must_change_password: 0, entity_roles: [], csrf_token: 'csrf-fictif' };
const OPTIONS = { mail: { id: 5, number: 'AC-2026-000005' }, targets: [{ id: 2, code: 'CPAS', name_fr: 'CPAS fictif', name_nl: 'OCMW fictief', proposed_type_id: 21,
  types: [{ id: 20, label_fr: 'Facture', label_nl: 'Factuur' }, { id: 21, label_fr: 'Demande', label_nl: 'Aanvraag' }] }] };
const base = { id: 5, entity_id: 1, number: 'AC-2026-000005', status: 'enregistre', subject: 'Objet fictif', confidentiality: 'normal', rights: { transfer: true, message: true } } as unknown as Mail;

beforeEach(() => {
  calls.length = 0;
  security = { alert_emails: '', login_fail_threshold: 10, webhook_allowed_hosts: '', mail_ready: false, recipients: 0,
    last: [{ id: 3, kind: 'jeton', summary: 'Jeton « Fictif » créé', sent_count: 0, error: 'aucune adresse réglée', created_at: '2026-12-16 09:00:00' }] };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body;
    calls.push({ method, url, body });
    const reply = (data: unknown, status = 200) => ({ ok: status < 400, status, statusText: 'OK', json: async () => (status < 400 ? { data, meta: { envelope: 1 } } : data) });
    if (url === '/api/auth/me') return reply(me);
    if (url === '/api/mails/5/transfer' && method === 'GET') return reply(OPTIONS);
    if (url === '/api/mails/5/transfer' && method === 'POST') {
      return reply({ mail: { ...base, status: 'annule', rights: { transfer: false, message: true }, transferred_to: 9, transferred_to_number: 'CPAS-2026-000001', transferred_to_entity_fr: 'CPAS fictif', transferred_to_entity_nl: 'OCMW fictief', transferred_at: '2026-12-16 10:00:00', transfer_note: (body as { note?: string }).note || null },
        to: { id: 9, number: 'CPAS-2026-000001', entity_id: 2, entity_code: 'CPAS', pieces: 0 } });
    }
    if (url.startsWith('/api/mails/5/messages')) return reply({ code: 'transmission', lang: 'fr', subject: 'Transmission', body: 'Texte fictif', to: null });
    if (url === '/api/settings/security' && method === 'GET') return reply(security);
    if (url === '/api/settings/security' && method === 'PUT') { security = { ...security, ...(body as object), recipients: 1 }; return reply(security); }
    if (url === '/api/settings/security/test') return reply({ code: 'MAIL_NOT_CONFIGURED', message: 'La messagerie sortante n’est pas réglée.' }, 409);
    return reply(null);
  }));
});
const wrap = (node: React.ReactNode) => render(<I18nProvider><MemoryRouter>{node}</MemoryRouter></I18nProvider>);
const axeOk = async () => { const r = await axe.run(document.body, { rules: { region: { enabled: false } } }); expect(r.violations.map((v) => `${v.id} ${v.nodes.map((n) => n.html).join(" | ")}`)).toEqual([]); };

describe('0.10.0 : transfert vers l’autre entité', () => {
  it('propose l’entité et le type de même nom, envoie la note, puis montre le lien vers le nouveau numéro', async () => {
    let current = base;
    const onChanged = vi.fn((m: Mail) => { current = m; });
    const { rerender } = wrap(<TransferCard mail={current} onChanged={onChanged} />);
    expect(screen.getByText('Autre entité')).toBeTruthy();
    await axeOk();
    fireEvent.click(screen.getByRole('button', { name: 'Transférer à l’autre entité' }));
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(within(dialog).getByRole('radio', { name: 'CPAS fictif' })).toBeTruthy());
    expect((within(dialog).getByRole('radio', { name: 'CPAS fictif' }) as HTMLInputElement).checked).toBe(true);
    await waitFor(() => expect(within(dialog).getByText('Demande')).toBeTruthy());
    await axeOk();
    fireEvent.change(within(dialog).getByRole('textbox', { name: /Note pour le registre qui reçoit/ }), { target: { value: 'Concerne une aide sociale' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Transférer' }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    const post = calls.find((c) => c.method === 'POST' && c.url === '/api/mails/5/transfer');
    expect(post?.body).toEqual({ entity_id: 2, type_id: 21, note: 'Concerne une aide sociale' });
    rerender(<I18nProvider><MemoryRouter><TransferCard mail={current} onChanged={onChanged} /></MemoryRouter></I18nProvider>);
    expect(screen.getByText(/Transféré au registre de CPAS fictif : CPAS-2026-000001/)).toBeTruthy();
    expect(screen.getByText(/Concerne une aide sociale/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Transférer à l’autre entité' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Prévenir l’expéditeur' })).toBeTruthy();
    await axeOk();
  });

  it('montre l’origine d’un courrier reçu par transfert, et rien sans droit ni lien', async () => {
    const received = { ...base, number: 'CPAS-2026-000001', rights: { transfer: false }, transferred_from: 5, transferred_from_number: 'AC-2026-000005', transferred_at: '2026-12-16 10:00:00', transfer_note: 'Note fictive' } as unknown as Mail;
    const { unmount } = wrap(<TransferCard mail={received} onChanged={() => undefined} />);
    expect(screen.getByText(/Reçu par transfert du courrier AC-2026-000005/)).toBeTruthy();
    unmount();
    const { container } = wrap(<TransferCard mail={{ ...base, rights: { transfer: false } } as unknown as Mail} onChanged={() => undefined} />);
    expect(container.textContent).toBe('');
  });
});

describe('0.10.0 : carte « Sécurité » des paramètres', () => {
  it('lit et enregistre les adresses, le seuil et les hôtes admis ; liste les dernières alertes ; l’essai refusé s’affiche', async () => {
    wrap(<SecuritySettingsCard />);
    expect(await screen.findByText('Aucune adresse')).toBeTruthy();
    expect(screen.getByText('Jeton d’application créé')).toBeTruthy();
    expect(screen.getByText('aucune adresse réglée')).toBeTruthy();
    await axeOk();
    fireEvent.change(screen.getByRole('textbox', { name: /Adresses qui reçoivent les alertes/ }), { target: { value: 'it@exemple.test' } });
    fireEvent.change(screen.getByRole('textbox', { name: /Hôtes admis pour les webhooks/ }), { target: { value: 'appli.interne.exemple.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.url === '/api/settings/security')).toBe(true));
    const put = calls.find((c) => c.method === 'PUT' && c.url === '/api/settings/security');
    expect(put?.body).toEqual({ alert_emails: 'it@exemple.test', login_fail_threshold: 10, webhook_allowed_hosts: 'appli.interne.exemple.test' });
    expect(await screen.findByText('Non réglée')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer une alerte d’essai' }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/settings/security/test')).toBe(true));
  });
});
