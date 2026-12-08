/**
 * Délais, échéances, rappels et jours fériés à l'écran, version 0.6.0 (CDC CE-074 à CE-078, CE-140, CP-003) : ce que chaque rôle voit
 * ET ce qu'il ne voit pas. Réponses fictives à la forme exacte de celles du serveur (delais.test.js, rappels.test.js).
 * Le serveur recontrôle tous les droits ; l'écran ne propose que ce qui sera accepté.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import dayjs from 'dayjs';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';

const state = vi.hoisted(() => ({ user: { id: 7, email: 'g@exemple.test', first_name: 'Ges', last_name: 'Fictif', role: 'agent', ui_mode: 'complet',
  entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'gestionnaire', service_ids: [] }] } as Record<string, unknown>, isAdmin: false }));
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: state.user, loading: false, isAdmin: state.isAdmin, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import DueTag from '../components/DueTag';
import DueCard from '../components/DueCard';
import DeadlinesCard from '../components/DeadlinesCard';
import NotificationBell from '../components/NotificationBell';
import TraitementCard from '../components/TraitementCard';
import TypesPage from '../pages/TypesPage';
import RegisterPage from '../pages/RegisterPage';

const base = { id: 1, entity_id: 1, status: 'enregistre' };
const calls: { method: string; url: string; body?: Record<string, unknown> }[] = [];
let mailRow: Record<string, unknown>;
let notifRows: Record<string, unknown>[] = [];

const mail = (extra: Record<string, unknown> = {}) => ({
  id: 5, entity_id: 1, entity_code: 'AC', number: 'AC-2026-000005', year: 2026, seq: 5, received_date: '2026-05-08', registered_at: '2026-05-08 10:00:00', channel: 'courrier',
  sender_contact_id: 3, sender_kind: 'personne', sender_name: 'Exemple', sender_first_name: 'Marie', sender_organisation: null, subject: 'Objet', type_label_fr: 'Demande', type_label_nl: 'Aanvraag',
  urgency: 'normale', status: 'enregistre', confidentiality: 'normal', files_count: 0, created_by_first_name: 'Sec', created_by_last_name: 'Fictif',
  due_date: '2026-06-08', due_original: '2026-06-08', late: false, ...extra,
});

beforeEach(() => {
  calls.length = 0;
  mailRow = mail();
  notifRows = [];
  state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'gestionnaire', service_ids: [] }] };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined });
    const reply = (data: unknown, extra: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, ...extra }) });
    if (url.startsWith('/api/entities')) return reply([{ id: 1, code: 'AC', name_fr: 'Administration communale', name_nl: 'Gemeentebestuur', is_active: 1 }], { pagination: { total: 1, limit: 50, offset: 0 } });
    if (url.startsWith('/api/deadline-settings/')) return reply({ entity_id: 1, reminder_days: 3, escalation_days: 2, escalation2_days: 0, rollover: 1 });
    if (url.startsWith('/api/holidays') && method === 'GET') return reply([
      { id: 1, entity_id: 1, day: '2026-05-14', label_fr: 'Ascension', label_nl: 'O.L.H. Hemelvaart', kind: 'ferie' },
      { id: 2, entity_id: 1, day: '2026-05-15', label_fr: 'Pont de l’Ascension', label_nl: null, kind: 'fermeture' }]);
    if (url.startsWith('/api/holidays')) return reply({ id: 3 });
    if (/^\/api\/mails\/\d+\/due$/.test(url)) return reply({ id: 5, due_date: '2026-06-30', due_original: '2026-06-08' });
    if (/^\/api\/mails\/\d+$/.test(url)) return reply(mailRow);
    if (url.startsWith('/api/mails/counts')) return reply({});
    if (url.startsWith('/api/mails')) return reply([mail({ late: true, due_date: '2026-05-01', due_original: '2026-04-20' }), mail({ id: 6, number: 'AC-2026-000006', due_date: null, due_original: null })],
      { pagination: { total: 2, limit: 20, offset: 0 } });
    if (url.startsWith('/api/mail-types') && method !== 'GET') return reply({ id: 9 });
    if (url.startsWith('/api/mail-types')) return reply([{ id: 4, entity_id: 1, label_fr: 'Facture', label_nl: 'Factuur', nl_to_validate: 0, is_demo: 0, is_active: 1, deadline_days: 30, deadline_kind: 'ouvrable', legal_ref: 'Réf.', ack_required: 1 },
      { id: 5, entity_id: 1, label_fr: 'Courrier libre', label_nl: null, nl_to_validate: 0, is_demo: 0, is_active: 1, deadline_days: null, deadline_kind: 'calendrier', legal_ref: null, ack_required: 0 }], { pagination: { total: 2, limit: 200, offset: 0 } });
    if (url.startsWith('/api/services')) return reply([{ id: 8, name_fr: 'Service A', name_nl: 'Dienst A' }]);
    if (url.startsWith('/api/close-reasons')) return reply([], { pagination: { total: 0, limit: 200, offset: 0 } });
    if (url.startsWith('/api/notifications')) return { ok: true, status: 200, statusText: 'OK', json: async () => ({ data: notifRows, meta: { envelope: 1, unread: notifRows.length } }) };
    return reply({});
  }));
});

function Where() { const l = useLocation(); return <div data-testid="where">{l.pathname}{l.search}</div>; }
const wrap = (ui: React.ReactElement, at = '/', lang: 'fr' | 'nl' = 'fr') => (
  <SettingsProvider value={{ settings: FALLBACK_SETTINGS, reload: async () => {} }}>
    <I18nProvider defaultLang={lang}><MemoryRouter initialEntries={[at]}>{ui}<Where /></MemoryRouter></I18nProvider>
  </SettingsProvider>
);
const settle = () => new Promise((r) => setTimeout(r, 200));
/** Date au format de la langue de l'environnement : les tests ne dépendent pas de la langue de dayjs. */
const L = (d: string) => dayjs(d).format('L');
const plain = (ui: React.ReactElement, lang: 'fr' | 'nl' = 'fr') => (
  <SettingsProvider value={{ settings: FALLBACK_SETTINGS, reload: async () => {} }}><I18nProvider defaultLang={lang}><MemoryRouter>{ui}</MemoryRouter></I18nProvider></SettingsProvider>
);
const bodyOf = (method: string, re: RegExp) => calls.find((c) => c.method === method && re.test(c.url))?.body;

