/**
 * Courrier sortant à l'écran, version 0.6.0 (CDC CE-013, CE-014, CE-100 à CE-106) : ce que chaque rôle voit ET ne voit pas ; motifs
 * obligatoires ; recommandé sans suivi refusé ; eBox indisponible ; « Répondre » ; modèles de lettre et circuit. Réponses fictives à la forme
 * exacte de celles du serveur (sortant.test.js).
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import dayjs from 'dayjs';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';

const state = vi.hoisted(() => ({ user: { id: 7, email: 'a@exemple.test', first_name: 'Agnès', last_name: 'Fictive', role: 'agent', ui_mode: 'complet',
  entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'agent', service_ids: [3] }], substituting: [] } as Record<string, unknown>, isAdmin: false }));
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: state.user, loading: false, isAdmin: state.isAdmin, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import OutgoingPage from '../pages/OutgoingPage';
import ReplyCard from '../components/ReplyCard';
import LetterSettingsCard from '../components/LetterSettingsCard';
import TraitementCard from '../components/TraitementCard';

const calls: { method: string; url: string; body?: Record<string, unknown> }[] = [];
let rows: Record<string, unknown>[] = [];
let detail: Record<string, unknown> = {};
let required = false;

const base = (extra: Record<string, unknown> = {}) => ({
  id: 5, entity_id: 1, entity_code: 'AC', service_id: 3, service_name_fr: 'Service fictif', service_name_nl: null, number: null, status: 'brouillon', in_reply_to: null, in_reply_to_number: null,
  recipient_contact_id: 9, recipient_kind: 'personne', recipient_name: 'Dupont', recipient_first_name: 'Marie', recipient_organisation: null, lang: 'fr', subject: 'Objet fictif', your_reference: null,
  author_id: 7, author_first_name: 'Agnès', author_last_name: 'Fictive', sent_at: null, send_mode: null, tracking_number: null, return_reason: null, abandon_reason: null, created_at: '2026-11-20 10:00:00', updated_at: '2026-11-24 10:00:00', ...extra,
});
const full = (extra: Record<string, unknown> = {}, rights: Record<string, boolean> = {}) => ({ ...base(extra), body: 'Texte fictif', signer: null, validation_required: required,
  timeline: [{ id: 1, type: 'creation', reason: null, at: '2026-11-20 10:00:00', author_first_name: 'Agnès', author_last_name: 'Fictive' }],
  rights: { edit: false, submit: false, abandon: false, validate: false, return: false, send: false, pdf: true, ...rights } });
const L = (d: string) => dayjs(d).format('L');

beforeEach(() => {
  calls.length = 0;
  rows = [];
  required = false;
  detail = full({}, { edit: true, submit: true, abandon: true });
  state.isAdmin = false;
  state.user = { ...state.user, entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'agent', service_ids: [3] }] };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined });
    const reply = (data: unknown, extra: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, ...extra }) });
    if (url.startsWith('/api/entities')) return reply([{ id: 1, code: 'AC', name_fr: 'Administration communale', name_nl: 'Gemeentebestuur', is_active: 1 }], { pagination: { total: 1, limit: 50, offset: 0 } });
    if (url.startsWith('/api/services')) return reply([{ id: 3, name_fr: 'Service fictif', name_nl: null }], { pagination: { total: 1, limit: 200, offset: 0 } });
    if (url.startsWith('/api/contacts')) return reply([{ id: 9, kind: 'personne', name: 'Dupont', first_name: 'Marie', organisation: null, city: null, lang: 'fr', is_active: 1 }], { pagination: { total: 1, limit: 20, offset: 0 } });
    if (/\/api\/outgoing\/\d+\/pdf/.test(url)) return { ok: true, status: 200, statusText: 'OK', headers: { get: () => 'attachment; filename="brouillon-5.pdf"' }, blob: async () => new Blob(['%PDF-']) };
    if (/\/api\/outgoing\/\d+\/(submit|validate|return|abandon|send)$/.test(url)) return reply(full({ status: 'valide', number: 'D-AC-2026-000001' }));
    if (/^\/api\/outgoing\/\d+$/.test(url) && method === 'PUT') return reply(detail);
    if (/^\/api\/outgoing\/\d+$/.test(url)) return reply(detail);
    if (url.startsWith('/api/outgoing?') || url === '/api/outgoing') return method === 'POST' ? reply(base({ id: 8 })) : reply(rows, { pagination: { total: rows.length, limit: 50, offset: 0 } });
    if (url.startsWith('/api/letter-templates') && method === 'PUT') return reply({ entity_id: 1, lang: 'fr', header: '', footer: '', closing: 'x', signature: '', is_default: false });
    if (url.startsWith('/api/letter-templates')) return reply([{ entity_id: 1, lang: 'fr', header: '', footer: '', closing: 'Avec nos salutations distinguées,', signature: '', is_default: true }, { entity_id: 1, lang: 'nl', header: '', footer: '', closing: 'Hoogachtend,', signature: '', is_default: true }]);
    if (url.startsWith('/api/outgoing-settings') && method === 'PUT') { required = true; return reply({ entity_id: 1, validation_required: true }); }
    if (url.startsWith('/api/outgoing-settings')) return reply({ entity_id: 1, validation_required: required });
    return reply([], { pagination: { total: 0, limit: 20, offset: 0 } });
  }));
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() }));
});

function Where() { const l = useLocation(); return <div data-testid="where">{l.pathname}{l.search}</div>; }
const wrap = (ui: React.ReactElement, at = '/sortant', lang: 'fr' | 'nl' = 'fr') => (
  <SettingsProvider value={{ settings: FALLBACK_SETTINGS, reload: async () => {} }}><I18nProvider defaultLang={lang}><MemoryRouter initialEntries={[at]}>{ui}<Where /></MemoryRouter></I18nProvider></SettingsProvider>
);
const settle = () => new Promise((r) => setTimeout(r, 200));
const bodyOf = (method: string, re: RegExp) => calls.find((c) => c.method === method && re.test(c.url))?.body;
const openRow = async (n = 'Sans numéro') => { fireEvent.click(await screen.findByText(n)); return screen.findByRole('dialog'); };
const btn = (d: HTMLElement, name: string) => within(d).queryByRole('button', { name });
const pickOption = async (input: HTMLElement, title: string) => {
  fireEvent.mouseDown(input);
  const hit = await waitFor(() => {
    const id = input.getAttribute('aria-controls');
    const menu = id ? document.getElementById(id)?.closest('.ant-select-dropdown') : null;
    const el = menu && [...menu.querySelectorAll('.ant-select-item-option')].find((e) => (e.textContent || '').includes(title));
    if (!el) throw new Error(`option « ${title} » introuvable`);
    return el;
  });
  fireEvent.click(hit);
};

describe('liste du courrier sortant', () => {
  it('numéro ou « Sans numéro », statut, destinataire, objet, service, rédacteur ; la demande porte l’entité', async () => {
    rows = [base(), base({ id: 6, number: 'D-AC-2026-000003', status: 'envoye' })];
    render(wrap(<OutgoingPage />));
    expect(await screen.findByText('Sans numéro')).toBeTruthy();
    expect(screen.getByText('D-AC-2026-000003')).toBeTruthy();
    expect(screen.getByText('Brouillon')).toBeTruthy();
    expect(screen.getByText('Envoyé')).toBeTruthy();
    expect(screen.getAllByText('Dupont Marie').length).toBe(2);
    expect(screen.getAllByText('Service fictif').length).toBe(2);
    expect(calls.find((c) => c.url.startsWith('/api/outgoing?'))!.url).toContain('entity_id=1');
  });

  it('une liste vide se dit ; le filtre de statut et la recherche passent dans l’adresse et dans la demande', async () => {
    render(wrap(<OutgoingPage />));
    expect(await screen.findByText('Aucun courrier sortant.')).toBeTruthy();
    await pickOption(screen.getByRole('combobox', { name: 'Statut' }), 'En validation');
    await waitFor(() => expect(calls.some((c) => c.url.includes('status=en_validation'))).toBe(true));
    expect(screen.getByTestId('where').textContent).toContain('statut=en_validation');
    const search = screen.getByLabelText('Rechercher (numéro, objet, destinataire)', { selector: 'input' });
    fireEvent.change(search, { target: { value: ' Dupont ' } });
    fireEvent.keyDown(search, { key: 'Enter', keyCode: 13 });
    await waitFor(() => expect(calls.some((c) => c.url.includes('q=Dupont'))).toBe(true));
  });

  it('un refus du serveur s’affiche', async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockImplementation(async (url: string) => (url.startsWith('/api/entities')
      ? { ok: true, status: 200, statusText: 'OK', json: async () => ({ data: [{ id: 1, code: 'AC', name_fr: 'A', name_nl: 'B', is_active: 1 }], meta: { envelope: 1 }, pagination: { total: 1, limit: 50, offset: 0 } }) }
      : { ok: false, status: 403, statusText: 'No', json: async () => ({ error: true, code: 'FORBIDDEN', message: 'Accès refusé.' }) }));
    render(wrap(<OutgoingPage />));
    expect(await screen.findByText('Accès refusé.')).toBeTruthy();
  });
});

describe('nouveau courrier sortant', () => {
  it('sans destinataire ni objet, rien n’est envoyé ; avec eux, le brouillon part avec l’entité', async () => {
    render(wrap(<OutgoingPage />));
    fireEvent.click(await screen.findByRole('button', { name: /Nouveau courrier sortant/ }));
    const d = await screen.findByRole('dialog');
    fireEvent.click(within(d).getByRole('button', { name: 'Créer le brouillon' }));
    await settle();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    const picker = within(d).getByLabelText('Destinataire', { selector: 'input' });
    fireEvent.change(picker, { target: { value: 'Du' } });
    await pickOption(picker, 'Dupont Marie');
    fireEvent.change(within(d).getByLabelText('Objet'), { target: { value: '  Réponse fictive  ' } });
    fireEvent.change(within(d).getByLabelText('Texte de la lettre'), { target: { value: 'Bonjour' } });
    fireEvent.click(within(d).getByRole('button', { name: 'Créer le brouillon' }));
    await waitFor(() => expect(bodyOf('POST', /^\/api\/outgoing$/)).toBeTruthy());
    expect(bodyOf('POST', /^\/api\/outgoing$/)).toMatchObject({ entity_id: 1, recipient_contact_id: 9, subject: 'Réponse fictive', body: 'Bonjour', lang: 'fr' });
  });
});

describe('fiche d’un courrier sortant : les boutons suivent les droits', () => {
  it('brouillon de l’auteur : enregistrer, valider et numéroter, abandonner, PDF ; pas de validation ni d’envoi', async () => {
    rows = [base()];
    render(wrap(<OutgoingPage />));
    const d = await openRow();
    await within(d).findByText('Brouillon', { selector: '.ant-tag' });
    for (const n of ['Enregistrer le brouillon', 'Valider et numéroter', 'Abandonner le brouillon', 'Télécharger la lettre PDF']) expect(btn(d, n), n).toBeTruthy();
    for (const n of ['Valider', 'Renvoyer en brouillon', 'Envoyer']) expect(btn(d, n), n).toBeNull();
  });

  it('avec circuit et service : « Soumettre à validation » à la place de « Valider et numéroter »', async () => {
    required = true;
    detail = full({}, { edit: true, submit: true, abandon: true });
    rows = [base()];
    render(wrap(<OutgoingPage />));
    const d = await openRow();
    expect(await within(d).findByRole('button', { name: 'Soumettre à validation' })).toBeTruthy();
    expect(btn(d, 'Valider et numéroter')).toBeNull();
  });

  it('un autre membre du service lit sans pouvoir modifier : formulaire grisé, aucun bouton d’action', async () => {
    detail = full({ author_id: 99 }, {});
    rows = [base({ author_id: 99 })];
    render(wrap(<OutgoingPage />));
    const d = await openRow();
    await within(d).findByText('Brouillon', { selector: '.ant-tag' });
    expect((within(d).getByLabelText('Objet') as HTMLTextAreaElement).disabled).toBe(true);
    for (const n of ['Enregistrer le brouillon', 'Valider et numéroter', 'Abandonner le brouillon', 'Envoyer', 'Valider']) expect(btn(d, n), n).toBeNull();
    expect(btn(d, 'Télécharger la lettre PDF')).toBeTruthy();
  });

  it('en validation, pour le responsable : valider ou renvoyer ; le renvoi exige un motif', async () => {
    detail = full({ status: 'en_validation' }, { validate: true, return: true });
    rows = [base({ status: 'en_validation' })];
    render(wrap(<OutgoingPage />));
    const d = await openRow();
    fireEvent.click(await within(d).findByRole('button', { name: 'Renvoyer en brouillon' }));
    const m = (await screen.findAllByRole('dialog')).slice(-1)[0];
    const ok = within(m).getByRole('button', { name: 'Confirmer' });
    expect(ok.hasAttribute('disabled')).toBe(true);
    fireEvent.change(within(m).getByLabelText('Motif'), { target: { value: '   ' } });
    expect(ok.hasAttribute('disabled')).toBe(true);
    fireEvent.change(within(m).getByLabelText('Motif'), { target: { value: '  Reformuler  ' } });
    expect(ok.hasAttribute('disabled')).toBe(false);
    fireEvent.click(ok);
    await waitFor(() => expect(bodyOf('POST', /\/return$/)).toEqual({ reason: 'Reformuler' }));
  });

  it('valider appelle le serveur, qui donne le numéro', async () => {
    detail = full({ status: 'en_validation' }, { validate: true, return: true });
    rows = [base({ status: 'en_validation' })];
    render(wrap(<OutgoingPage />));
    const d = await openRow();
    fireEvent.click(await within(d).findByRole('button', { name: 'Valider' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && /\/validate$/.test(c.url))).toBe(true));
    expect(await screen.findByText('D-AC-2026-000001')).toBeTruthy();
  });

  it('un brouillon renvoyé montre le motif du responsable ; un abandon montre le sien', async () => {
    detail = full({ return_reason: 'Reformuler le second paragraphe' }, { edit: true, submit: true, abandon: true });
    rows = [base()];
    const { unmount } = render(wrap(<OutgoingPage />));
    await openRow();
    expect(await screen.findByText(/Renvoyé par le responsable : Reformuler le second paragraphe/)).toBeTruthy();
    unmount();
    detail = full({ status: 'abandonne', abandon_reason: 'Plus nécessaire' }, {});
    rows = [base({ status: 'abandonne' })];
    render(wrap(<OutgoingPage />));
    await openRow('Sans numéro');
    expect(await screen.findByText(/Abandonné : Plus nécessaire/)).toBeTruthy();
  });

  it('abandonner exige un motif', async () => {
    rows = [base()];
    render(wrap(<OutgoingPage />));
    const d = await openRow();
    fireEvent.click(await within(d).findByRole('button', { name: 'Abandonner le brouillon' }));
    const m = (await screen.findAllByRole('dialog')).slice(-1)[0];
    expect(within(m).getByRole('button', { name: 'Confirmer' }).hasAttribute('disabled')).toBe(true);
    fireEvent.change(within(m).getByLabelText('Motif'), { target: { value: 'Sans suite' } });
    fireEvent.click(within(m).getByRole('button', { name: 'Confirmer' }));
    await waitFor(() => expect(bodyOf('POST', /\/abandon$/)).toEqual({ reason: 'Sans suite' }));
  });

  it('envoi : eBox indisponible ; un recommandé exige son suivi ; la poste part avec son mode', async () => {
    detail = full({ status: 'valide', number: 'D-AC-2026-000001' }, { send: true });
    rows = [base({ status: 'valide', number: 'D-AC-2026-000001' })];
    render(wrap(<OutgoingPage />));
    const d = await openRow('D-AC-2026-000001');
    fireEvent.click(await within(d).findByRole('button', { name: 'Envoyer' }));
    const m = (await screen.findAllByRole('dialog')).slice(-1)[0];
    expect((within(m).getByLabelText(/eBox/) as HTMLInputElement).disabled).toBe(true);
    const ok = within(m).getByRole('button', { name: 'Envoyer' });
    fireEvent.click(within(m).getByLabelText('Recommandé'));
    expect(ok.hasAttribute('disabled')).toBe(true);
    fireEvent.change(within(m).getByLabelText(/Numéro de suivi/), { target: { value: ' RR123 ' } });
    expect(ok.hasAttribute('disabled')).toBe(false);
    fireEvent.click(within(m).getByLabelText('Poste ordinaire'));
    fireEvent.click(ok);
    await waitFor(() => expect(bodyOf('POST', /\/send$/)).toEqual({ mode: 'poste', tracking_number: 'RR123' }));
  });

  it('un courrier envoyé montre sa date, son mode et son suivi, et n’offre plus que la lettre PDF', async () => {
    detail = full({ status: 'envoye', number: 'D-AC-2026-000004', sent_at: '2026-11-24 10:00:00', send_mode: 'recommande', tracking_number: 'RR9' }, {});
    rows = [base({ status: 'envoye', number: 'D-AC-2026-000004' })];
    render(wrap(<OutgoingPage />));
    const d = await openRow('D-AC-2026-000004');
    expect(await within(d).findByText(new RegExp(`Envoyé le ${L('2026-11-24')} · Recommandé · RR9`))).toBeTruthy();
    for (const n of ['Envoyer', 'Valider', 'Abandonner le brouillon', 'Enregistrer le brouillon']) expect(btn(d, n), n).toBeNull();
  });

  it('la lettre PDF se télécharge ; l’historique se lit', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    rows = [base()];
    render(wrap(<OutgoingPage />));
    const d = await openRow();
    expect(await within(d).findByText('Brouillon créé')).toBeTruthy();
    fireEvent.click(within(d).getByRole('button', { name: 'Télécharger la lettre PDF' }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(calls.some((c) => /\/api\/outgoing\/5\/pdf/.test(c.url))).toBe(true);
    click.mockRestore();
  });

  it('l’adresse « ouvrir » ouvre directement la fiche (après « Répondre »)', async () => {
    rows = [base()];
    render(wrap(<OutgoingPage />, '/sortant?entite=AC&ouvrir=5'));
    await screen.findByRole('dialog');
    await waitFor(() => expect(calls.some((c) => c.url === '/api/outgoing/5')).toBe(true));
  });
});

describe('« Répondre » sur un courrier reçu', () => {
  const mail = (extra: Record<string, unknown> = {}) => ({ id: 12, entity_code: 'AC', rights: { reply: true }, answered_at: null, ...extra });

  it('ni droit ni réponse envoyée : pas de carte', () => {
    const { container } = render(wrap(<ReplyCard mail={mail({ rights: { reply: false } }) as never} />));
    expect(container.querySelector('.ant-card')).toBeNull();
  });

  it('le bouton crée le brouillon lié et ouvre le courrier sortant dans la bonne entité', async () => {
    render(wrap(<ReplyCard mail={mail() as never} />, '/registre'));
    fireEvent.click(screen.getByRole('button', { name: 'Répondre' }));
    await waitFor(() => expect(bodyOf('POST', /^\/api\/outgoing$/)).toEqual({ in_reply_to: 12 }));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/sortant?ouvrir=8&entite=AC'));
  });

  it('« Répondu le … » se lit même sans le droit de répondre', () => {
    render(wrap(<ReplyCard mail={mail({ rights: { reply: false }, answered_at: '2026-11-24 10:00:00' }) as never} />));
    expect(screen.getByText(`Répondu le ${L('2026-11-24')}`)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Répondre' })).toBeNull();
  });

  it('un refus du serveur s’affiche et on reste sur la fiche', async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockImplementation(async () => ({ ok: false, status: 403, statusText: 'No', json: async () => ({ error: true, code: 'FORBIDDEN', message: 'Accès refusé.' }) }));
    render(wrap(<ReplyCard mail={mail() as never} />, '/registre'));
    fireEvent.click(screen.getByRole('button', { name: 'Répondre' }));
    expect(await screen.findByText('Accès refusé.')).toBeTruthy();
    expect(screen.getByTestId('where').textContent).toBe('/registre');
  });
});

describe('lettre et circuit d’une entité', () => {
  it('le circuit s’active par un interrupteur ; les deux langues ont leur modèle', async () => {
    render(wrap(<LetterSettingsCard entityId={1} />));
    expect(await screen.findByText('Lettre et circuit du courrier sortant')).toBeTruthy();
    const sw = screen.getByRole('switch', { name: /Faire valider les courriers sortants/ });
    expect(sw.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(sw);
    await waitFor(() => expect(bodyOf('PUT', /outgoing-settings\/1$/)).toEqual({ validation_required: true }));
    expect(screen.getByText('Français')).toBeTruthy();
    expect(screen.getByText('Néerlandais')).toBeTruthy();
  });

  it('le modèle s’enregistre pour la langue de l’onglet', async () => {
    render(wrap(<LetterSettingsCard entityId={1} />));
    const closing = await screen.findByLabelText('Formule finale');
    // Le formulaire reçoit le modèle après son premier affichage : on attend la valeur avant de la modifier.
    await waitFor(() => expect((closing as HTMLInputElement).value).toBe('Avec nos salutations distinguées,'));
    fireEvent.change(closing, { target: { value: 'Cordialement,' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Enregistrer' })[0]);
    await waitFor(() => expect(bodyOf('PUT', /letter-templates\/1\/fr$/)).toMatchObject({ closing: 'Cordialement,' }));
  });
});

describe('historique du courrier reçu', () => {
  it('une réponse envoyée se lit avec son numéro de départ et son mode', () => {
    const m = { id: 5, entity_id: 1, status: 'enregistre', rights: {}, timeline: [
      { type: 'reponse', id: 1, at: '2026-11-24 10:00:00', number: 'D-AC-2026-000007', send_mode: 'poste', author_first_name: 'Agnès', author_last_name: 'Fictive' },
      { type: 'enregistrement', id: 5, at: '2026-11-20 10:00:00', author_first_name: 'Sec', author_last_name: 'Fictif' }] };
    render(wrap(<TraitementCard mail={m as never} onChanged={() => {}} />));
    expect(screen.getByText('Réponse envoyée')).toBeTruthy();
    expect(screen.getByText(/D-AC-2026-000007 · Poste ordinaire/)).toBeTruthy();
  });
});
