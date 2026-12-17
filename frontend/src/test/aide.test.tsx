/** Aide par écran côté interface (standard v3.3, section 13.1) : panneau de l'écran, centre d'aide, parcours par rôle, recherche, impression. */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';
import HelpButton from '../help/HelpButton';
import HelpPage from '../pages/HelpPage';
import { JOURNEYS, TOPICS } from '../help';

let held: string[] = [];
let admin = false;
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: { id: 1, user_role: admin ? 'admin' : 'agent', entity_roles: held.map((role) => ({ entity_id: 1, entity_code: 'AC', role })) }, loading: false, isAdmin: admin, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: async () => {} }),
}));

beforeEach(() => { held = []; admin = false; vi.stubGlobal('print', vi.fn()); });

const wrap = (node: React.ReactNode, path: string, lang: 'fr' | 'nl' = 'fr') => render(
  <SettingsProvider value={{ settings: { ...FALLBACK_SETTINGS, app: { ...FALLBACK_SETTINGS.app, support_contact: 'Le support de test' } }, reload: async () => {} }}>
    <I18nProvider defaultLang={lang}><MemoryRouter initialEntries={[path]}>{node}</MemoryRouter></I18nProvider>
  </SettingsProvider>,
);

describe('panneau d\'aide d\'un écran', () => {
  it('le bouton Aide ouvre la fiche de l\'écran en cours, libellés réels à la place des clés', async () => {
    wrap(<HelpButton />, '/registre');
    fireEvent.click(screen.getByRole('button', { name: 'Aide' }));
    await screen.findByText(/Cet écran liste les courriers enregistrés/);
    expect(screen.getByText('Retrouver un courrier')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: "Mode d'emploi complet" })).toHaveAttribute('href', '/help?topic=register');
    expect(screen.getByText('Où le trouver :')).toBeInTheDocument();
    expect(document.body.textContent).toContain('Menu Réception du courrier, Registre des entrées (vue Par parcours : Répartir).');
    expect(document.body.textContent).not.toMatch(/\{\{|\}\}/);
    expect(document.body.textContent).toContain('« Enregistrer un courrier »');
  });

  it('en néerlandais, fiche et libellés en néerlandais', async () => {
    wrap(<HelpButton />, '/registre', 'nl');
    fireEvent.click(screen.getByRole('button', { name: 'Help' }));
    await screen.findByText(/Dit scherm toont de ingeschreven brieven/);
    expect(screen.getByText('Een brief terugvinden')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\{\{|\}\}/);
  });

  it('une procédure se déplie : étapes, résultat et erreurs lisibles', async () => {
    wrap(<HelpButton />, '/enregistrer');
    fireEvent.click(screen.getByRole('button', { name: 'Aide' }));
    fireEvent.click(await screen.findByText('Enregistrer un courrier reçu'));
    await screen.findByText(/Vérifiez/);
    expect(screen.getAllByText('Résultat :').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Si ça ne marche pas :/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('En cas de problème').length).toBeGreaterThan(0);
  });

  it('un renvoi « Voir aussi » ouvre l\'autre fiche dans le même panneau', async () => {
    held = ['gestionnaire'];
    wrap(<HelpButton />, '/registre');
    fireEvent.click(screen.getByRole('button', { name: 'Aide' }));
    await screen.findByText(/Cet écran liste les courriers enregistrés/);
    const see = screen.getAllByRole('button').find((b) => b.textContent === 'Enregistrer un courrier');
    expect(see).toBeTruthy();
    fireEvent.click(see!);
    await screen.findByText('Enregistrer un courrier reçu');
  });

  it('les renvois ne proposent que les fiches des rôles de la personne', async () => {
    held = ['agent'];
    wrap(<HelpButton />, '/bannettes');
    fireEvent.click(screen.getByRole('button', { name: 'Aide' }));
    await screen.findByText('Où le trouver :');
    // Les trois renvois de la fiche des bannettes (registre, file « À enregistrer », comptes) ne sont pas de son rôle.
    expect(screen.queryByText('Voir aussi')).toBeNull();
    const see = screen.getAllByRole('button').map((b) => b.textContent);
    for (const other of ['Utilisateurs', 'Registre des entrées', 'À enregistrer']) expect(see).not.toContain(other);
  });

  it('aucun bouton Aide sur un écran sans fiche, ni sur l\'écran Aide lui-même', () => {
    const a = wrap(<HelpButton />, '/login');
    expect(screen.queryByRole('button', { name: 'Aide' })).toBeNull();
    a.unmount();
    wrap(<HelpButton />, '/help');
    expect(screen.queryByRole('button', { name: 'Aide' })).toBeNull();
  });
});

