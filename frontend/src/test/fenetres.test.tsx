/**
 * Version 0.11.7 (E124, action 92) : contraste AA des fenêtres et des tiroirs. Défauts relevés en mesurant pour la première fois les
 * fenêtres et les tiroirs (help-capture/contraste.spec.ts, second test) : libellés des fiches (Descriptions) à 3,4:1 en clair et 4,4:1 en
 * sombre, texte des listes vides de la fiche d'un courrier à 1,8:1, confirmation « Appliquer la conservation » rendue hors du thème
 * (rouge « danger » d'Ant Design à 3,3:1). Données fictives ; le serveur est simulé.
 */
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { I18nProvider } from '../contexts/I18nContext';
import { FALLBACK_SETTINGS } from '../contexts/SettingsContext';
import { buildTheme } from '../App';
import GdprPage from '../pages/GdprPage';

const SRC = path.resolve(__dirname, '..');

/** Rapport de contraste WCAG 2.1 d'une couleur (#rgb, #rrggbb ou rgba) posée sur un fond opaque #rrggbb. */
function ratio(color: string, bg: string): number {
  const hex = (h: string) => { const x = h.replace('#', ''); const f = x.length === 3 ? x.split('').map((c) => c + c).join('') : x; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
  const under = hex(bg);
  const m = /rgba?\(([^)]+)\)/.exec(color);
  const top = m ? m[1].split(/[\s,/]+/).filter(Boolean).map(Number) : [...hex(color), 1];
  const a = top.length > 3 ? top[3] : 1;
  const fg = [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a));
  const lum = (c: number[]) => { const f = (v: number) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const [hi, lo] = [lum(fg), lum(under)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SETTINGS = { ...FALLBACK_SETTINGS, theme: { ...FALLBACK_SETTINGS.theme, primary: '#00857c', primary_text_dark: '#5fb8ad' } };

describe('Fenêtres et tiroirs : contraste AA (0.11.7, E124)', () => {
  it('les libellés des fiches (Descriptions) atteignent 4,5:1 en clair et en sombre', () => {
    const light = (buildTheme(SETTINGS, false).components as Record<string, { labelColor?: string }>).Descriptions?.labelColor;
    const dark = (buildTheme(SETTINGS, true).components as Record<string, { labelColor?: string }>).Descriptions?.labelColor;
    expect(light, 'libellé en clair').toBeTruthy();
    expect(dark, 'libellé en sombre').toBeTruthy();
    // Fonds mesurés : fiche (#ffffff), libellé encadré (#fafafa) ; en sombre, tiroir #1f1f1f.
    expect(ratio(light as string, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(ratio(light as string, '#fafafa')).toBeGreaterThanOrEqual(4.5);
    expect(ratio(dark as string, '#1f1f1f')).toBeGreaterThanOrEqual(4.5);
  });

  it('le texte des listes vides de la fiche (« Aucune tâche… ») prend le gris secondaire', () => {
    const css = fs.readFileSync(path.join(SRC, 'index.css'), 'utf8');
    const rule = /([^{}]*\.ant-list-empty-text[^{}]*)\{([^}]*)\}/.exec(css);
    expect(rule, 'règle .ant-list-empty-text dans index.css').toBeTruthy();
    expect((rule as RegExpExecArray)[2]).toMatch(/color:\s*var\(--app-text-secondary\)/);
    for (const [bg, v] of [['#ffffff', '#666'], ['#1f1f1f', 'rgba(255, 255, 255, 0.65)']]) expect(ratio(v, bg)).toBeGreaterThanOrEqual(4.5);
    expect(css).toMatch(/--app-text-secondary:\s*#666;/);
    expect(css).toMatch(/--app-text-secondary:\s*rgba\(255, 255, 255, 0\.65\);/);
  });

  it('aucune confirmation « statique » d’Ant Design (Modal.confirm, info, warning…) : elles ignorent le thème', () => {
    const files: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'test') walk(p); } else if (/\.tsx?$/.test(e.name)) files.push(p); } };
    walk(SRC);
    const found = files.filter((f) => /\bModal\.(confirm|info|success|error|warning|warn)\s*\(/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(SRC, f));
    expect(found).toEqual([]);
  });
});

describe('Confirmation « Appliquer la conservation » rendue dans le thème (0.11.7)', () => {
  beforeEach(() => {
    const gdpr = { register_fr: 'Registre fictif', register_nl: 'Fictief register', rights_fr: '', rights_nl: '', dpo_contact: 'dpo@exemple.test', aipd_status: 'en_cours', aipd_ref: '',
      retention: [], recipients: [], can_edit: true, anonymisations: [] };
    vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data: url === '/api/gdpr' ? gdpr : null, meta: { envelope: 1 } }) })));
  });

  it('la fenêtre de confirmation porte le thème de l’application (et non celui d’Ant Design par défaut)', async () => {
    render(<ConfigProvider theme={buildTheme(SETTINGS, false)}><I18nProvider><MemoryRouter initialEntries={['/rgpd']}><GdprPage /></MemoryRouter></I18nProvider></ConfigProvider>);
    fireEvent.click(await screen.findByRole('tab', { name: 'Conservation' }));
    const run = await screen.findByRole('button', { name: 'Appliquer maintenant' });
    fireEvent.click(run);
    const dialog = await waitFor(() => { const d = document.querySelector('.ant-modal-confirm'); expect(d).toBeTruthy(); return d as HTMLElement; });
    // Le jeton du thème se lit dans la classe css-… qu'Ant Design pose sur chaque élément : même classe que les boutons de l'écran.
    const hash = (el: Element) => [...el.classList].find((c) => c.startsWith('css-'));
    const ok = dialog.querySelector('.ant-modal-confirm-btns .ant-btn-dangerous') as HTMLElement;
    expect(ok, 'bouton « Appliquer maintenant » de la confirmation').toBeTruthy();
    expect(hash(ok)).toBeTruthy();
    expect(hash(ok)).toBe(hash(run.closest('.ant-btn') as HTMLElement));
    // Rien n'est lancé : la confirmation est seulement ouverte.
    expect((fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls.some(([u]) => String(u).includes('retention-run/run'))).toBe(false);
  });
});
