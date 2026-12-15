/**
 * Fin d'un fichier de tests (E114) : ce qu'Ant Design garde ouvert hors de l'arbre rendu est fermé avant le retrait de jsdom.
 * La course elle-même (un minuteur qui tombe pendant le retrait de l'environnement) ne se rejoue pas à la demande :
 * ces tests prouvent le mécanisme qui la supprime, et que `setup.ts` l'appelle bien à la fin de chaque fichier.
 */
import { describe, it, expect } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { Button, message, Modal, notification } from 'antd';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { endOfTestFile } from './fin-de-fichier';

describe('fin d’un fichier de tests', () => {
  it('un message resté ouvert est fermé, et son minuteur avec lui', async () => {
    render(<Button onClick={() => { message.error('Refus fictif du serveur', 60); }}>Provoquer</Button>);
    fireEvent.click(screen.getByText('Provoquer'));
    await waitFor(() => expect(document.querySelector('.ant-message-notice')).not.toBeNull());
    await endOfTestFile();
    expect(document.querySelector('.ant-message-notice')).toBeNull();
  });

  it('une notification et une confirmation restées ouvertes sont fermées aussi', async () => {
    notification.open({ message: 'Notification fictive', duration: 60 });
    Modal.confirm({ title: 'Confirmation fictive', content: 'Texte fictif' });
    await waitFor(() => {
      expect(document.querySelector('.ant-notification-notice')).not.toBeNull();
      expect(document.querySelector('.ant-modal-confirm')).not.toBeNull();
    });
    await endOfTestFile();
    await waitFor(() => {
      expect(document.querySelector('.ant-notification-notice')).toBeNull();
      expect(document.querySelector('.ant-modal-confirm')).toBeNull();
    });
  });

  it('rien d’ouvert : la fonction rend la main sans erreur, deux fois de suite', async () => {
    await endOfTestFile();
    await endOfTestFile();
    expect(document.querySelector('.ant-message-notice')).toBeNull();
  });

  it('`setup.ts` l’appelle à la fin de chaque fichier', () => {
    const setup = readFileSync(resolve(__dirname, 'setup.ts'), 'utf8');
    expect(setup).toMatch(/import \{ endOfTestFile, quietStaticHolders \} from '\.\/fin-de-fichier';/);
    expect(setup).toMatch(/^quietStaticHolders\(\);$/m);
    expect(setup).toMatch(/^afterAll\(endOfTestFile\);$/m);
  });
});
