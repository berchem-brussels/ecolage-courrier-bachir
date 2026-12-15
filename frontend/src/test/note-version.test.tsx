/**
 * Version 0.9.0 à l'écran : note de version à la première connexion après une mise à jour (E18, standard 13.1 et 17.8).
 * Le serveur est simulé ; données fictives. Fichier séparé : une fenêtre de confirmation ouverte par un autre test resterait dans la
 * page et prêterait son titre à la fenêtre des nouveautés.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axe from 'axe-core';
import { I18nProvider } from '../contexts/I18nContext';
import { AuthProvider } from '../contexts/AuthContext';
import ReleaseNotes from '../components/ReleaseNotes';

const calls: { method: string; url: string; body?: unknown }[] = [];
let me: Record<string, unknown> = {};
let notes: Record<string, unknown> = {};

beforeEach(() => {
  calls.length = 0;
  me = { id: 1, email: 'agent@exemple.test', first_name: 'Agent', last_name: 'Fictif', user_role: 'agent', preferred_lang: 'fr', ui_mode: 'simple', theme: 'clair', must_change_password: 0, entity_roles: [], release_note_pending: true, csrf_token: 'csrf-fictif' };
  notes = { current: '0.9.0', pending: true, notes: [
    { version: '0.9.0', date: '2026-12-15', fr: { title: 'Ce qui change dans la version 0.9.0', items: ['Première ligne fictive.', 'Deuxième ligne fictive.'] }, nl: { title: 'Wat verandert in versie 0.9.0', items: ['Eerste fictieve regel.', 'Tweede fictieve regel.'] } },
    { version: '0.8.0', date: '2026-12-01', fr: { title: 'Version précédente fictive', items: ['Ancienne ligne fictive.'] }, nl: { title: 'Vorige fictieve versie', items: ['Oude fictieve regel.'] } },
  ] };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body });
    const reply = (data: unknown) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 } }) });
    if (url === '/api/auth/me') return reply(me);
    if (url === '/api/auth/release-notes') return reply(notes);
    if (url === '/api/auth/release-notes/seen') { me = { ...me, release_note_pending: false }; return reply({ current: '0.9.0', pending: false }); }
    return reply(null);
  }));
});
afterEach(() => { Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true }); });

const withAuth = (node: React.ReactNode) => render(<I18nProvider><AuthProvider><MemoryRouter>{node}</MemoryRouter></AuthProvider></I18nProvider>);
const axeOk = async () => { const r = await axe.run(document.body, { rules: { region: { enabled: false } } }); expect(r.violations.map((v) => v.id)).toEqual([]); };

const NOTE = /Nouveautés de l'application|Nieuw in de toepassing/;
describe('0.9.0 : note de version', () => {
  it('s’ouvre d’elle-même une fois après une mise à jour ; « J’ai compris » l’inscrit dans le compte', async () => {
    withAuth(<ReleaseNotes open={false} onClose={vi.fn()} />);
    const dialog = await screen.findByRole('dialog', { name: NOTE });
    expect(within(dialog).getByRole('heading', { name: 'Ce qui change dans la version 0.9.0' })).toBeTruthy();
    expect(within(dialog).getByText('Première ligne fictive.')).toBeTruthy();
    expect(within(dialog).getByText(/Version 0\.9\.0 · 15\/12\/2026/)).toBeTruthy();
    expect(within(dialog).getByText('Versions précédentes')).toBeTruthy();
    await axeOk();
    expect(calls.some((c) => c.url === '/api/auth/release-notes/seen')).toBe(false);
    fireEvent.click(within(dialog).getByRole('button', { name: "J'ai compris" }));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.url === '/api/auth/release-notes/seen')).toBe(true));
    await waitFor(() => expect(screen.queryByText('Première ligne fictive.')).toBeNull());
  });

  it('ne s’ouvre pas d’elle-même : note déjà lue, mot de passe à changer, ou navigateur piloté par un outil d’essai', async () => {
    me = { ...me, release_note_pending: false };
    const a = withAuth(<ReleaseNotes open={false} onClose={vi.fn()} />);
    await waitFor(() => expect(calls.some((c) => c.url === '/api/auth/me')).toBe(true));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByRole('dialog', { name: NOTE })).toBeNull();
    expect(calls.some((c) => c.url === '/api/auth/release-notes')).toBe(false);
    a.unmount();
    calls.length = 0;
    me = { ...me, release_note_pending: true, must_change_password: 1 };
    const b = withAuth(<ReleaseNotes open={false} onClose={vi.fn()} />);
    await waitFor(() => expect(calls.some((c) => c.url === '/api/auth/me')).toBe(true));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByRole('dialog', { name: NOTE })).toBeNull();
    b.unmount();
    calls.length = 0;
    me = { ...me, must_change_password: 0 };
    Object.defineProperty(navigator, 'webdriver', { value: true, configurable: true });
    withAuth(<ReleaseNotes open={false} onClose={vi.fn()} />);
    await waitFor(() => expect(calls.some((c) => c.url === '/api/auth/me')).toBe(true));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByRole('dialog', { name: NOTE })).toBeNull();
    expect(calls.some((c) => c.url === '/api/auth/release-notes')).toBe(false);
  });

  it('se relit par le menu du compte, en néerlandais aussi, sans rien réinscrire quand elle est déjà lue', async () => {
    me = { ...me, release_note_pending: false, preferred_lang: 'nl' };
    notes = { ...notes, pending: false };
    const close = vi.fn();
    withAuth(<ReleaseNotes open onClose={close} />);
    const dialog = await screen.findByRole('dialog', { name: NOTE });
    expect(await within(dialog).findByText(/Première ligne fictive\.|Eerste fictieve regel\./)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: /J'ai compris|Begrepen/ }));
    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(calls.some((c) => c.url === '/api/auth/release-notes/seen')).toBe(false);
  });

  it('fermée par la croix, elle n’est pas inscrite comme lue : elle reviendra à la connexion suivante', async () => {
    withAuth(<ReleaseNotes open={false} onClose={vi.fn()} />);
    const dialog = await screen.findByRole('dialog', { name: NOTE });
    fireEvent.click(within(dialog).getByRole('button', { name: /Close|Fermer/ }));
    await waitFor(() => expect(screen.queryByText('Première ligne fictive.')).toBeNull());
    await new Promise((r) => setTimeout(r, 50));
    expect(calls.some((c) => c.url === '/api/auth/release-notes/seen')).toBe(false);
  });
});
