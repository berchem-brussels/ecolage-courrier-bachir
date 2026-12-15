/** Polyfills nécessaires à Ant Design 5 en jsdom (patron SAGA src/test/setup.ts). */
import '@testing-library/jest-dom/vitest';

window.matchMedia = window.matchMedia || ((query: string) => ({
  matches: false, media: query, onchange: null,
  addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
})) as unknown as typeof window.matchMedia;
class RO { observe() {} unobserve() {} disconnect() {} }
(window as unknown as { ResizeObserver: unknown }).ResizeObserver = (window as unknown as { ResizeObserver?: unknown }).ResizeObserver || RO;
window.scrollTo = window.scrollTo || (() => {});

// Extensions dayjs posées par App.tsx au démarrage de l'application ; les tests qui montent un composant seul les reçoivent ici.
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import localizedFormat from 'dayjs/plugin/localizedFormat';
dayjs.extend(utc);
dayjs.extend(localizedFormat);

// Attente des assertions asynchrones (waitFor, findBy…) : 1 s par défaut. Dans la suite complète, sur le serveur d'intégration de GitHub
// (deux cœurs partagés), la validation d'un formulaire Ant Design et sa requête dépassent parfois cette seconde : le test
// « le modèle s'enregistre pour la langue de l'onglet » échouait ainsi de temps en temps (0.6.2, ECARTS-CDC section 4). 5 s laissent la marge
// sans masquer un vrai défaut : une attente qui n'aboutit jamais échoue toujours.
import { configure } from '@testing-library/react';
configure({ asyncUtilTimeout: 5000 });

// Messages et confirmations statiques d'Ant Design : sans animation, et fermés à la fin de chaque fichier, pour qu'aucun rendu
// ne s'exécute après le retrait de jsdom (E114, `fin-de-fichier.tsx`).
import { afterAll } from 'vitest';
import { endOfTestFile, quietStaticHolders } from './fin-de-fichier';
quietStaticHolders();
afterAll(endOfTestFile);
