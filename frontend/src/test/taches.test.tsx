/**
 * Tâches liées à un courrier et mentions à l'écran, version 0.6.0 (CDC CE-072, CE-140) : ce que chaque rôle voit ET ce qu'il ne voit pas.
 * Réponses fictives à la forme exacte de celles du serveur (taches.test.js). Le serveur recontrôle tous les droits ; l'écran ne propose que
 * ce qui sera accepté, et n'envoie une mention que pour des personnes proposées par le serveur.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import dayjs from 'dayjs';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';

const state = vi.hoisted(() => ({ user: { id: 7, email: 'a@exemple.test', first_name: 'Agnès', last_name: 'Fictive', role: 'agent', ui_mode: 'complet',
  entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'secretariat', service_ids: [] }] } as Record<string, unknown>, isAdmin: false }));
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: state.user, loading: false, isAdmin: state.isAdmin, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import TasksCard from '../components/TasksCard';
import TraitementCard from '../components/TraitementCard';
import MailDrawer from '../components/MailDrawer';
import TasksPage from '../pages/TasksPage';

const calls: { method: string; url: string; body?: Record<string, unknown> }[] = [];
let tasksReply: Record<string, unknown>[] = [];
let mineReply: Record<string, unknown>[] = [];
let detail: Record<string, unknown> = {};
const L = (d: string) => dayjs(d).format('L');

const task = (extra: Record<string, unknown> = {}) => ({
  id: 11, mail_id: 5, assignee_id: 8, instruction: 'Vérifier la pièce jointe', due_date: '2026-12-01', status: 'ouverte', late: false,
  assignee_first_name: 'Bruno', assignee_last_name: 'Fictif', created_by_first_name: 'Agnès', created_by_last_name: 'Fictive', done_at: null, can_done: false, can_cancel: false, ...extra,
});
const mail = (extra: Record<string, unknown> = {}) => ({
  id: 5, entity_id: 1, entity_code: 'AC', number: 'AC-2026-000005', year: 2026, seq: 5, received_date: '2026-05-08', registered_at: '2026-05-08 10:00:00', channel: 'courrier',
  sender_contact_id: 3, sender_kind: 'personne', sender_name: 'Exemple', sender_first_name: 'Marie', sender_organisation: null, subject: 'Objet', type_label_fr: 'Demande', type_label_nl: 'Aanvraag',
  urgency: 'normale', status: 'enregistre', confidentiality: 'normal', files_count: 0, created_by_first_name: 'Sec', created_by_last_name: 'Fictif', service_id: 3, rights: { task: true, comment: true }, ...extra,
});

beforeEach(() => {
  calls.length = 0;
  tasksReply = [];
  mineReply = [];
  detail = {};
  state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'secretariat', service_ids: [] }] };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined });
    const reply = (data: unknown, extra: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, ...extra }) });
    if (/^\/api\/mails\/\d+\/people/.test(url)) return reply([{ id: 7, first_name: 'Agnès', last_name: 'Fictive' }, { id: 8, first_name: 'Bruno', last_name: 'Fictif' }, { id: 9, first_name: 'Chloé', last_name: 'Fictive' }]);
    if (/^\/api\/mails\/\d+\/tasks$/.test(url)) return method === 'POST' ? reply({ id: 12 }) : reply(tasksReply);
    if (url.startsWith('/api/tasks/') && url.endsWith('/done')) return reply({ id: 11, status: 'faite' });
    if (url.startsWith('/api/tasks/') && method === 'DELETE') return reply({ id: 11, status: 'annulee' });
    if (url.startsWith('/api/tasks')) return reply(mineReply, { pagination: { total: mineReply.length, limit: 20, offset: 0 } });
    if (/^\/api\/mails\/\d+\/comments$/.test(url)) return reply({ id: 1 });
    if (/^\/api\/mails\/\d+$/.test(url)) return reply({ ...mail(), ...detail, pieces: [], timeline: [], designees: [] });
    if (url.startsWith('/api/entities')) return reply([{ id: 1, code: 'AC', name_fr: 'Administration communale', name_nl: 'Gemeentebestuur', is_active: 1 }], { pagination: { total: 1, limit: 50, offset: 0 } });
    return reply([], { pagination: { total: 0, limit: 20, offset: 0 } });
  }));
});

function Where() { const l = useLocation(); return <div data-testid="where">{l.pathname}{l.search}</div>; }
const wrap = (ui: React.ReactElement, at = '/', lang: 'fr' | 'nl' = 'fr') => (
  <SettingsProvider value={{ settings: FALLBACK_SETTINGS, reload: async () => {} }}>
    <I18nProvider defaultLang={lang}><MemoryRouter initialEntries={[at]}>{ui}<Where /></MemoryRouter></I18nProvider>
  </SettingsProvider>
);
const settle = () => new Promise((r) => setTimeout(r, 200));
const bodyOf = (method: string, re: RegExp) => calls.find((c) => c.method === method && re.test(c.url))?.body;
const pickOption = async (input: HTMLElement, title: string) => {
  fireEvent.mouseDown(input);
  const hit = await waitFor(() => {
    const el = [...document.querySelectorAll('.ant-select-item-option')].find((e) => e.getAttribute('title') === title);
    if (!el) throw new Error(`option « ${title} » introuvable`);
    return el;
  });
  fireEvent.click(hit);
};

describe('carte des tâches (TasksCard)', () => {
  it('rien à montrer sans tâche et sans droit de création', async () => {
    const { container } = render(wrap(<TasksCard mail={mail({ rights: { task: false } }) as never} />));
    await settle();
    expect(container.querySelector('.ant-card')).toBeNull();
    expect(calls.some((c) => c.url.includes('/people'))).toBe(false);
  });

  it('en lecture seule : la consigne, le destinataire, l’échéance, le retard et le statut ; aucun bouton ni formulaire', async () => {
    tasksReply = [task({ late: true, due_date: '2026-05-01' })];
    render(wrap(<TasksCard mail={mail({ rights: { task: false } }) as never} />));
    expect(await screen.findByText('Vérifier la pièce jointe')).toBeTruthy();
    expect(screen.getByText(/Bruno Fictif/)).toBeTruthy();
    expect(screen.getByText(new RegExp(L('2026-05-01')))).toBeTruthy();
    expect(screen.getByText('En retard')).toBeTruthy();
    expect(screen.getByText('Ouverte')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByLabelText('Consigne')).toBeNull();
  });

  it('les boutons suivent les droits annoncés pour chaque tâche', async () => {
    tasksReply = [task({ id: 1, instruction: 'A', can_done: true, can_cancel: false }), task({ id: 2, instruction: 'B', can_done: true, can_cancel: true }), task({ id: 3, instruction: 'C', can_done: false, can_cancel: false })];
    render(wrap(<TasksCard mail={mail({ rights: { task: false } }) as never} />));
    await screen.findByText('A');
    expect(screen.getAllByRole('button', { name: 'Terminée' })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: 'Annuler la tâche' })).toHaveLength(1);
  });

  it('« Terminée » appelle le serveur ; « Annuler » demande confirmation d’abord', async () => {
    tasksReply = [task({ can_done: true, can_cancel: true })];
    render(wrap(<TasksCard mail={mail({ rights: { task: false } }) as never} />));
    await screen.findByText('Vérifier la pièce jointe');
    fireEvent.click(screen.getByRole('button', { name: 'Terminée' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.url === '/api/tasks/11/done')).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Annuler la tâche' }));
    await settle();
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    fireEvent.click(screen.getAllByRole('button', { name: 'Annuler la tâche' }).slice(-1)[0]);
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE' && c.url === '/api/tasks/11')).toBe(true));
  });

  it('une tâche annulée se lit barrée, sans bouton', async () => {
    tasksReply = [task({ status: 'annulee' })];
    render(wrap(<TasksCard mail={mail({ rights: { task: false } }) as never} />));
    const text = await screen.findByText('Vérifier la pièce jointe');
    expect(text.style.textDecoration).toBe('line-through');
    expect(screen.getByText('Annulée')).toBeTruthy();
  });

  it('avec le droit de création : formulaire ; sans destinataire ni consigne, rien n’est envoyé', async () => {
    render(wrap(<TasksCard mail={mail() as never} />));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/people'))).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Créer la tâche' }));
    await settle();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    expect(document.querySelectorAll('.ant-form-item-explain-error').length).toBeGreaterThan(0);
  });

  it('une tâche part avec son destinataire, sa consigne nettoyée et son échéance ; la liste est relue', async () => {
    render(wrap(<TasksCard mail={mail() as never} />));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/people'))).toBe(true));
    await pickOption(screen.getByLabelText('Confier la tâche à'), 'Bruno Fictif');
    fireEvent.change(screen.getByLabelText('Consigne'), { target: { value: '  Appeler l’expéditeur  ' } });
    const date = screen.getByLabelText('À faire pour le (facultatif)');
    fireEvent.mouseDown(date);
    fireEvent.change(date, { target: { value: dayjs().add(2, 'day').format('DD/MM/YYYY') } });
    fireEvent.keyDown(date, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Créer la tâche' }));
    await waitFor(() => expect(bodyOf('POST', /\/tasks$/)).toBeTruthy());
    expect(bodyOf('POST', /\/tasks$/)).toEqual({ assignee_id: 8, instruction: 'Appeler l’expéditeur', due_date: dayjs().add(2, 'day').format('YYYY-MM-DD') });
    await waitFor(() => expect(calls.filter((c) => c.method === 'GET' && /\/tasks$/.test(c.url)).length).toBeGreaterThan(1));
  });

  it('la fiche montre la carte des tâches pour un courrier normal, pas pour un pli confidentiel ni un courrier annulé', async () => {
    const draw = async (m: Record<string, unknown>) => {
      detail = m;
      const r = render(wrap(<MailDrawer mail={m as never} onClose={() => {}} onChanged={() => {}} />));
      await settle();
      const has = !!document.body.textContent?.includes('Créer la tâche');
      r.unmount();
      return has;
    };
    expect(await draw(mail())).toBe(true);
    expect(await draw(mail({ confidentiality: 'confidentiel' }))).toBe(false);
    expect(await draw(mail({ status: 'annule' }))).toBe(false);
  });
});

describe('Mes tâches (TasksPage)', () => {
  const row = (extra: Record<string, unknown> = {}) => ({
    id: 11, mail_id: 5, mail_number: 'AC-2026-000005', entity_code: 'AC', instruction: 'Vérifier la pièce jointe', due_date: '2026-05-01', status: 'ouverte', late: true,
    assignee_first_name: 'Agnès', assignee_last_name: 'Fictive', created_by_first_name: 'Bruno', created_by_last_name: 'Fictif', ...extra,
  });

  it('par défaut : mes tâches ouvertes ; numéro, consigne, date, retard, auteur, boutons', async () => {
    mineReply = [row()];
    render(wrap(<TasksPage />, '/taches'));
    expect(await screen.findByText('AC-2026-000005')).toBeTruthy();
    const u = new URL(calls.find((c) => c.url.startsWith('/api/tasks'))!.url, 'http://x');
    expect([u.searchParams.get('status'), u.searchParams.get('scope')]).toEqual(['ouverte', 'assigned']);
    expect(screen.getByText('Vérifier la pièce jointe')).toBeTruthy();
    expect(screen.getByText('En retard')).toBeTruthy();
    expect(screen.getByText('Bruno Fictif')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ouvrir le courrier' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Terminée' }).length).toBeGreaterThan(0);
  });

  it('sans tâche, un message dit simplement qu’il n’y en a pas', async () => {
    render(wrap(<TasksPage />, '/taches'));
    expect(await screen.findByText('Aucune tâche ici.')).toBeTruthy();
  });

  it('les filtres de statut et de portée se gardent dans l’adresse et partent au serveur', async () => {
    mineReply = [row()];
    render(wrap(<TasksPage />, '/taches'));
    await screen.findByText('AC-2026-000005');
    fireEvent.click(screen.getByLabelText('Créées par moi'));
    await waitFor(() => expect(calls.some((c) => c.url.includes('scope=created'))).toBe(true));
    expect(screen.getByTestId('where').textContent).toContain('portee=created');
    expect(screen.getAllByText('Pour').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Terminée' })).toBeNull();
    fireEvent.click(screen.getAllByLabelText('Tous').slice(-1)[0]);
    await waitFor(() => expect(calls.some((c) => c.url.includes('status=toutes'))).toBe(true));
  });

  it('« Terminée » appelle le serveur ; « Ouvrir le courrier » mène à la fiche', async () => {
    mineReply = [row()];
    render(wrap(<TasksPage />, '/taches'));
    await screen.findByText('AC-2026-000005');
    fireEvent.click(screen.getAllByRole('button', { name: 'Terminée' }).find((b) => b.closest('td'))!);
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.url === '/api/tasks/11/done')).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir le courrier' }));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/bannettes?entite=AC&courrier=5'));
  });
});

describe('mentions dans un commentaire (TraitementCard)', () => {
  const card = () => render(wrap(<TraitementCard mail={{ id: 5, entity_id: 1, status: 'en_traitement', timeline: [], rights: { comment: true } } as never} onChanged={() => {}} />));
  const chooseScope = async (label: 'Le service traitant' | "Toute l'entité") => {
    fireEvent.click(screen.getByLabelText(label));
    await waitFor(() => expect(calls.some((c) => c.url.includes(`/people?scope=${label === 'Le service traitant' ? 'service' : 'entity'}`))).toBe(true));
  };

  it('tant que la portée n’est pas choisie, le champ est grisé et rien n’est demandé au serveur', async () => {
    card();
    await settle();
    expect(screen.getByLabelText('Mentionner (facultatif)').hasAttribute('disabled')).toBe(true);
    expect(calls.some((c) => c.url.includes('/people'))).toBe(false);
    expect(screen.getByText('Choisissez d’abord qui voit le commentaire')).toBeTruthy();
  });

  it('les personnes proposées dépendent de la portée du commentaire ; moi-même n’y figure pas', async () => {
    card();
    await chooseScope('Le service traitant');
    await chooseScope("Toute l'entité");
    fireEvent.mouseDown(screen.getByLabelText('Mentionner (facultatif)'));
    await waitFor(() => expect([...document.querySelectorAll('.ant-select-item-option')].length).toBe(2));
    expect([...document.querySelectorAll('.ant-select-item-option')].map((e) => e.getAttribute('title'))).toEqual(['Bruno Fictif', 'Chloé Fictive']);
  });

  it('une mention part avec le commentaire ; sans mention, aucun champ mention_ids', async () => {
    card();
    await chooseScope('Le service traitant');
    fireEvent.change(screen.getByLabelText('Votre commentaire'), { target: { value: 'Sans mention' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter le commentaire' }));
    await waitFor(() => expect(bodyOf('POST', /comments$/)).toBeTruthy());
    expect(bodyOf('POST', /comments$/)).toEqual({ scope: 'service', body: 'Sans mention' });
    calls.length = 0;
    await chooseScope('Le service traitant');
    await pickOption(screen.getByLabelText('Mentionner (facultatif)'), 'Bruno Fictif');
    fireEvent.change(screen.getByLabelText('Votre commentaire'), { target: { value: '  Avec mention  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter le commentaire' }));
    await waitFor(() => expect(bodyOf('POST', /comments$/)).toBeTruthy());
    expect(bodyOf('POST', /comments$/)).toEqual({ scope: 'service', body: 'Avec mention', mention_ids: [8] });
  });

  it('changer la portée efface les mentions choisies : elles ne liraient peut-être plus le commentaire', async () => {
    card();
    await chooseScope('Le service traitant');
    await pickOption(screen.getByLabelText('Mentionner (facultatif)'), 'Bruno Fictif');
    expect(document.querySelector('.ant-select-selection-item')).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Toute l'entité"));
    await waitFor(() => expect(document.querySelector('.ant-select-selection-item')).toBeNull());
  });

  it('sans le droit de commenter, ni formulaire ni appel à la liste des personnes', async () => {
    render(wrap(<TraitementCard mail={{ id: 5, entity_id: 1, status: 'en_traitement', timeline: [], rights: { comment: false } } as never} onChanged={() => {}} />));
    await settle();
    expect(screen.queryByLabelText('Mentionner (facultatif)')).toBeNull();
    expect(calls.some((c) => c.url.includes('/people'))).toBe(false);
  });
});
