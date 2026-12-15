/**
 * Fin d'un fichier de tests d'écran (E114).
 * Les messages, notifications et confirmations « statiques » d'Ant Design (`message.error(…)`, `Modal.confirm(…)`) vivent dans des racines React
 * à part, que le nettoyage de Testing Library ne démonte pas ; un message se ferme seul après quelques secondes, par un minuteur.
 * Quand ce minuteur tombe juste à la fin d'un fichier, React programme un rendu qui s'exécute après le retrait de l'environnement jsdom :
 * vitest relève alors « window is not defined » hors test et rend un code d'erreur alors que tous les tests ont réussi
 * (CI de la 0.7.1 sur `traitement.test.tsx`, CI de la 0.9.1 sur `suppleances.test.tsx`).
 * Deux mesures, posées par `setup.ts` pour tous les fichiers :
 * - `quietStaticHolders` rend ces racines sans animation : sous jsdom, une animation de sortie ne se termine jamais (aucun `transitionend`),
 *   et l'élément fermé resterait monté avec son minuteur ;
 * - `endOfTestFile`, à la fin de chaque fichier, ferme ce qui reste ouvert et laisse React finir avant de rendre la main.
 */
import type { ReactNode } from 'react';
import { act } from '@testing-library/react';
import { ConfigProvider, message, notification, Modal } from 'antd';

/** Messages, notifications et confirmations statiques sans animation (les écrans rendus par un test gardent leur propre réglage). */
export function quietStaticHolders(): void {
  ConfigProvider.config({ holderRender: (children: ReactNode) => <ConfigProvider theme={{ token: { motion: false } }}>{children}</ConfigProvider> });
}

const tick = () => new Promise<void>((resolve) => { setTimeout(resolve, 0); });

export async function endOfTestFile(): Promise<void> {
  await act(async () => {
    message.destroy();
    notification.destroy();
    Modal.destroyAll();
    await tick();
  });
  // Second tour : le démontage des racines d'Ant Design est lui-même programmé par React.
  await act(async () => { await tick(); });
}
