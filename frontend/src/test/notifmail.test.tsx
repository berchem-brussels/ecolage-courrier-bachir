/**
 * Version 0.6.5 : choix des notifications par courriel (CE-141). La fenêtre lit le choix de la personne, l'enregistre par les
 * préférences, dit quand la messagerie n'est pas réglée, et rappelle que le courriel ne porte ni l'objet ni l'expéditeur.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { I18nProvider } from '../contexts/I18nContext';

const state = vi.hoisted(() => ({ user: null as Record<string, unknown> | null, save: vi.fn(async () => {}) }));
vi.mock('../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../contexts/AuthContext')>()),
  useAuth: () => ({ user: state.user, loading: false, isAdmin: false, login: async () => {}, logout: async () => {}, refresh: async () => {}, savePreferences: state.save }),
}));

import NotifyEmailModal from '../components/NotifyEmailModal';

const show = (onClose = vi.fn()) => { render(<I18nProvider><NotifyEmailModal open onClose={onClose} /></I18nProvider>); return onClose; };

describe('notifications par courriel', () => {
  beforeEach(() => { state.save = vi.fn(async () => {}); state.user = { id: 1, notify_email: 'aucune', mail_ready: false, entity_roles: [] }; });

  it('montre le choix enregistré, avertit quand la messagerie n’est pas réglée, enregistre le nouveau choix', async () => {
    const onClose = show();
    expect((screen.getByRole('radio', { name: /Aucun courriel/ }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText(/pas encore réglée/)).toBeTruthy();
    expect(screen.getByText(/jamais l’objet ni l’expéditeur/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /résumé chaque matin/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(state.save).toHaveBeenCalledWith({ notify_email: 'quotidien' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const r = await axe.run(document.body, { rules: { region: { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  it('sans avertissement quand la messagerie est réglée ; reprend le choix « immédiatement »', () => {
    state.user = { id: 1, notify_email: 'immediate', mail_ready: true, entity_roles: [] };
    show();
    expect(screen.queryByText(/pas encore réglée/)).toBeNull();
    expect((screen.getByRole('radio', { name: /Immédiatement/ }) as HTMLInputElement).checked).toBe(true);
  });
});