describe('centre d\'aide', () => {
  const menuText = () => (document.querySelector('.app-help-menu')?.textContent || '');

  it('le gestionnaire voit ses parcours et les fiches de ses rôles, rangées comme le menu, pas l\'administration des comptes', async () => {
    held = ['gestionnaire'];
    wrap(<HelpPage />, '/help');
    await screen.findByText('Parcours pas à pas');
    expect(menuText()).toContain('Enregistrer et répartir le courrier du jour');
    expect(menuText()).toContain('Réception du courrier');
    expect(menuText()).toContain('Types de courrier');
    expect(menuText()).not.toContain('Utilisateurs');
    expect(menuText()).not.toContain('Mettre l\'application en place');
    // Le premier parcours est ouvert : chaque étape renvoie à la procédure d'une fiche.
    expect(document.querySelector('.help-journey')).toBeTruthy();
    // 0.11.1 : boutons lus par leur libellé seul, sans le nom anglais de leur icône (« book », « printer »).
    expect(screen.getByRole('button', { name: "Imprimer le mode d'emploi" })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'À enregistrer : Déposer des fichiers scannés' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /À enregistrer : Déposer des fichiers scannés/ }));
    await screen.findByText(/Où le trouver/);
    expect(document.querySelector('.help-topic h2')?.textContent).toBe('À enregistrer');
    // La procédure du pas est dépliée, les autres non (défaut relevé le 16/12/2026 : la fiche s'ouvrait, procédure fermée).
    await waitFor(() => expect(document.getElementById('proc-inbox-deposer-des-fichiers-scannes')).toBeTruthy());
    expect(document.getElementById('proc-inbox-deposer-des-fichiers-scannes')?.textContent).toContain('Quand le copieur a produit les scans');
    expect(document.getElementById('proc-inbox-enregistrer-un-fichier-de-la-file')).toBeNull();
    // Refermée par la personne, la même procédure se redéplie si on la redemande depuis le parcours.
    fireEvent.click(screen.getByText('Déposer des fichiers scannés', { selector: '.ant-collapse-header *' }));
    await waitFor(() => expect(document.querySelector('#proc-inbox-deposer-des-fichiers-scannes')?.closest('.ant-collapse-content-active')).toBeFalsy());
    fireEvent.click(screen.getByRole('menuitem', { name: 'Enregistrer et répartir le courrier du jour' }));
    fireEvent.click(await screen.findByRole('button', { name: /À enregistrer : Déposer des fichiers scannés/ }));
    await waitFor(() => expect(document.querySelector('#proc-inbox-deposer-des-fichiers-scannes')?.closest('.ant-collapse-content-active')).toBeTruthy());
  });

  it('l\'administrateur voit toutes les fiches et tous les parcours', async () => {
    admin = true;
    wrap(<HelpPage />, '/help');
    await screen.findByText('Parcours pas à pas');
    for (const label of ['Utilisateurs', 'Entités et registres', 'Paramètres', 'Bannettes', 'Mettre l\'application en place', 'Traiter un courrier reçu']) expect(menuText(), label).toContain(label);
    expect(document.querySelectorAll('.app-help-menu [role=menuitem]').length).toBe(TOPICS.length + JOURNEYS.length + 3);
  });

  it('un agent ne lit que les fiches de son rôle ; ?topic= et #help- ouvrent une fiche permise', async () => {
    held = ['agent'];
    const a = wrap(<HelpPage />, '/help?topic=bannettes');
    await waitFor(() => expect(document.querySelector('.help-topic h2')?.textContent).toBe('Bannettes'));
    expect(menuText()).not.toContain('Registre des entrées');
    a.unmount();
    wrap(<HelpPage />, '/help#help-register');
    await screen.findByText('Parcours pas à pas');
    expect(document.querySelector('.help-topic')).toBeNull();
    expect(document.querySelector('.help-journey')).toBeTruthy();
  });

  it('recherche : les procédures qui contiennent le mot sont listées, sans accents ni majuscules ; un clic ouvre la fiche', async () => {
    held = ['gestionnaire'];
    wrap(<HelpPage />, '/help');
    await screen.findByText('Parcours pas à pas');
    fireEvent.change(screen.getByRole('searchbox', { name: "Rechercher dans l'aide" }), { target: { value: 'RECOMMANDE' } });
    const hit = await screen.findByText('Enregistrer un courrier : Enregistrer un recommandé');
    expect(screen.getByText(/résultat\(s\)/)).toBeInTheDocument();
    fireEvent.click(hit);
    await waitFor(() => expect(document.querySelector('.help-topic h2')?.textContent).toBe('Enregistrer un courrier'));
    await waitFor(() => expect(document.querySelector('#proc-registration-enregistrer-un-recommande')?.closest('.ant-collapse-content-active')).toBeTruthy());
    fireEvent.change(screen.getByRole('searchbox', { name: "Rechercher dans l'aide" }), { target: { value: 'zzzzzz' } });
    await screen.findByText('Aucun résultat.');
  });

  it('impression : parcours, fiches de la personne une par page, procédures dépliées', async () => {
    admin = true;
    wrap(<HelpPage />, '/help?print=1');
    await waitFor(() => expect(document.querySelectorAll('.help-topic').length).toBe(TOPICS.length));
    expect(document.querySelectorAll('.help-journey').length).toBe(JOURNEYS.length);
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.getAllByText('Résultat :').length).toBeGreaterThan(20);
    await waitFor(() => expect(window.print).toHaveBeenCalled(), { timeout: 3000 });
  });

  it('questions générales : un résultat de recherche déplie la question, même quand la liste est déjà affichée', async () => {
    wrap(<HelpPage />, '/help');
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Toutes les questions' }));
    await screen.findByText('Comment passer au thème sombre ?');
    expect(document.querySelector('.ant-collapse-content-active')).toBeNull();
    fireEvent.change(screen.getByRole('searchbox', { name: "Rechercher dans l'aide" }), { target: { value: 'theme SOMBRE' } });
    fireEvent.click(await screen.findByText('Comment passer au thème sombre ?'));
    await waitFor(() => expect(document.querySelector('.ant-collapse-item-active')?.textContent).toContain('Comment passer au thème sombre ?'));
  });

  it('Informations : contact du support en paramètre, jamais une personne dans le texte', async () => {
    admin = true;
    wrap(<HelpPage />, '/help');
    await screen.findByText('Parcours pas à pas');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Contact' }));
    await screen.findByText('Le support de test');
  });
});

