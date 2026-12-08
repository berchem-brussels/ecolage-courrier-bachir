/**
 * Accusé de réception, messages préparés, modèles et messagerie sortante à l'écran, version 0.6.0 (CDC CE-090, CE-091, CE-095, CL-005) :
 * ce que le registre voit ET ce qu'un autre rôle ne voit pas. Réponses fictives à la forme exacte de celles du serveur (accuses.test.js).
 * Le serveur recontrôle tous les droits ; l'écran ne propose que ce qui sera accepté, et ne montre jamais le mot de passe de messagerie.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';

const state = vi.hoisted(() => ({ user: { id: 7, email: 'a@exemple.test', first_name: 'Agnès', last_name: 'Fictive', role: 'admin', ui_mode: 'complet',
  entity_roles: [{ entity_id: 1, entity_code: 'AC', role: 'gestionnaire', service_ids: [] }] } as Record<string, unknown>, isAdmin: true }));
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: state.user, loading: false, isAdmin: state.isAdmin, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import AckCard from '../components/AckCard';
import MailSettingsCard from '../components/MailSettingsCard';
import TemplatesCard from '../components/TemplatesCard';
import EntitiesPage from '../pages/EntitiesPage';

const calls: { method: string; url: string; body?: Record<string, unknown> }[] = [];
let preview: Record<string, unknown> = {};
let settings: Record<string, unknown> = {};
let sendFails = false;
let templates: Record<string, unknown>[] = [];

const mkPreview = (extra: Record<string, unknown> = {}) => ({
  code: 'accuse', lang: 'fr', subject: 'Accusé de réception de votre courrier (AC-2026-000005)', body: 'Madame, Monsieur,\n\nNous avons bien reçu votre courrier.', to: 'marie@exemple.test', sender_name: 'Marie Dupont',
  ack_status: 'a_envoyer', ack_at: null, can_email: true, can_pdf: true, mail_ready: true, address: [], ...extra,
});
const mail = (extra: Record<string, unknown> = {}) => ({ id: 5, entity_id: 1, number: 'AC-2026-000005', status: 'enregistre', ack_status: 'a_envoyer', ack_at: null, rights: { message: true }, ...extra });
const tpl = (id: number, code: string, lang: string, extra: Record<string, unknown> = {}) => ({
  id, entity_id: 1, code, lang, subject: `Sujet ${code} ${lang}`, body: `Corps ${code} ${lang} {{numero}}`, fields: ['entite', 'numero', 'date_reception'], is_default: true, updated_at: '2026-11-24', ...extra,
});

beforeEach(() => {
  calls.length = 0;
  preview = mkPreview();
  sendFails = false;
  settings = { transport: 'smtp', smtp_host: 'smtp.exemple.test', smtp_port: 587, smtp_secure: 'starttls', smtp_user: 'compte', password_set: true, from_address: 'courrier@exemple.test', from_name: 'Courrier', ready: true };
  templates = ['accuse', 'transfert', 'transmission', 'pieces'].flatMap((c, i) => [tpl(i * 2 + 1, c, 'fr'), tpl(i * 2 + 2, c, 'nl')]);
  state.isAdmin = true;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined });
    const reply = (data: unknown, extra: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, ...extra }) });
    const err = (status: number, code: string, message: string, details?: unknown) => ({ ok: false, status, statusText: 'Err', json: async () => ({ error: true, code, message, details }) });
    if (/\/api\/mails\/\d+\/message/.test(url)) return reply({ ...preview, lang: new URL(url, 'http://x').searchParams.get('lang') || preview.lang });
    if (/\/api\/mails\/\d+\/ack\/send/.test(url)) return sendFails ? err(502, 'MAIL_SEND_FAILED', 'Le message n’a pas pu être envoyé.') : reply({ id: 5, ack_status: 'envoye', ack_at: '2026-11-24 10:00:00' });
    if (/\/api\/mails\/\d+\/ack\.pdf/.test(url)) return { ok: true, status: 200, statusText: 'OK', headers: { get: () => 'attachment; filename="accuse-AC-2026-000005.pdf"' }, blob: async () => new Blob(['%PDF-']) };
    if (/^\/api\/mails\/\d+$/.test(url)) return reply(mail({ ack_status: 'envoye' }));
    if (url === '/api/settings/mail/test') return sendFails ? err(502, 'MAIL_SEND_FAILED', 'Le message n’a pas pu être envoyé.') : reply({ sent: true });
    if (url === '/api/settings/mail') return reply(settings);
    if (url.startsWith('/api/message-templates') && method === 'GET') return reply(templates);
    if (url.startsWith('/api/message-templates') && method === 'PUT') return url.endsWith('/1') && (init?.body as string).includes('{{inconnu}}') ? err(400, 'TEMPLATE_FIELD', 'Champ inconnu dans le modèle : ', ['{{inconnu}}']) : reply(tpl(1, 'accuse', 'fr', { is_default: false }));
    if (url.startsWith('/api/message-templates') && method === 'DELETE') return reply(tpl(1, 'accuse', 'fr'));
    if (url.startsWith('/api/entities') && method === 'PUT') return reply({ id: 1 });
    if (url.startsWith('/api/entities')) return reply([{ id: 1, code: 'AC', name_fr: 'Administration communale', name_nl: 'Gemeentebestuur', contact: 'Accueil : 02 111 11 11', is_active: 1 }], { pagination: { total: 1, limit: 50, offset: 0 } });
    if (url.startsWith('/api/registers')) return reply([], { pagination: { total: 0, limit: 50, offset: 0 } });
    return reply([], { pagination: { total: 0, limit: 50, offset: 0 } });
  }));
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() }));
});

const wrap = (ui: React.ReactElement, lang: 'fr' | 'nl' = 'fr') => (
  <SettingsProvider value={{ settings: FALLBACK_SETTINGS, reload: async () => {} }}><I18nProvider defaultLang={lang}><MemoryRouter>{ui}</MemoryRouter></I18nProvider></SettingsProvider>
);
const settle = () => new Promise((r) => setTimeout(r, 200));
const bodyOf = (method: string, re: RegExp) => calls.find((c) => c.method === method && re.test(c.url))?.body;
const urlOf = (re: RegExp) => calls.filter((c) => re.test(c.url)).map((c) => new URL(c.url, 'http://x'));

describe('carte de l’accusé de réception (AckCard)', () => {
  it('rien sans le droit : un agent ou un auditeur ne voit ni l’état ni les boutons', async () => {
    const { container } = render(wrap(<AckCard mail={mail({ rights: { message: false } }) as never} onChanged={() => {}} />));
    await settle();
    expect(container.querySelector('.ant-card')).toBeNull();
    expect(calls.length).toBe(0);
  });

  it('chaque état de l’accusé se lit en clair', () => {
    const cases: [string, string][] = [['a_envoyer', 'À envoyer'], ['sans_adresse', 'À poster : l’expéditeur n’a pas d’adresse de messagerie'], ['envoye', 'Envoyé par courriel'], ['pdf', 'Posté']];
    for (const [status, text] of cases) {
      const { unmount } = render(wrap(<AckCard mail={mail({ ack_status: status, ack_at: '2026-11-24 10:00:00' }) as never} onChanged={() => {}} />));
      expect(screen.getByText(new RegExp(text))).toBeTruthy();
      unmount();
    }
    render(wrap(<AckCard mail={mail({ ack_status: null }) as never} onChanged={() => {}} />));
    expect(screen.getByText('Pas d’accusé prévu pour ce type de courrier')).toBeTruthy();
  });

  it('« Voir l’accusé » montre le texte du modèle, le destinataire, et rien ne part avant un clic', async () => {
    render(wrap(<AckCard mail={mail() as never} onChanged={() => {}} />));
    fireEvent.click(screen.getByRole('button', { name: 'Voir l’accusé de réception' }));
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('Accusé de réception de votre courrier (AC-2026-000005)')).toBeTruthy();
    expect((within(dialog).getByLabelText('Texte du message') as HTMLTextAreaElement).value).toContain('Nous avons bien reçu votre courrier.');
    expect(within(dialog).getByText(/marie@exemple.test/)).toBeTruthy();
    expect(urlOf(/ack\/send/).length).toBe(0);
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('envoi par courriel : part avec la langue affichée ; la fiche est relue', async () => {
    const onChanged = vi.fn();
    render(wrap(<AckCard mail={mail() as never} onChanged={onChanged} />));
    fireEvent.click(screen.getByRole('button', { name: 'Voir l’accusé de réception' }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText(/Accusé de réception de votre courrier/);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Envoyer par courriel' }));
    await waitFor(() => expect(bodyOf('POST', /ack\/send/)).toEqual({ channel: 'email', lang: 'fr' }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(calls.some((c) => c.method === 'GET' && c.url === '/api/mails/5')).toBe(true);
  });

  it('changer de langue demande le texte dans cette langue', async () => {
    render(wrap(<AckCard mail={mail() as never} onChanged={() => {}} />));
    fireEvent.click(screen.getByRole('button', { name: 'Voir l’accusé de réception' }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText(/Accusé de réception de votre courrier/);
    fireEvent.click(within(dialog).getByText('Néerlandais'));
    await waitFor(() => expect(urlOf(/\/message/).some((u) => u.searchParams.get('lang') === 'nl')).toBe(true));
  });

  it('sans adresse ou sans messagerie réglée : l’envoi est grisé et la raison est dite', async () => {
    preview = mkPreview({ to: null, can_email: false, ack_status: 'sans_adresse' });
    const { unmount } = render(wrap(<AckCard mail={mail() as never} onChanged={() => {}} />));
    fireEvent.click(screen.getByRole('button', { name: 'Voir l’accusé de réception' }));
    let dialog = await screen.findByRole('dialog');
    await within(dialog).findByText(/Accusé de réception de votre courrier/);
    expect(within(dialog).getByRole('button', { name: 'Envoyer par courriel' }).hasAttribute('disabled')).toBe(true);
    expect(within(dialog).getByText(/n’a pas d’adresse de messagerie/)).toBeTruthy();
    unmount();
    preview = mkPreview({ can_email: false, mail_ready: false });
    render(wrap(<AckCard mail={mail() as never} onChanged={() => {}} />));
    fireEvent.click(screen.getAllByRole('button', { name: 'Voir l’accusé de réception' }).slice(-1)[0]);
    dialog = (await screen.findAllByRole('dialog')).slice(-1)[0];
    await within(dialog).findByText(/Accusé de réception de votre courrier/);
    expect(within(dialog).getByRole('button', { name: 'Envoyer par courriel' }).hasAttribute('disabled')).toBe(true);
    expect(within(dialog).getByText(/messagerie sortante n’est pas encore réglée/)).toBeTruthy();
  });

  it('déjà envoyé : plus rien à envoyer ni à poster, la date se lit', async () => {
    preview = mkPreview({ ack_status: 'envoye', ack_at: '2026-11-24 10:00:00' });
    render(wrap(<AckCard mail={mail({ ack_status: 'envoye', ack_at: '2026-11-24 10:00:00' }) as never} onChanged={() => {}} />));
    fireEvent.click(screen.getByRole('button', { name: 'Voir l’accusé de réception' }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText(/Accusé de réception de votre courrier/);
    expect(within(dialog).getByRole('button', { name: 'Envoyer par courriel' }).hasAttribute('disabled')).toBe(true);
    expect(within(dialog).getByRole('button', { name: 'Marquer comme posté' }).hasAttribute('disabled')).toBe(true);
  });

  it('un refus du serveur s’affiche et ne change rien', async () => {
    sendFails = true;
    const onChanged = vi.fn();
    render(wrap(<AckCard mail={mail() as never} onChanged={onChanged} />));
    fireEvent.click(screen.getByRole('button', { name: 'Voir l’accusé de réception' }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText(/Accusé de réception de votre courrier/);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Envoyer par courriel' }));
    expect(await screen.findByText('Le message n’a pas pu être envoyé.')).toBeTruthy();
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('la lettre PDF se télécharge dans la langue affichée ; « posté » demande confirmation', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(wrap(<AckCard mail={mail() as never} onChanged={() => {}} />));
    fireEvent.click(screen.getByRole('button', { name: 'Voir l’accusé de réception' }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText(/Accusé de réception de votre courrier/);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Télécharger la lettre PDF' }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(urlOf(/ack\.pdf/)[0].searchParams.get('lang')).toBe('fr');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Marquer comme posté' }));
    await settle();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    fireEvent.click(await screen.findByRole('button', { name: 'Oui, elle est postée' }));
    await waitFor(() => expect(bodyOf('POST', /ack\/send/)).toEqual({ channel: 'poste' }));
    click.mockRestore();
  });

  it('autres messages : le champ propre au message se saisit, le texte suit, et la messagerie s’ouvre avec le sujet', async () => {
    render(wrap(<AckCard mail={mail() as never} onChanged={() => {}} />));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Préparer un autre message…' }));
    fireEvent.click(await screen.findByTitle('Demande de pièces complémentaires'));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText(/Accusé de réception de votre courrier/);
    fireEvent.change(within(dialog).getByLabelText('Pièces demandées'), { target: { value: 'une copie de la carte d’identité' } });
    await waitFor(() => expect(urlOf(/\/message/).some((u) => u.searchParams.get('code') === 'pieces' && u.searchParams.get('pieces') === 'une copie de la carte d’identité')).toBe(true));
    expect(within(dialog).queryByRole('button', { name: 'Envoyer par courriel' })).toBeNull();
    const link = within(dialog).getByRole('link', { name: 'Ouvrir dans la messagerie' }) as HTMLAnchorElement;
    expect(link.getAttribute('href')).toContain('mailto:marie%40exemple.test?subject=');
    expect(link.getAttribute('href')).toContain(encodeURIComponent('Accusé de réception de votre courrier'));
  });
});

describe('messagerie sortante (MailSettingsCard)', () => {
  it('l’état, les réglages et la présence d’un mot de passe se lisent ; le mot de passe lui-même jamais', async () => {
    render(wrap(<MailSettingsCard />));
    expect(await screen.findByText('Prête')).toBeTruthy();
    await waitFor(() => expect((screen.getByLabelText('Adresse du serveur SMTP') as HTMLInputElement).value).toBe('smtp.exemple.test'));
    expect(screen.getByText('Un mot de passe est enregistré ; laissez vide pour le conserver.')).toBeTruthy();
    expect((screen.getByLabelText('Mot de passe du compte') as HTMLInputElement).value).toBe('');
    expect(document.body.innerHTML).not.toContain('mot-de-passe');
  });

  it('enregistrer sans toucher au mot de passe ne l’envoie pas ; en saisir un l’envoie', async () => {
    render(wrap(<MailSettingsCard />));
    await screen.findByText('Prête');
    await waitFor(() => expect((screen.getByLabelText('Compte') as HTMLInputElement).value).toBe('compte'));
    fireEvent.change(screen.getByLabelText('Nom affiché de l’expéditeur'), { target: { value: '  Administration communale  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(bodyOf('PUT', /settings\/mail$/)).toBeTruthy());
    const first = bodyOf('PUT', /settings\/mail$/)!;
    expect(first).toMatchObject({ transport: 'smtp', smtp_host: 'smtp.exemple.test', smtp_port: 587, smtp_secure: 'starttls', from_name: 'Administration communale' });
    expect('smtp_password' in first).toBe(false);
    calls.length = 0;
    fireEvent.change(screen.getByLabelText('Mot de passe du compte'), { target: { value: 'nouveau-secret' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(bodyOf('PUT', /settings\/mail$/)).toBeTruthy());
    expect(bodyOf('PUT', /settings\/mail$/)).toMatchObject({ smtp_password: 'nouveau-secret' });
  });

  it('non réglée : l’état le dit ; le message d’essai part avec l’adresse saisie, ou sans adresse', async () => {
    settings = { ...settings, ready: false, transport: 'aucun', password_set: false };
    render(wrap(<MailSettingsCard />));
    expect(await screen.findByText('Non réglée')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer un message d’essai' }));
    await waitFor(() => expect(bodyOf('POST', /mail\/test$/)).toEqual({}));
    fireEvent.change(screen.getByLabelText('Adresse du destinataire de l’essai'), { target: { value: ' dest@exemple.test ' } });
    calls.length = 0;
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer un message d’essai' }));
    await waitFor(() => expect(bodyOf('POST', /mail\/test$/)).toEqual({ to: 'dest@exemple.test' }));
  });

  it('un échec d’envoi s’affiche sans détail technique', async () => {
    sendFails = true;
    render(wrap(<MailSettingsCard />));
    await screen.findByText('Prête');
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer un message d’essai' }));
    expect(await screen.findByText('Le message n’a pas pu être envoyé.')).toBeTruthy();
  });
});

describe('modèles de message (TemplatesCard)', () => {
  it('un onglet par usage, le texte en français et en néerlandais, les champs permis', async () => {
    render(wrap(<TemplatesCard entityId={1} />));
    expect(await screen.findByText('Accusé de réception')).toBeTruthy();
    for (const label of ['Transfert à un autre service ou à l’autre entité', 'Transmission à une autre administration', 'Demande de pièces complémentaires']) expect(screen.getByText(label)).toBeTruthy();
    await waitFor(() => expect(screen.getAllByLabelText('Sujet')).toHaveLength(2));
    expect((screen.getAllByLabelText('Sujet')[0] as HTMLInputElement).value).toBe('Sujet accuse fr');
    expect(screen.getAllByText(/Champs permis/).length).toBe(2);
    expect(screen.getAllByText('Texte de départ').length).toBe(2);
    expect(urlOf(/message-templates/)[0].searchParams.get('entity_id')).toBe('1');
  });

  it('modifier le texte envoie un sujet nettoyé ; un champ inconnu est refusé avec son nom ; rétablir est grisé tant que le texte est celui de départ', async () => {
    templates = templates.map((t) => (t.id === 1 ? { ...t, is_default: false } : t));
    render(wrap(<TemplatesCard entityId={1} />));
    await waitFor(() => expect(screen.getAllByLabelText('Sujet')).toHaveLength(2));
    fireEvent.change(screen.getAllByLabelText('Sujet')[0], { target: { value: '  Reçu {{numero}}  ' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Enregistrer' })[0]);
    await waitFor(() => expect(bodyOf('PUT', /message-templates\/1$/)).toBeTruthy());
    expect(bodyOf('PUT', /message-templates\/1$/)).toMatchObject({ subject: 'Reçu {{numero}}' });
    fireEvent.change(screen.getAllByLabelText('Texte du modèle')[0], { target: { value: 'Bonjour {{inconnu}}' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Enregistrer' })[0]);
    expect(await screen.findByText(/Champ inconnu dans le modèle/)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Rétablir le texte de départ' })[1].hasAttribute('disabled')).toBe(true);
    expect(screen.getAllByRole('button', { name: 'Rétablir le texte de départ' })[0].hasAttribute('disabled')).toBe(false);
  });

  it('rétablir demande confirmation puis appelle le serveur', async () => {
    templates = templates.map((t) => (t.id === 1 ? { ...t, is_default: false } : t));
    render(wrap(<TemplatesCard entityId={1} />));
    await waitFor(() => expect(screen.getAllByLabelText('Sujet')).toHaveLength(2));
    fireEvent.click(screen.getAllByRole('button', { name: 'Rétablir le texte de départ' })[0]);
    await settle();
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    fireEvent.click(screen.getAllByRole('button', { name: 'Rétablir le texte de départ' }).slice(-1)[0]);
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE' && c.url === '/api/message-templates/1')).toBe(true));
  });
});

describe('contact d’une entité (EntitiesPage)', () => {
  it('le contact se lit dans la fenêtre de l’entité et s’enregistre nettoyé', async () => {
    render(wrap(<EntitiesPage />));
    await waitFor(() => expect(document.querySelector('.ant-table-row')).toBeTruthy());
    fireEvent.click(document.querySelector('.ant-table-row') as Element);
    const dialog = await screen.findByRole('dialog');
    const field = within(dialog).getByLabelText('Contact de l’entité (repli de l’accusé de réception)') as HTMLInputElement;
    expect(field.value).toBe('Accueil : 02 111 11 11');
    fireEvent.change(field, { target: { value: '  Accueil : 02 222 22 22  ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(bodyOf('PUT', /\/api\/entities\/1$/)).toBeTruthy());
    expect(bodyOf('PUT', /\/api\/entities\/1$/)).toMatchObject({ contact: 'Accueil : 02 222 22 22' });
  });
});