describe('étiquette d’échéance', () => {
  it('rien sans délai ; la date seule quand tout va bien ; « En retard » en rouge ; « Prolongée » avec la date d’origine', () => {
    const { container, rerender } = render(plain(<DueTag m={{ due_date: null }} />));
    expect(container.textContent).toBe('');
    rerender(plain(<DueTag m={{ due_date: '2026-06-08', due_original: '2026-06-08', late: false }} />));
    expect(screen.getByText(L('2026-06-08'))).toBeTruthy();
    expect(screen.queryByText('En retard')).toBeNull();
    expect(screen.queryByText('Prolongée')).toBeNull();
    rerender(plain(<DueTag m={{ due_date: '2026-07-01', due_original: '2026-06-08', late: true }} />));
    expect(screen.getByText('En retard')).toBeTruthy();
    expect(screen.getByText('Prolongée').getAttribute('title')).toBe(`Échéance d’origine : ${L('2026-06-08')}`);
    rerender(plain(<DueTag m={{ due_date: '2026-07-01', due_original: '2026-06-08', late: true }} />, 'nl'));
    expect(screen.getByText('Te laat')).toBeTruthy();
    expect(screen.getByText('Verlengd')).toBeTruthy();
  });
});

describe('listes : colonne, tri et filtre de retard', () => {
  beforeEach(() => { state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'secretariat', service_ids: [] }] }; });

  it('le registre montre l’échéance de chaque courrier, l’étiquette de retard sur le courrier en retard seulement', async () => {
    render(wrap(<RegisterPage />, '/registre'));
    await waitFor(() => expect(screen.getByText('AC-2026-000005')).toBeTruthy());
    expect(screen.getAllByText('Échéance').length).toBeGreaterThan(0);
    expect(screen.getByText(L('2026-05-01'))).toBeTruthy();
    expect(screen.getAllByText('En retard')).toHaveLength(1);
    expect(screen.getByText('Prolongée')).toBeTruthy();
  });

  it('un clic sur « Échéance » trie par échéance ; l’adresse garde le tri', async () => {
    render(wrap(<RegisterPage />, '/registre'));
    await waitFor(() => expect(screen.getByText('AC-2026-000005')).toBeTruthy());
    fireEvent.click(screen.getAllByText('Échéance').find((e) => e.closest('th'))!);
    await waitFor(() => expect(calls.some((c) => c.url.includes('sort=due'))).toBe(true));
    expect(screen.getByTestId('where').textContent).toContain('tri=due');
  });

  it('« En retard seulement » envoie late=1, se garde dans l’adresse et se compte dans les filtres', async () => {
    render(wrap(<RegisterPage />, '/registre'));
    await waitFor(() => expect(screen.getByText('AC-2026-000005')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Filtres/ }));
    fireEvent.click(screen.getByLabelText('En retard seulement'));
    await waitFor(() => expect(calls.some((c) => c.url.startsWith('/api/mails?') && c.url.includes('late=1'))).toBe(true));
    expect(screen.getByTestId('where').textContent).toContain('retard=1');
    expect(document.querySelector('.ant-badge-count')?.textContent).toBe('1');
  });
});

