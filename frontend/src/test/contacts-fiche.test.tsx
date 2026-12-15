/**
 * Version 0.6.6 : contacts à l'écran. Numéro BCE contrôlé avant l'envoi (même règle que le serveur, CE-132) ; fiche d'un contact avec son
 * organisation reliée, ses courriers reçus et envoyés et ses personnes reliées (CE-130, CE-133) ; fusion d'un doublon dans un contact de
 * même nature, avec motif (CE-131). Données fictives ; le serveur est simulé.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import { I18nProvider } from '../contexts/I18nContext';
import { bceValid } from '../components/ContactForm';
import ContactDrawer from '../components/ContactDrawer';

const calls: { method: string; url: string; body?: unknown }[] = [];
const org = { id: 2, kind: 'organisation', name: 'Asbl fictive', first_name: null, organisation: null, organisation_id: null, organisation_name: null, merged_into: null, email: 'asbl@exemple.test',
  phone: null, street: 'Rue Fictive 1', postal_code: '1082', city: 'Berchem-Sainte-Agathe', country: null, lang: 'fr', company_number: '0123.456.749', is_demo: 0, is_active: 1, cancel_reason: null };
let history: Record<string, unknown> = {};

beforeEach(() => {
  calls.length = 0;
  history = {
    contact: org,
    incoming: { total: 1, rows: [{ id: 11, number: 'AC-2026-000011', entity_id: 1, received_date: '2026-12-01', subject: 'Objet fictif reçu', status: 'en_traitement', confidentiality: 'normal' }] },
    outgoing: { total: 1, rows: [{ id: 5, number: 'D-AC-2026-000005', entity_id: 1, subject: 'Réponse fictive', status: 'envoye', sent_at: '2026-12-08 15:00:00', created_at: '2026-12-08 08:00:00' }] },
    members: [{ id: 3, name: 'Dupont', first_name: 'Anne', email: null, is_active: 1 }],
  };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body });
    const reply = (data: unknown, extra: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, ...extra }) });
    if (url.includes('/api/auth/me')) return reply({ csrf_token: 'x' });
    if (url.includes('/history')) return reply(history);
    if (url.includes('/merge')) return reply({ contact: { ...org, id: 8 }, merged: { ...org, is_active: 0, merged_into: 8 }, moved: { mails: 1, outgoing: 1, members: 1 } });
    if (url.startsWith('/api/contacts?')) return reply([{ ...org, id: 8, name: 'Asbl fictive bis' }], { pagination: { total: 1, limit: 20, offset: 0 } });
    return reply(null);
  }));
});

const show = (onChanged = vi.fn(), onOpen = vi.fn()) => { render(<I18nProvider><ContactDrawer id={2} onClose={vi.fn()} onChanged={onChanged} onOpen={onOpen} /></I18nProvider>); return { onChanged, onOpen }; };

describe('contacts 0.6.6', () => {
  it('le numéro BCE suit la règle du serveur', () => {
    expect(bceValid('0123.456.749')).toBe(true);
    expect(bceValid('BE 0123 456 749')).toBe(true);
    expect(bceValid('123456749')).toBe(true);
    expect(bceValid('0123.456.748')).toBe(false);
    expect(bceValid('2123.456.749')).toBe(false);
    expect(bceValid('2123.456.791')).toBe(false); // clé juste, premier chiffre 2
    expect(bceValid('12345')).toBe(false);
  });

  it('la fiche montre le numéro BCE, les courriers reçus et envoyés et les personnes reliées', async () => {
    const { onOpen } = show();
    expect(await screen.findByText('AC-2026-000011')).toBeTruthy();
    expect(screen.getByText('Objet fictif reçu')).toBeTruthy();
    expect(screen.getByText('En traitement')).toBeTruthy();
    expect(screen.getByText('D-AC-2026-000005')).toBeTruthy();
    expect(screen.getByText('0123.456.749')).toBeTruthy();
    expect(screen.getByText(/Courriers reçus de ce contact \(1\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dupont Anne' }));
    expect(onOpen).toHaveBeenCalledWith(3);
    const r = await axe.run(document.body, { rules: { region: { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  it('la fusion demande le contact gardé et le motif, puis ouvre le contact gardé', async () => {
    const { onChanged, onOpen } = show();
    fireEvent.click(await screen.findByRole('button', { name: 'Fusionner ce doublon dans un autre contact' }));
    await screen.findByText('Contact à garder');
    const dialog = screen.getAllByRole('dialog').find((d) => within(d).queryByText('Contact à garder')) as HTMLElement;
    fireEvent.click(within(dialog).getByRole('button', { name: 'Fusionner' }));
    await waitFor(() => expect(calls.some((c) => c.url.includes('/merge'))).toBe(false));
    const select = within(dialog).getByRole('combobox', { name: /Contact à garder/ });
    fireEvent.change(select, { target: { value: 'Asbl' } });
    await waitFor(() => expect(calls.some((c) => c.url.startsWith('/api/contacts?') && c.url.includes('kind=organisation'))).toBe(true), { timeout: 3000 });
    fireEvent.click(await screen.findByText(/Asbl fictive bis/));
    fireEvent.change(within(dialog).getByRole('textbox', { name: /Motif/ }), { target: { value: 'Doublon fictif' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Fusionner' }));
    await waitFor(() => expect(calls.find((c) => c.url.includes('/merge'))?.body).toEqual({ into_id: 8, reason: 'Doublon fictif' }));
    await waitFor(() => expect(onOpen).toHaveBeenCalledWith(8));
    expect(onChanged).toHaveBeenCalled();
  });

  it('un contact fusionné le dit et renvoie au contact gardé ; plus de bouton de fusion', async () => {
    history = { ...history, contact: { ...org, is_active: 0, merged_into: 8, cancel_reason: 'Doublon fictif' } };
    const { onOpen } = show();
    expect(await screen.findByText('Ce contact a été fusionné dans un autre.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Fusionner ce doublon dans un autre contact' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir le contact gardé' }));
    expect(onOpen).toHaveBeenCalledWith(8);
  });
});
