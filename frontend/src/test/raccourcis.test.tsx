/**
 * Raccourcis clavier (CE-151) et visite guidée (CE-157), version 0.6.2 (E95). Un raccourci ne fait que ce que fait le bouton visible
 * qu'il vise ; « ? » hors d'un champ ouvre la liste ; la visite s'ouvre une fois par écran principal, jamais sous un outil d'essai,
 * et se relance par le menu.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { I18nProvider } from '../contexts/I18nContext';
import { SettingsProvider, FALLBACK_SETTINGS } from '../contexts/SettingsContext';
import Shortcuts, { shortcutFor } from '../components/Shortcuts';
import GuidedTour, { tourSeen } from '../components/GuidedTour';

const wrap = (ui: React.ReactElement, at = '/registre', lang: 'fr' | 'nl' = 'fr') => (
  <SettingsProvider value={{ settings: FALLBACK_SETTINGS, reload: async () => {} }}>
    <I18nProvider defaultLang={lang}><MemoryRouter initialEntries={[at]}>{ui}</MemoryRouter></I18nProvider>
  </SettingsProvider>
);
const key = (k: string, extra: Partial<KeyboardEventInit> = {}, target: Window | Element = window) => fireEvent.keyDown(target, { key: k, ...extra });

describe('raccourcis : touches reconnues', () => {
  it('chaque combinaison donne son action, et rien d’autre', () => {
    const k = (key: string, m: Partial<KeyboardEvent> = {}) => shortcutFor({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...m }, false);
    expect(k('Enter', { ctrlKey: true })).toBe('save');
    expect(k('Enter', { metaKey: true })).toBe('save');
    expect(k('PageDown', { altKey: true })).toBe('next');
    expect(k('PageUp', { altKey: true })).toBe('prev');
    expect(k('a', { altKey: true })).toBe('attribute');
    expect(k('P', { altKey: true })).toBe('take');
    expect(k('?')).toBe('help');
    for (const [key, m] of [['Enter', {}], ['a', {}], ['p', { ctrlKey: true }], ['PageDown', {}], ['ArrowRight', { altKey: true }], ['a', { altKey: true, ctrlKey: true }]] as const) expect(k(key, m)).toBeNull();
    expect(shortcutFor({ key: '?', ctrlKey: false, metaKey: false, altKey: false, shiftKey: true }, true)).toBeNull();
  });
});

describe('raccourcis : effet à l’écran', () => {
  it('Ctrl + Entrée clique le bouton d’enregistrement visible ; désactivé ou absent, rien', () => {
    const onSave = vi.fn();
    const { rerender } = render(wrap(<><Shortcuts /><button data-shortcut="save" onClick={onSave}>Enregistrer</button></>));
    key('Enter', { ctrlKey: true });
    expect(onSave).toHaveBeenCalledTimes(1);
    rerender(wrap(<><Shortcuts /><button data-shortcut="save" disabled onClick={onSave}>Enregistrer</button></>));
    key('Enter', { ctrlKey: true });
    rerender(wrap(<><Shortcuts /></>));
    key('Enter', { ctrlKey: true });
    expect(onSave).toHaveBeenCalledTimes(1);
  });
  it('Alt + Page suivante et précédente changent de fichier ; Alt + P prend en charge ; Alt + A mène au formulaire', () => {
    const next = vi.fn(); const prev = vi.fn(); const take = vi.fn();
    render(wrap(<><Shortcuts /><button data-shortcut="prev" onClick={prev}>p</button><button data-shortcut="next" onClick={next}>n</button>
      <button data-shortcut="take" onClick={take}>t</button><form data-shortcut="attribute"><input aria-label="Service traitant" /></form></>));
    key('PageDown', { altKey: true });
    key('PageUp', { altKey: true });
    key('p', { altKey: true });
    key('a', { altKey: true });
    expect([next.mock.calls.length, prev.mock.calls.length, take.mock.calls.length]).toEqual([1, 1, 1]);
    expect(document.activeElement).toBe(screen.getByLabelText('Service traitant'));
  });
  it('« ? » hors d’un champ ouvre la liste traduite ; dans un champ, il s’écrit normalement', async () => {
    const { unmount } = render(wrap(<><Shortcuts /><input aria-label="Objet" /></>));
    key('?', {}, screen.getByLabelText('Objet'));
    expect(screen.queryByText('Raccourcis clavier')).toBeNull();
    key('?');
    expect(await screen.findByText('Raccourcis clavier')).toBeTruthy();
    expect(screen.getByText('Ctrl + Entrée')).toBeTruthy();
    expect(screen.getByText('Prendre le courrier en charge')).toBeTruthy();
    unmount();
    render(wrap(<Shortcuts />, '/registre', 'nl'));
    act(() => { window.dispatchEvent(new Event('courrier:shortcuts')); });
    expect(await screen.findByText('Sneltoetsen')).toBeTruthy();
    expect(screen.getByText('Ctrl + Enter')).toBeTruthy();
    expect(screen.getByText('Alt + Page Down')).toBeTruthy();
  });
});

describe('visite guidée', () => {
  beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); window.localStorage.clear(); Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true }); });
  afterEach(() => { vi.useRealTimers(); window.localStorage.clear(); });
  const page = <main id="main-content"><h1>Registre des entrées</h1><button data-tour="help">Aide</button></main>;

  it('s’ouvre à la première ouverture d’un écran principal, puis plus jamais une fois fermée', async () => {
    const { unmount } = render(wrap(<>{page}<GuidedTour /></>));
    await act(async () => { vi.advanceTimersByTime(800); });
    expect(await screen.findByText(/Retrouvez, consultez|registre/i, { selector: '.ant-tour-description *, .ant-tour-description' })).toBeTruthy();
    fireEvent.click(document.querySelector('.ant-tour-close') as HTMLElement);
    expect(tourSeen('register')).toBe(true);
    unmount();
    render(wrap(<>{page}<GuidedTour /></>));
    await act(async () => { vi.advanceTimersByTime(800); });
    expect(document.querySelector('.ant-tour')).toBeNull();
  });
  it('ne s’ouvre pas sous un outil d’essai (scripts de recette), ni sur un écran secondaire', async () => {
    Object.defineProperty(navigator, 'webdriver', { value: true, configurable: true });
    const { unmount } = render(wrap(<>{page}<GuidedTour /></>));
    await act(async () => { vi.advanceTimersByTime(800); });
    expect(document.querySelector('.ant-tour')).toBeNull();
    unmount();
    Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true });
    render(wrap(<>{page}<GuidedTour /></>, '/contacts'));
    await act(async () => { vi.advanceTimersByTime(800); });
    expect(document.querySelector('.ant-tour')).toBeNull();
  });
  it('la touche Échap ferme la visite et la marque comme vue', async () => {
    render(wrap(<>{page}<GuidedTour /></>));
    await act(async () => { vi.advanceTimersByTime(800); });
    await waitFor(() => expect(document.querySelector('.ant-tour')).not.toBeNull());
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(document.querySelector('.ant-tour:not(.ant-tour-hidden)')).toBeNull());
    expect(tourSeen('register')).toBe(true);
  });
  it('se relance par le menu même déjà vue', async () => {
    window.localStorage.setItem('courrier.visite.register', '1');
    render(wrap(<>{page}<GuidedTour /></>));
    await act(async () => { vi.advanceTimersByTime(800); });
    expect(document.querySelector('.ant-tour')).toBeNull();
    act(() => { window.dispatchEvent(new Event('courrier:tour')); });
    await waitFor(() => expect(document.querySelector('.ant-tour')).not.toBeNull());
    expect(screen.getByText('Suivant')).toBeTruthy();
  });
});