describe('prolongation de l’échéance (DueCard)', () => {
  const card = (extra: Record<string, unknown> = {}, onChanged = vi.fn()) => {
    render(plain(<DueCard mail={mail(extra) as never} onChanged={onChanged} />));
    return onChanged;
  };

  it('rien pour un courrier sans échéance', () => {
    const { container } = render(plain(<DueCard mail={mail({ due_date: null, due_original: null }) as never} onChanged={() => {}} />));
    expect(container.textContent).toBe('');
  });

  it('sans le droit : l’échéance se lit, aucun formulaire de prolongation', () => {
    card({ rights: { extend_due: false } });
    expect(screen.getByText(L('2026-06-08'))).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Prolonger l’échéance' })).toBeNull();
    expect(screen.queryByLabelText('Motif de la prolongation')).toBeNull();
  });

  it('avec le droit : formulaire ; sans motif ni date, rien n’est envoyé', async () => {
    card({ rights: { extend_due: true } });
    fireEvent.click(screen.getByRole('button', { name: 'Prolonger l’échéance' }));
    await settle();
    expect(calls.some((c) => c.method === 'PUT')).toBe(false);
    expect(document.querySelectorAll('.ant-form-item-explain-error').length).toBeGreaterThan(0);
  });

  it('avec le droit : une date et un motif partent au serveur, motif nettoyé ; la fiche est relue', async () => {
    const onChanged = card({ rights: { extend_due: true } });
    const date = screen.getByLabelText('Nouvelle échéance');
    fireEvent.mouseDown(date);
    fireEvent.change(date, { target: { value: '30/06/2026' } });
    fireEvent.keyDown(date, { key: 'Enter' });
    fireEvent.change(screen.getByLabelText('Motif de la prolongation'), { target: { value: '  Pièces attendues  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Prolonger l’échéance' }));
    await waitFor(() => expect(bodyOf('PUT', /\/due$/)).toBeTruthy());
    expect(bodyOf('PUT', /\/due$/)).toEqual({ due_date: '2026-06-30', reason: 'Pièces attendues' });
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(calls.some((c) => c.method === 'GET' && c.url === '/api/mails/5')).toBe(true);
  });
});

describe('historique de la fiche', () => {
  it('une prolongation se lit avec ses deux dates, son motif et son auteur', () => {
    const m = { ...base, timeline: [
      { type: 'echeance', id: 1, at: '2026-05-20 09:00:00', from_date: '2026-06-08', to_date: '2026-06-30', reason: 'Pièces attendues', author_first_name: 'Sec', author_last_name: 'Fictif' },
      { type: 'enregistrement', id: 5, at: '2026-05-08 10:00:00', author_first_name: 'Sec', author_last_name: 'Fictif' }], rights: {} };
    render(wrap(<TraitementCard mail={m as never} onChanged={() => {}} />));
    expect(screen.getByText('Échéance prolongée')).toBeTruthy();
    expect(screen.getByText(`${L('2026-06-08')} → ${L('2026-06-30')}`, { exact: false })).toBeTruthy();
    expect(screen.getByText('Pièces attendues')).toBeTruthy();
  });
});

