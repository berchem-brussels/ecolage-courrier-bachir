/**
 * Confidentialité du courrier entrant, version 0.5.0 : ce que chaque rôle voit et peut faire à l'écran (CDC CR-001 à CR-005).
 * Les réponses fictives ont la forme exacte de celles du serveur (confidentialite.test.js). Chaque test dit ce que la personne voit
 * ET ce qu'elle ne voit pas : le serveur recontrôle tout, l'écran ne propose que ce qui sera accepté.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';

const state = vi.hoisted(() => ({ user: { id: 7, email: 'sec@exemple.test', first_name: 'Sec', last_name: 'Fictif', role: 'agent', ui_mode: 'complet', entity_roles: [] } as Record<string, unknown>, isAdmin: false }));
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: state.user, loading: false, isAdmin: state.isAdmin, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import ConfidentialityCard from '../components/ConfidentialityCard';
import RegistrationForm from '../components/RegistrationForm';
import LevelTag, { displaySubject } from '../components/LevelTag';
import TraitementCard from '../components/TraitementCard';
import MailDrawer from '../components/MailDrawer';

const people = [
  { id: 11, first_name: 'Agnès', last_name: 'Fictive', role: 'agent' },
  { id: 12, first_name: 'Chloé', last_name: 'Fictive', role: 'chef_service' },
];
const base = { id: 1, entity_id: 1, status: 'enregistre', confidentiality: 'normal', designees: [], designated: false, rights: { change_level: true, handover: false } };

const calls: { method: string; url: string; body?: Record<string, unknown> }[] = [];
let answer: Record<string, unknown> = base;

beforeEach(() => {
  calls.length = 0;
  answer = base;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: unknown }) => {
    const method = init?.method || 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined });
    const reply = (data: unknown, meta: Record<string, unknown> = {}) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1, ...meta } }) });
    if (url.startsWith('/api/mails/designable-users')) return reply(people);
    if (/^\/api\/mails\/\d+\/(confidentiality|handover|full-request)$/.test(url)) return reply(answer);
    if (/^\/api\/mails\/\d+$/.test(url) && method === 'GET') return reply(answer);
    if (url.startsWith('/api/mail-types')) return { ok: true, status: 200, statusText: 'OK', json: async () => ({ data: [{ id: 1, label_fr: 'Demande', label_nl: 'Aanvraag', is_demo: 0 }], meta: { envelope: 1 }, pagination: { total: 1, limit: 200, offset: 0 } }) };
    if (url.startsWith('/api/contacts')) return { ok: true, status: 200, statusText: 'OK', json: async () => ({ data: [], meta: { envelope: 1 }, pagination: { total: 0, limit: 20, offset: 0 } }) };
    return reply({ id: 5, number: 'AC-2026-000005' });
  }));
});

const wrap = (ui: React.ReactElement, lang: 'fr' | 'nl' = 'fr') => (
  <SettingsProvider value={{ settings: FALLBACK_SETTINGS, reload: async () => {} }}>
    <I18nProvider defaultLang={lang}><MemoryRouter>{ui}</MemoryRouter></I18nProvider>
  </SettingsProvider>
);
const settle = () => new Promise((r) => setTimeout(r, 150));
const puts = () => calls.filter((c) => c.method === 'PUT' && c.url.endsWith('/confidentiality'));

describe('pastille et objet', () => {
  it('rien pour un courrier normal ; cadenas et libellé pour restreint et confidentiel, en français et en néerlandais', () => {
    const { container, rerender } = render(wrap(<LevelTag level="normal" />));
    expect(container.textContent).toBe('');
    rerender(wrap(<LevelTag level="restreint" />));
    expect(screen.getByText('Restreint')).toBeTruthy();
    rerender(wrap(<LevelTag level="confidentiel" />));
    expect(screen.getByText('Confidentiel')).toBeTruthy();
    rerender(wrap(<LevelTag level="confidentiel" />, 'nl'));
    expect(screen.getByText('Vertrouwelijk')).toBeTruthy();
  });

  it('l’objet d’un pli confidentiel se traduit dans la langue de la personne ; celui des autres courriers reste tel quel', () => {
    const t = (k: string) => (k === 'mail.confidential.subject' ? 'Pli confidentiel remis fermé' : k);
    expect(displaySubject({ subject: 'Texte serveur', confidentiality: 'confidentiel' }, t)).toBe('Pli confidentiel remis fermé');
    expect(displaySubject({ subject: 'Objet normal', confidentiality: 'normal' }, t)).toBe('Objet normal');
    expect(displaySubject({ subject: 'Objet ancien' }, t)).toBe('Objet ancien');
  });
});

describe('carte Confidentialité : ce que chaque rôle voit', () => {
  it('courrier normal sans droit de registre et sans désignation : aucune carte', () => {
    const { container } = render(wrap(<ConfidentialityCard mail={{ ...base, rights: {} } as never} onChanged={() => {}} />));
    expect(container.textContent).toBe('');
  });

  it('personne désignée sans droit de registre : l’écran dit pourquoi elle lit, sans formulaire ni liste des autres personnes', () => {
    render(wrap(<ConfidentialityCard mail={{ ...base, confidentiality: 'restreint', designated: true, rights: {} } as never} onChanged={() => {}} />));
    expect(screen.getByText(/Vous lisez ce courrier parce que vous y êtes désigné/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Changer le niveau' })).toBeNull();
    expect(screen.queryByText('Personnes désignées')).toBeNull();
    expect(calls.some((c) => c.url.startsWith('/api/mails/designable-users'))).toBe(false);
  });

  it('le registre voit le niveau et le formulaire ; un courrier enregistré ne propose pas « Confidentiel »', async () => {
    render(wrap(<ConfidentialityCard mail={base as never} onChanged={() => {}} />));
    await settle();
    expect(screen.getByRole('button', { name: 'Changer le niveau' })).toBeTruthy();
    expect(screen.getByLabelText('Nouveau niveau')).toBeTruthy();
    expect(screen.getAllByText('Normal').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Restreint').length).toBeGreaterThan(0);
    expect(screen.queryByText('Confidentiel')).toBeNull();
    expect(calls.some((c) => c.url.startsWith('/api/mails/designable-users?entity_id=1'))).toBe(true);
  });

  it('un pli confidentiel peut redescendre (le destinataire l’a ouvert) : le niveau « Confidentiel » reste affiché comme niveau actuel', async () => {
    render(wrap(<ConfidentialityCard mail={{ ...base, confidentiality: 'confidentiel', designees: [{ id: 11, first_name: 'Agnès', last_name: 'Fictive' }] } as never} onChanged={() => {}} />));
    await settle();
    expect(screen.getAllByText('Confidentiel').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Destinataire nommé').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Agnès Fictive').length).toBeGreaterThan(0);
  });

  it('courrier annulé : le niveau se lit, aucun formulaire', async () => {
    render(wrap(<ConfidentialityCard mail={{ ...base, status: 'annule' } as never} onChanged={() => {}} />));
    await settle();
    expect(screen.queryByRole('button', { name: 'Changer le niveau' })).toBeNull();
  });
});

describe('changement de niveau', () => {
  it('sans motif rien n’est envoyé ; avec motif, le niveau et les personnes désignées partent au serveur', async () => {
    const onChanged = vi.fn();
    answer = { ...base, confidentiality: 'restreint' };
    render(wrap(<ConfidentialityCard mail={base as never} onChanged={onChanged} />));
    await settle();
    fireEvent.click(screen.getByLabelText('Restreint', { selector: 'input' }));
    await waitFor(() => expect(screen.getAllByLabelText('Personnes désignées').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: 'Changer le niveau' }));
    await settle();
    expect(puts().length).toBe(0);
    const input = screen.getAllByLabelText('Personnes désignées').find((e) => e.tagName === 'INPUT')!;
    fireEvent.mouseDown(input);
    const hit = await waitFor(() => {
      const el = [...document.querySelectorAll('.ant-select-item-option')].find((e) => e.getAttribute('title') === 'Agnès Fictive');
      if (!el) throw new Error('option introuvable');
      return el;
    });
    fireEvent.click(hit);
    fireEvent.change(screen.getByLabelText('Motif du changement'), { target: { value: 'Dossier du personnel' } });
    fireEvent.click(screen.getByRole('button', { name: 'Changer le niveau' }));
    await waitFor(() => expect(puts().length).toBe(1));
    expect(puts()[0].body).toEqual({ level: 'restreint', reason: 'Dossier du personnel', designee_ids: [11] });
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it('sans motif, même avec les personnes choisies, rien n’est envoyé', async () => {
    render(wrap(<ConfidentialityCard mail={base as never} onChanged={() => {}} />));
    await settle();
    fireEvent.click(screen.getByLabelText('Restreint', { selector: 'input' }));
    await waitFor(() => expect(screen.getAllByLabelText('Personnes désignées').length).toBeGreaterThan(0));
    const input = screen.getAllByLabelText('Personnes désignées').find((e) => e.tagName === 'INPUT')!;
    fireEvent.mouseDown(input);
    const hit = await waitFor(() => {
      const el = [...document.querySelectorAll('.ant-select-item-option')].find((e) => e.getAttribute('title') === 'Chloé Fictive');
      if (!el) throw new Error('option introuvable');
      return el;
    });
    fireEvent.click(hit);
    fireEvent.click(screen.getByRole('button', { name: 'Changer le niveau' }));
    await settle();
    expect(puts().length).toBe(0);
  });

  it('redevenir normal : aucune personne désignée n’est envoyée', async () => {
    answer = { ...base };
    render(wrap(<ConfidentialityCard mail={{ ...base, confidentiality: 'restreint', designees: [{ id: 11, first_name: 'Agnès', last_name: 'Fictive' }] } as never} onChanged={() => {}} />));
    await settle();
    fireEvent.click(screen.getByLabelText('Normal', { selector: 'input' }));
    fireEvent.change(screen.getByLabelText('Motif du changement'), { target: { value: 'Levée' } });
    fireEvent.click(screen.getByRole('button', { name: 'Changer le niveau' }));
    await waitFor(() => expect(puts().length).toBe(1));
    expect(puts()[0].body).toEqual({ level: 'normal', reason: 'Levée', designee_ids: [] });
  });
});

describe('remise du pli fermé', () => {
  const sealed = { ...base, confidentiality: 'confidentiel', designees: [{ id: 11, first_name: 'Agnès', last_name: 'Fictive' }], rights: { change_level: true, handover: true } };
  it('le registre enregistre la remise en un clic ; le bouton disparaît ensuite et qui, à qui et quand se lisent', async () => {
    const onChanged = vi.fn();
    answer = { ...sealed, rights: { change_level: true, handover: false }, handed_at: '2026-11-24 14:00:00', handed_by_first_name: 'Sec', handed_by_last_name: 'Fictif', handed_to_first_name: 'Agnès', handed_to_last_name: 'Fictive' };
    const { rerender } = render(wrap(<ConfidentialityCard mail={sealed as never} onChanged={onChanged} />));
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la remise du pli' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.url === '/api/mails/1/handover')).toBe(true));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    rerender(wrap(<ConfidentialityCard mail={answer as never} onChanged={onChanged} />));
    expect(screen.queryByRole('button', { name: 'Enregistrer la remise du pli' })).toBeNull();
    expect(screen.getByText('Remis par')).toBeTruthy();
    expect(screen.getByText('Reçu par')).toBeTruthy();
  });
  it('sans droit de remise, aucun bouton', async () => {
    render(wrap(<ConfidentialityCard mail={{ ...sealed, rights: { change_level: true, handover: false } } as never} onChanged={() => {}} />));
    await settle();
    expect(screen.queryByRole('button', { name: 'Enregistrer la remise du pli' })).toBeNull();
  });
});

describe('demande d’enregistrement complet (E60)', () => {
  const opened = { ...base, confidentiality: 'confidentiel', designated: true, handed_at: '2026-12-08 10:00:00', handed_to_first_name: 'Agnès', handed_to_last_name: 'Fictive', rights: { full_request: true } };
  it('le destinataire demande, avec une note facultative ; le bouton disparaît et la demande se lit', async () => {
    const onChanged = vi.fn();
    answer = { ...opened, rights: { full_request: false }, full_request_at: '2026-12-08 10:05:00', full_request_by_first_name: 'Agnès', full_request_by_last_name: 'Fictive', full_request_note: 'Subside fictif' };
    const { rerender } = render(wrap(<ConfidentialityCard mail={opened as never} onChanged={onChanged} />));
    fireEvent.change(screen.getByLabelText('Note pour le registre'), { target: { value: '  Subside fictif  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Demander l’enregistrement complet' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.url === '/api/mails/1/full-request')).toBe(true));
    expect(calls.find((c) => c.url === '/api/mails/1/full-request')?.body).toEqual({ note: 'Subside fictif' });
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    rerender(wrap(<ConfidentialityCard mail={answer as never} onChanged={onChanged} />));
    expect(screen.queryByRole('button', { name: 'Demander l’enregistrement complet' })).toBeNull();
    expect(screen.getByText(/Votre demande a été transmise au registre/)).toBeTruthy();
  });
  it('sans note, rien d’autre que la demande ne part', async () => {
    render(wrap(<ConfidentialityCard mail={opened as never} onChanged={() => {}} />));
    fireEvent.click(screen.getByRole('button', { name: 'Demander l’enregistrement complet' }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/mails/1/full-request')).toBe(true));
    expect(calls.find((c) => c.url === '/api/mails/1/full-request')?.body).toEqual({});
  });
  it('le registre voit la demande, sa note et ce qu’il doit faire ; sans le droit, aucun bouton de demande', async () => {
    render(wrap(<ConfidentialityCard mail={{ ...opened, designated: false, full_request_at: '2026-12-08 10:05:00', full_request_by_first_name: 'Agnès', full_request_by_last_name: 'Fictive', full_request_note: 'Subside fictif', rights: { change_level: true } } as never} onChanged={() => {}} />));
    await settle();
    expect(screen.getByTestId('full-request').textContent).toContain('Enregistrement complet demandé');
    expect(screen.getByText(/changez le niveau ci-dessous/)).toBeTruthy();
    expect(screen.getByText('Subside fictif')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Demander l’enregistrement complet' })).toBeNull();
  });
});

describe('historique', () => {
  it('un changement de niveau et la remise du pli s’y lisent, avec le motif', () => {
    const mail = { id: 1, entity_id: 1, status: 'enregistre', rights: {}, timeline: [
      { type: 'remise', id: 1, at: '2026-11-24 14:00:00', author_first_name: 'Sec', author_last_name: 'Fictif', to_first_name: 'Agnès', to_last_name: 'Fictive' },
      { type: 'confidentialite', id: 2, at: '2026-11-24 13:00:00', author_first_name: 'Sec', author_last_name: 'Fictif', from_level: 'normal', to_level: 'restreint', reason: 'Dossier du personnel' },
    ] };
    render(wrap(<TraitementCard mail={mail as never} onChanged={() => {}} />));
    expect(screen.getByText('Pli remis fermé')).toBeTruthy();
    expect(screen.getByText(/Agnès Fictive/)).toBeTruthy();
    expect(screen.getByText(/Normal → Restreint/)).toBeTruthy();
    expect(screen.getByText('Dossier du personnel')).toBeTruthy();
  });
});

describe('enregistrement', () => {
  const entity = { id: 1, code: 'AC', name_fr: 'Administration communale', name_nl: 'Gemeentebestuur', is_active: 1 };
  const radio = (name: string) => screen.getByLabelText(name, { selector: 'input[type=radio]' });

  it('par défaut le niveau est « Normal », l’objet est demandé et aucune personne désignée ne l’est', async () => {
    render(wrap(<RegistrationForm entity={entity as never} onSaved={() => {}} />));
    await settle();
    expect((radio('Normal') as HTMLInputElement).checked).toBe(true);
    expect(screen.getByLabelText('Objet')).toBeTruthy();
    expect(screen.queryAllByLabelText('Personnes désignées').length).toBe(0);
  });

  it('« Restreint » demande les personnes désignées ; « Confidentiel » retire l’objet, annonce l’absence de scan et demande un destinataire nommé', async () => {
    render(wrap(<RegistrationForm entity={entity as never} onSaved={() => {}} />));
    await settle();
    fireEvent.click(radio('Restreint'));
    await waitFor(() => expect(screen.getAllByLabelText('Personnes désignées').length).toBeGreaterThan(0));
    expect(screen.getByLabelText('Objet')).toBeTruthy();
    fireEvent.click(radio('Confidentiel'));
    await waitFor(() => expect(screen.queryByLabelText('Objet')).toBeNull());
    expect(screen.getByText(/enregistré sans scan et sans objet/)).toBeTruthy();
    expect(screen.queryAllByText(/s’enregistre sans scan/).length).toBe(0);
    expect(screen.getAllByText('Destinataire nommé').length).toBeGreaterThan(0);
  });

  it('un fichier de la file ne s’enregistre pas comme pli confidentiel : l’option est désactivée et la raison écrite', async () => {
    render(wrap(<RegistrationForm entity={entity as never} pieceIds={[3]} onSaved={() => {}} />));
    await settle();
    expect((radio('Confidentiel') as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByText(/ne s’enregistre pas comme pli confidentiel/)).toBeTruthy();
  });
});

describe('fiche d’un pli confidentiel (E82, E83, E84)', () => {
  const row = { id: 1, entity_id: 1, number: 'AC-2026-000023', year: 2026, seq: 23, received_date: '2026-11-24', registered_at: '2026-11-24 16:00:00', channel: 'courrier', tracking_number: null,
    sender_contact_id: 3, sender_kind: 'personne', sender_name: 'Exemple', sender_first_name: null, sender_organisation: null, sender_is_demo: 1, addressee_name: null,
    subject: 'Pli confidentiel remis fermé', type_id: 1, type_label_fr: 'Demande', type_label_nl: 'Aanvraag', lang: 'fr', urgency: 'normale', sender_reference: null, document_date: null,
    pieces_count: null, notes: null, status: 'enregistre', cancel_reason: null, created_by_first_name: 'Sec', created_by_last_name: 'Fictif', created_at: '2026-11-24 16:00:00', updated_at: '2026-11-24 16:00:00',
    files_count: 0, pieces: [], service_id: null, service_name_fr: null, service_name_nl: null, agent_id: null, agent_first_name: null, agent_last_name: null, return_reason: null, returned_at: null,
    copies: [], attributions: [], comments: [], designees: [], designated: false, timeline: [{ type: 'enregistrement', id: 1, at: '2026-11-24 16:00:00', author_first_name: 'Sec', author_last_name: 'Fictif' }] };
  const sealedRegistre = { ...row, confidentiality: 'confidentiel', rights: { edit: true, cancel: true, change_level: true, handover: true, comment: true } };

  it('le registre : ni zone de dépôt de fichier, la raison est écrite ; la carte n’est que l’historique (ni « Pas encore pris en charge », ni commentaires)', async () => {
    answer = sealedRegistre;
    render(wrap(<MailDrawer mail={sealedRegistre as never} onClose={() => {}} onChanged={() => {}} />));
    await waitFor(() => expect(screen.getByText('Confidentialité', { selector: '.ant-card-head-title' })).toBeTruthy());
    await settle();
    expect(screen.queryByText('Ajouter un fichier à ce courrier')).toBeNull();
    expect(screen.getByText(/s’enregistre sans scan/)).toBeTruthy();
    expect(screen.queryByText('Pas encore pris en charge.')).toBeNull();
    expect(screen.queryByText('Commentaires')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ajouter le commentaire' })).toBeNull();
    expect(screen.getAllByText('Enregistré').length).toBeGreaterThan(1);
  });

  it('un courrier normal garde sa zone de dépôt et sa carte Traitement', async () => {
    const normal = { ...row, confidentiality: 'normal', subject: 'Objet normal', rights: { edit: true, cancel: true, change_level: true, comment: true } };
    answer = normal;
    render(wrap(<MailDrawer mail={normal as never} onClose={() => {}} onChanged={() => {}} />));
    await waitFor(() => expect(screen.getByText('Ajouter un fichier à ce courrier')).toBeTruthy());
    expect(screen.getByText('Traitement')).toBeTruthy();
  });

  it('l’agent désigné : lecture seule, texte adapté au pli (pas « et ses fichiers »)', async () => {
    const reader = { ...row, confidentiality: 'confidentiel', designated: true, rights: {} };
    answer = reader;
    render(wrap(<MailDrawer mail={reader as never} onClose={() => {}} onChanged={() => {}} />));
    await waitFor(() => expect(screen.getByText('Vous pouvez lire ce pli. Seul le secrétariat le modifie ou l’annule.')).toBeTruthy());
    expect(screen.queryByText(/et ses fichiers/)).toBeNull();
    expect(screen.queryByText('Ajouter un fichier à ce courrier')).toBeNull();
  });

  it('0.11.3 (E128) : la fiche se dit « partielle » tant que le serveur ne l’a pas relue, « complete » ensuite (repère des scripts de recette)', async () => {
    const reader = { ...row, confidentiality: 'normal', subject: 'Objet normal', rights: {} };
    answer = reader;
    render(wrap(<MailDrawer mail={reader as never} onClose={() => {}} onChanged={() => {}} />));
    expect(document.querySelector('[data-fiche="partielle"]')).toBeTruthy();
    expect(document.querySelector('[data-fiche="complete"]')).toBeNull();
    await waitFor(() => expect(document.querySelector('[data-fiche="complete"]')).toBeTruthy());
    expect(screen.getByText('Vous pouvez lire ce courrier et ses fichiers. Seul le secrétariat le modifie, l’attribue ou l’annule.')).toBeTruthy();
  });
});