const LOCAL = [
  { id: 1, topic_id: 'register', question_fr: 'Que faire d\'un courrier abîmé ?', question_nl: 'Wat te doen met een beschadigde brief?', answer_fr: 'Notez-le dans la remarque.', answer_nl: 'Noteer het in de opmerking.', is_active: 1 },
  { id: 2, topic_id: null, question_fr: 'À qui poser une question ?', question_nl: 'Aan wie stel ik een vraag?', answer_fr: 'Au support.', answer_nl: 'Aan de ondersteuning.', is_active: 1 },
  { id: 3, topic_id: 'register', question_fr: 'Ancienne question retirée', question_nl: 'Oude ingetrokken vraag', answer_fr: 'x', answer_nl: 'y', is_active: 0 },
];
const calls: { url: string; method?: string }[] = [];
function stubFaq() {
  calls.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string }) => {
    calls.push({ url, method: init?.method });
    const data = url.startsWith('/api/faq') ? LOCAL : {};
    return { ok: true, status: 200, statusText: 'OK', json: async () => ({ data, meta: { envelope: 1 }, pagination: { total: LOCAL.length, limit: 200, offset: 0 } }) };
  }));
}

describe('FAQ locale', () => {
  it('le panneau de l\'écran montre les questions locales de l\'écran, sans celles qui sont retirées', async () => {
    stubFaq();
    wrap(<HelpButton />, '/registre');
    fireEvent.click(screen.getByRole('button', { name: 'Aide' }));
    await screen.findByText('Que faire d\'un courrier abîmé ?');
    expect(screen.queryByText('Ancienne question retirée')).toBeNull();
    expect(calls.some((c) => c.url === '/api/faq?topic_id=register')).toBe(true);
  });

  it('en néerlandais, la question locale s\'affiche en néerlandais', async () => {
    stubFaq();
    wrap(<HelpButton />, '/registre', 'nl');
    fireEvent.click(screen.getByRole('button', { name: 'Help' }));
    await screen.findByText('Wat te doen met een beschadigde brief?');
  });

  it('centre d\'aide : questions générales et questions d\'écran ; le lecteur ne voit ni bouton d\'ajout ni question retirée', async () => {
    stubFaq();
    held = ['secretariat'];
    const a = wrap(<HelpPage />, '/help');
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Toutes les questions' }));
    await screen.findByText('À qui poser une question ?');
    expect(screen.getByText('Un écran manque dans mon menu.')).toBeInTheDocument();
    a.unmount();
    wrap(<HelpPage />, '/help?topic=register');
    await screen.findByText('Que faire d\'un courrier abîmé ?');
    expect(screen.queryByText('Ancienne question retirée')).toBeNull();
    expect(screen.queryByRole('button', { name: /Ajouter une question/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Retirer' })).toBeNull();
  });

  it('le gestionnaire du registre ajoute, corrige et retire ; il voit aussi les questions retirées', async () => {
    stubFaq();
    held = ['gestionnaire'];
    wrap(<HelpPage />, '/help?topic=register');
    await screen.findByText('Ancienne question retirée');
    expect(screen.getByRole('button', { name: /Ajouter une question/ })).toBeInTheDocument();
    // Les questions sont repliées : on ouvre une question active, puis la question retirée.
    fireEvent.click(screen.getByText('Que faire d\'un courrier abîmé ?'));
    await screen.findByRole('button', { name: 'Retirer' });
    expect(screen.getAllByRole('button', { name: 'Modifier' }).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByText('Ancienne question retirée'));
    await screen.findByText('Retirée');
    fireEvent.click(screen.getByRole('button', { name: /Ajouter une question/ }));
    await screen.findByText(/lue par toutes les personnes connectées/);
    for (const label of ['Écran concerné', 'Question en français', 'Question en néerlandais', 'Réponse en français', 'Réponse en néerlandais']) expect(screen.getByText(label)).toBeInTheDocument();
    expect(document.querySelectorAll('.ant-modal .ant-form-item-tooltip').length).toBe(5);
  });

  it('l\'administrateur gère aussi la FAQ ; un agent sans rôle de registre ne la gère pas', async () => {
    stubFaq();
    admin = true;
    const a = wrap(<HelpPage />, '/help');
    await screen.findByRole('button', { name: /Ajouter une question/ });
    a.unmount();
    admin = false; held = ['agent'];
    wrap(<HelpPage />, '/help');
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Toutes les questions' }));
    await screen.findByText('À qui poser une question ?');
    expect(screen.queryByRole('button', { name: /Ajouter une question/ })).toBeNull();
  });

  it('défaut de la 0.2.7 : plus aucune clé brute dans l\'impression complète, titres et questions compris', async () => {
    stubFaq();
    admin = true;
    wrap(<HelpPage />, '/help?print=1');
    await waitFor(() => expect(document.querySelectorAll('.help-topic').length).toBe(TOPICS.length));
    expect(document.body.textContent).not.toMatch(/\{\{|\}\}|\[\[/);
  });
});
