/**
 * Correction de la date de réception à l'écran, version 0.6.0 (CDC CE-044) : la carte n'existe que pour le registre ; la date ne peut ni
 * sortir de l'année du numéro ni être dans le futur ; le motif est obligatoire ; l'historique garde les deux dates. Réponses fictives à la
 * forme exacte de celles du serveur (date-reception.test.js).
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import dayjs from 'dayjs';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';

vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: { id: 7, email: 's@exemple.test', first_name: 'Sec', last_name: 'Fictif', role: 'agent', ui_mode: 'complet', entity_roles: [] }, loading: false, isAdmin: false, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import ReceivedDateCard from '../components/ReceivedDateCard';
import TraitementCard from '../components/TraitementCard';

const calls: { method: string; url: string; body?: Record<string, unknown> }[] = [];
let failPut = false;
const L = (d: string) => dayjs(d).format('L');
const mail = (extra: Record<string, unknown> = {}) => ({ id: 5, number: 'AC-2026-000005', year: 2026, received_date: '2026-06-01', status: 'enregistre', rights: { correct_date: true }, ...extra });

beforeEach(() => {
  calls.length = 0;
  failPut = false;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined });
    const reply = (data: unknown) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 } }) });
    if (/\/received-date$/.test(url)) return failPut ? { ok: false, status: 409, statusText: 'No', json: async () => ({ error: true, code: 'YEAR_MISMATCH', message: 'La date de réception doit rester dans l’année du numéro.' }) } : reply({ id: 5 });
    if (/^\/api\/mails\/\d+$/.test(url)) return reply(mail({ received_date: '2026-05-04' }));
    return reply([]);
  }));
});

const wrap = (ui: React.ReactElement, lang: 'fr' | 'nl' = 'fr') => (
  <SettingsProvider value={{ settings: FALLBACK_SETTINGS, reload: async () => {} }}><I18nProvider defaultLang={lang}><MemoryRouter>{ui}</MemoryRouter></I18nProvider></SettingsProvider>
);
const settle = () => new Promise((r) => setTimeout(r, 200));
const bodyOf = () => calls.find((c) => c.method === 'PUT')?.body;
const fillDate = (value: string) => {
  const input = screen.getByLabelText('Date de réception exacte');
  fireEvent.mouseDown(input);
  fireEvent.change(input, { target: { value } });
  fireEvent.keyDown(input, { key: 'Enter' });
};

describe('carte de correction de la date de réception', () => {
  it('rien sans le droit : un agent ou un auditeur ne voit pas la carte', () => {
    const { container } = render(wrap(<ReceivedDateCard mail={mail({ rights: { correct_date: false } }) as never} onChanged={() => {}} />));
    expect(container.querySelector('.ant-card')).toBeNull();
  });

  it('avec le droit : la date actuelle, l’année du numéro et la règle se lisent', () => {
    render(wrap(<ReceivedDateCard mail={mail() as never} onChanged={() => {}} />));
    expect(screen.getByText(L('2026-06-01'))).toBeTruthy();
    expect(screen.getByText(/Année du numéro : 2026\./)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Corriger la date' })).toBeTruthy();
  });

  it('sans date ni motif, rien n’est envoyé', async () => {
    render(wrap(<ReceivedDateCard mail={mail() as never} onChanged={() => {}} />));
    fireEvent.click(screen.getByRole('button', { name: 'Corriger la date' }));
    await settle();
    expect(calls.some((c) => c.method === 'PUT')).toBe(false);
    expect(document.querySelectorAll('.ant-form-item-explain-error').length).toBeGreaterThan(0);
  });

  it('une date et un motif partent au serveur, motif nettoyé ; la fiche est relue', async () => {
    const onChanged = vi.fn();
    render(wrap(<ReceivedDateCard mail={mail() as never} onChanged={onChanged} />));
    fillDate('04/05/2026');
    fireEvent.change(screen.getByLabelText('Motif de la correction'), { target: { value: '  Cachet de la poste  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Corriger la date' }));
    await waitFor(() => expect(bodyOf()).toBeTruthy());
    expect(bodyOf()).toEqual({ received_date: '2026-05-04', reason: 'Cachet de la poste' });
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(calls.some((c) => c.method === 'GET' && c.url === '/api/mails/5')).toBe(true);
  });

  it('une date d’une autre année est refusée par le formulaire avant tout envoi', async () => {
    render(wrap(<ReceivedDateCard mail={mail() as never} onChanged={() => {}} />));
    fillDate('30/12/2025');
    fireEvent.change(screen.getByLabelText('Motif de la correction'), { target: { value: 'Autre année' } });
    fireEvent.click(screen.getByRole('button', { name: 'Corriger la date' }));
    await settle();
    expect(calls.some((c) => c.method === 'PUT')).toBe(false);
  });

  it('une date du futur est refusée par le formulaire avant tout envoi, quel que soit le jour où le test tourne', async () => {
    const today = dayjs();
    render(wrap(<ReceivedDateCard mail={mail({ year: today.year(), received_date: today.subtract(1, 'day').format('YYYY-MM-DD') }) as never} onChanged={() => {}} />));
    fillDate(today.add(3, 'day').format('DD/MM/YYYY'));
    fireEvent.change(screen.getByLabelText('Motif de la correction'), { target: { value: 'Futur' } });
    fireEvent.click(screen.getByRole('button', { name: 'Corriger la date' }));
    await settle();
    expect(calls.some((c) => c.method === 'PUT')).toBe(false);
  });

  it('un refus du serveur s’affiche et ne relit rien', async () => {
    failPut = true;
    const onChanged = vi.fn();
    render(wrap(<ReceivedDateCard mail={mail() as never} onChanged={onChanged} />));
    fillDate('04/05/2026');
    fireEvent.change(screen.getByLabelText('Motif de la correction'), { target: { value: 'Essai' } });
    fireEvent.click(screen.getByRole('button', { name: 'Corriger la date' }));
    expect(await screen.findByText('La date de réception doit rester dans l’année du numéro.')).toBeTruthy();
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('en néerlandais, les libellés sont traduits', () => {
    render(wrap(<ReceivedDateCard mail={mail() as never} onChanged={() => {}} />, 'nl'));
    expect(screen.getByText('Ontvangstdatum', { selector: '.ant-card-head-title' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Datum corrigeren' })).toBeTruthy();
  });
});

describe('historique', () => {
  it('une correction se lit avec ses deux dates, son motif et son auteur', () => {
    const m = { id: 5, entity_id: 1, status: 'enregistre', rights: {}, timeline: [
      { type: 'date_reception', id: 1, at: '2026-06-10 09:00:00', from_date: '2026-06-01', to_date: '2026-05-04', reason: 'Cachet de la poste', author_first_name: 'Sec', author_last_name: 'Fictif' },
      { type: 'enregistrement', id: 5, at: '2026-06-01 10:00:00', author_first_name: 'Sec', author_last_name: 'Fictif' }] };
    render(wrap(<TraitementCard mail={m as never} onChanged={() => {}} />));
    expect(screen.getByText('Date de réception corrigée')).toBeTruthy();
    expect(screen.getByText(`${L('2026-06-01')} → ${L('2026-05-04')}`, { exact: false })).toBeTruthy();
    expect(screen.getByText('Cachet de la poste')).toBeTruthy();
  });
});