describe('page des types : délai et accusé', () => {
  it('la liste donne le délai et sa nature, « Aucun délai » sinon, et l’accusé', async () => {
    render(wrap(<TypesPage />, '/admin/types'));
    expect(await screen.findByText('30 jours ouvrables')).toBeTruthy();
    expect(screen.getByText('Aucun délai')).toBeTruthy();
  });

  it('un nouveau type envoie son délai, sa nature, sa référence légale et son accusé', async () => {
    render(wrap(<TypesPage />, '/admin/types'));
    await screen.findByText('30 jours ouvrables');
    fireEvent.click(screen.getAllByRole('button', { name: /Nouveau type/ })[0]);
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Libellé en français'), { target: { value: 'Demande d’accès' } });
    fireEvent.change(within(dialog).getByLabelText('Délai de réponse (jours)'), { target: { value: '45' } });
    fireEvent.click(within(dialog).getByLabelText('jours ouvrables'));
    fireEvent.change(within(dialog).getByLabelText('Référence légale du délai'), { target: { value: '  Décret fictif  ' } });
    fireEvent.click(within(dialog).getByLabelText(/accusé de réception est envoyé/));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(bodyOf('POST', /\/api\/mail-types$/)).toBeTruthy());
    expect(bodyOf('POST', /\/api\/mail-types$/)).toMatchObject({ entity_id: 1, label_fr: 'Demande d’accès', deadline_days: 45, deadline_kind: 'ouvrable', legal_ref: 'Décret fictif', ack_required: true });
  });

  it('un type sans délai envoie deadline_days null', async () => {
    render(wrap(<TypesPage />, '/admin/types'));
    await screen.findByText('30 jours ouvrables');
    fireEvent.click(screen.getAllByRole('button', { name: /Nouveau type/ })[0]);
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Libellé en français'), { target: { value: 'Libre' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(bodyOf('POST', /\/api\/mail-types$/)).toBeTruthy());
    expect(bodyOf('POST', /\/api\/mail-types$/)).toMatchObject({ deadline_days: null, deadline_kind: 'calendrier', legal_ref: null, ack_required: false });
  });
});

describe('réglages et jours fériés (DeadlinesCard)', () => {
  it('les réglages se chargent, se modifient et partent au serveur', async () => {
    render(wrap(<DeadlinesCard entityId={1} />));
    const reminder = await screen.findByLabelText(/Rappel avant l’échéance/);
    await waitFor(() => expect((reminder as HTMLInputElement).value).toBe('3'));
    fireEvent.change(reminder, { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText(/Escalade au secrétariat/), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(bodyOf('PUT', /deadline-settings\/1$/)).toBeTruthy());
    expect(bodyOf('PUT', /deadline-settings\/1$/)).toEqual({ reminder_days: 5, escalation_days: 2, escalation2_days: 10, rollover: true });
  });

  it('les jours fériés de l’année se lisent avec leur nature ; un jour de fermeture s’ajoute avec son libellé', async () => {
    render(wrap(<DeadlinesCard entityId={1} />));
    expect(await screen.findByText('Ascension')).toBeTruthy();
    expect(screen.getByText('Férié légal')).toBeTruthy();
    expect(screen.getByText('Fermeture')).toBeTruthy();
    expect(calls.find((c) => c.url.startsWith('/api/holidays'))!.url).toContain('entity_id=1');
    const date = screen.getAllByLabelText('Jour').find((e) => e.tagName === 'INPUT')!;
    fireEvent.mouseDown(date);
    fireEvent.change(date, { target: { value: '28/09/2026' } });
    fireEvent.keyDown(date, { key: 'Enter' });
    fireEvent.change(screen.getByLabelText('Libellé en français'), { target: { value: '  Pont fictif  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un jour de fermeture' }));
    await waitFor(() => expect(bodyOf('POST', /\/api\/holidays$/)).toBeTruthy());
    expect(bodyOf('POST', /\/api\/holidays$/)).toEqual({ entity_id: 1, day: '2026-09-28', label_fr: 'Pont fictif', label_nl: null, kind: 'fermeture' });
  });

  it('retirer un jour demande confirmation puis supprime', async () => {
    render(wrap(<DeadlinesCard entityId={1} />));
    await screen.findByText('Ascension');
    fireEvent.click(screen.getAllByRole('button', { name: 'Retirer' })[1]);
    await settle();
    fireEvent.click(screen.getAllByRole('button', { name: 'Retirer' }).slice(-1)[0]);
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE' && c.url === '/api/holidays/2')).toBe(true));
  });
});

describe('cloche : rappels et escalades', () => {
  it('chaque nouvelle nature a son texte, sans objet ni expéditeur', async () => {
    state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'agent', service_ids: [3] }] };
    notifRows = ['rappel', 'echeance', 'escalade', 'escalade_secretariat'].map((kind, i) => ({ id: i + 1, kind, mail_id: 5, mail_number: 'AC-2026-000005', entity_code: 'AC', created_at: '2026-09-10 08:00:00', read_at: null }));
    render(wrap(<NotificationBell />));
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /Notifications/ }));
    expect(await screen.findByText('Rappel : l’échéance approche')).toBeTruthy();
    expect(screen.getByText('Échéance atteinte aujourd’hui')).toBeTruthy();
    expect(screen.getByText('Courrier en retard : escalade')).toBeTruthy();
    expect(screen.getByText('Courrier en retard : escalade au secrétariat')).toBeTruthy();
  });
});
