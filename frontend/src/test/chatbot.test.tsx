/**
 * Version 0.6.4 : audit du chatbot (E70, standard 13.3, CL-001). Questions en français et en néerlandais, avec ou sans accents, pour chaque
 * écran livré jusqu'à la 0.6.3 ; lien vers un écran proposé seulement si le rôle l'ouvre ; à l'écran, la phrase « pas ouvert à votre rôle »
 * remplace le bouton. Aucun appel au serveur. Données fictives.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axe from 'axe-core';
import { I18nProvider } from '../contexts/I18nContext';
import { intents, translations } from '../i18n';

const state = vi.hoisted(() => ({ user: null as Record<string, unknown> | null, isAdmin: false }));
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: state.user, loading: false, isAdmin: state.isAdmin, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
}));

import Chatbot, { answer, normalize } from '../components/Chatbot';

const user = (role: string) => ({ id: 7, email: 'a@exemple.test', first_name: 'A', last_name: 'Fictif', role: 'agent', ui_mode: 'complet',
  entity_roles: [{ entity_id: 1, entity_code: 'AC', role, service_ids: [3] }], substituting: [] });

const CASES: [string, string, string | undefined][] = [
  // [question, intention attendue, écran attendu quand tout est ouvert]
  ['je veux enregistrer un courrier', 'chat.intent.register', '/enregistrer'],
  ['ik wil een brief registreren', 'chat.intent.register', '/enregistrer'],
  ['comment supprimer un courrier enregistré par erreur', 'chat.intent.cancel', '/registre'],
  ['retrouver le numéro AC-2026-000004', 'chat.intent.search', '/registre'],
  ['registre', 'chat.intent.search', '/registre'],
  ['waar zoek ik een brief', 'chat.intent.search', '/registre'],
  ['wachtwoord wijzigen', 'chat.intent.password', undefined],
  ['où déposer un scan ?', 'chat.intent.inbox', '/a-enregistrer'],
  ['OU DEPOSER UN SCAN', 'chat.intent.inbox', '/a-enregistrer'],
  ['waar leg ik een bestand neer', 'chat.intent.inbox', '/a-enregistrer'],
  ['qui a ouvert ce courrier', 'chat.intent.consultations', '/consultations'],
  ['wie heeft de brief geraadpleegd', 'chat.intent.consultations', '/consultations'],
  ['attribuer un courrier à un service', 'chat.intent.attribution', '/bannettes'],
  ['hoe wijs ik een brief toe aan een dienst', 'chat.intent.attribution', '/bannettes'],
  ['modifier un expéditeur', 'chat.intent.contact', '/contacts'],
  ["où est le mode d'emploi", 'chat.intent.help', '/help'],
  ['comment répondre à un courrier', 'chat.intent.outgoing', '/sortant'],
  ['hoe beantwoord ik een brief', 'chat.intent.outgoing', '/sortant'],
  ['déposer le document final signé', 'chat.intent.document', '/sortant'],
  ['ondertekend definitief document', 'chat.intent.document', '/sortant'],
  ['envoyer en recommandé', 'chat.intent.send', '/sortant'],
  ['aangetekend verzenden', 'chat.intent.send', '/sortant'],
  ['liste de dépôt postal', 'chat.intent.batch', '/sortant/serie'],
  ['imprimer les lettres de la journée', 'chat.intent.batch', '/sortant/serie'],
  ['lijst van postafgifte', 'chat.intent.batch', '/sortant/serie'],
  ['confier une tâche à un collègue', 'chat.intent.tasks', '/taches'],
  ['een taak geven', 'chat.intent.tasks', '/taches'],
  ['je pars en congé', 'chat.intent.substitution', '/suppleances'],
  ['ik ben afwezig', 'chat.intent.substitution', '/suppleances'],
  ['prolonger l’échéance', 'chat.intent.deadline', '/tableau-de-bord'],
  ['vervaldatum verlengen', 'chat.intent.deadline', '/tableau-de-bord'],
  ['prendre en charge un courrier', 'chat.intent.treatment', '/bannettes'],
  ['clôturer le dossier', 'chat.intent.treatment', '/bannettes'],
  ['brief afsluiten', 'chat.intent.treatment', '/bannettes'],
  ['combien de courriers en cours', 'chat.intent.dashboard', '/tableau-de-bord'],
  ['pli confidentiel', 'chat.intent.confidential', undefined],
  ["demander l'enregistrement complet", 'chat.intent.confidential', undefined],
  ['vertrouwelijke omslag', 'chat.intent.confidential', undefined],
  ['accusé de réception', 'chat.intent.ack', undefined],
  ['ontvangstbevestiging sturen', 'chat.intent.ack', undefined],
  ["l'écran ne fonctionne pas", 'chat.intent.ticket', '/tickets'],
  ['ik wil een probleem melden', 'chat.intent.ticket', '/tickets'],
  ['raccourcis clavier', 'chat.intent.shortcuts', undefined],
  ['sneltoetsen', 'chat.intent.shortcuts', undefined],
  ['passer au CPAS', 'chat.intent.entity', undefined],
  ['transférer ce courrier au CPAS', 'chat.intent.transfer', '/registre'],
  ['brief overdragen aan de andere entiteit', 'chat.intent.transfer', '/registre'],
  ['naar het OCMW', 'chat.intent.entity', undefined],
  ['zzz', 'chat.unknown', undefined],
  ['   ', 'chat.unknown', undefined],
];

describe('intentions du chatbot', () => {
  it('chaque intention a une réponse traduite, des clés sans accent ni majuscule (« = » final : mot entier) et des écrans connus', () => {
    const screens = ['/registre', '/a-enregistrer', '/enregistrer', '/bannettes', '/consultations', '/recherche', '/contacts', '/help', '/sortant', '/sortant/serie', '/taches', '/suppleances', '/tableau-de-bord', '/tickets'];
    for (const i of intents) {
      expect(translations[i.answer]?.fr, i.answer).toBeTruthy();
      expect(translations[i.answer]?.nl, i.answer).toBeTruthy();
      for (const k of i.keys) expect(normalize(k), `${i.answer} : ${k}`).toBe(k.replace(/=$/, ''));
      for (const r of i.routes || []) expect(screens, r.to).toContain(r.to);
    }
    expect(translations['chat.restricted']?.nl).toBeTruthy();
  });

  it.each(CASES)('« %s » → %s', (q, key, route) => {
    const a = answer(q);
    expect(a.key).toBe(key);
    expect(a.route).toBe(route);
  });

  it('une clé ne se reconnaît qu’au début d’un mot', () => {
    expect(answer('enregistrer').key).toBe('chat.intent.register');
    expect(answer('renvoyer au secrétariat').key).toBe('chat.intent.attribution');
    expect(answer('registreren').key).toBe('chat.intent.register');
    expect(answer('remplir le formulaire').key).toBe('chat.unknown');
    expect(answer('la correspondance du compte').key).toBe('chat.unknown');
    expect(answer('le registre').key).toBe('chat.intent.search');
    expect(normalize('Où DÉPOSER l’écran ?')).toBe('ou deposer l ecran');
  });

  it('le lien suit le rôle : un agent n’a pas le lien du registre, l’auditeur seul a celui des consultations', () => {
    const agent = (a: string) => a === 'treat';
    expect(answer('où déposer un scan', agent)).toEqual({ key: 'chat.intent.inbox', restricted: true });
    expect(answer('liste de dépôt postal', agent)).toEqual({ key: 'chat.intent.batch', restricted: true });
    expect(answer('qui a ouvert ce courrier', agent)).toEqual({ key: 'chat.intent.consultations', restricted: true });
    expect(answer('retrouver un courrier', agent).route).toBe('/recherche');
    expect(answer('retrouver un courrier', (a) => a === 'register' || a === 'treat').route).toBe('/registre');
    expect(answer('qui a ouvert ce courrier', (a) => a === 'audit').route).toBe('/consultations');
    const nobody = () => false;
    expect(answer('prendre en charge', nobody)).toEqual({ key: 'chat.intent.treatment', restricted: true });
    expect(answer('signaler un problème', nobody).route).toBe('/tickets');
    expect(answer('aide', nobody).route).toBe('/help');
  });
});

describe('fenêtre du chatbot', () => {
  beforeEach(() => { state.user = user('agent'); state.isAdmin = false; vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('aucun appel attendu'); })); });
  const ask = (q: string) => {
    fireEvent.change(screen.getByLabelText('Votre question'), { target: { value: q } });
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer' }));
  };
  const show = () => render(<MemoryRouter><I18nProvider><Chatbot /></I18nProvider></MemoryRouter>);

  it('un agent reçoit la réponse sans bouton vers un écran du registre, et le bouton vers un écran qu’il ouvre', async () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: "Ouvrir l'assistant" }));
    ask('où déposer un scan ?');
    expect(screen.getByText(/Pour enregistrer un courrier scanné/)).toBeTruthy();
    expect(screen.getByText(/n’est pas ouvert à votre rôle/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: "Ouvrir l'écran" })).toBeNull();
    ask('prendre en charge un courrier');
    expect(screen.getAllByRole('button', { name: "Ouvrir l'écran" })).toHaveLength(1);
    expect(fetch).not.toHaveBeenCalled();
    const r = await axe.run(document.body, { rules: { region: { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  it('le secrétariat reçoit le bouton vers « À enregistrer »', () => {
    state.user = user('secretariat');
    show();
    fireEvent.click(screen.getByRole('button', { name: "Ouvrir l'assistant" }));
    ask('où déposer un scan ?');
    expect(screen.queryByText(/n’est pas ouvert à votre rôle/)).toBeNull();
    expect(screen.getByRole('button', { name: "Ouvrir l'écran" })).toBeTruthy();
  });
});
