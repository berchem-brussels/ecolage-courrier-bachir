/**
 * Contrôle visuel du kit de Renaud (0.11.0) : contraste WCAG AA (règle color-contrast d'axe-core) de chaque écran du menu, du centre
 * d'aide, du panneau d'aide et du menu ouvert (recherche, vue Par parcours, barre repliée), en clair et en sombre, à 360, 768 et 1280 px.
 * Pas de défilement horizontal de la page. Cible : l'instance de démonstration (npm run help:demo) ; le thème est posé par l'API des
 * préférences, puis remis en clair. Vues écrites dans VIS_OUT (dossier temporaire par défaut), pour une relecture à l'œil.
 * Résultat : contraste.txt ; le test échoue s'il reste un défaut de contraste ou un défilement horizontal.
 */
import { test, expect, type Page } from '@playwright/test';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { MENU } from '../src/kit/menu';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const OUT = process.env.VIS_OUT || path.join(os.tmpdir(), 'courrier-contraste');
const WIDTHS = (process.env.VIS_WIDTHS || '360,768,1280').split(',').map(Number);
const THEMES = (process.env.VIS_THEMES || 'clair,sombre').split(',');

async function pref(page: Page, body: Record<string, string>) {
  const status = await page.evaluate(async (b) => {
    const me = await (await fetch('/api/auth/me')).json();
    return (await fetch('/api/auth/preferences', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.data.csrf_token }, body: JSON.stringify(b) })).status;
  }, body);
  expect(status, `préférences ${JSON.stringify(body)}`).toBe(200);
}

/** Défauts de contraste de la page affichée : « sélecteur (rapport mesuré / rapport demandé) ». */
async function contrast(page: Page): Promise<string[]> {
  if (!(await page.evaluate(() => 'axe' in window))) await page.addScriptTag({ path: AXE });
  return page.evaluate(async () => {
    // @ts-expect-error axe est posé sur la page par addScriptTag
    const r = await window.axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast'] }, resultTypes: ['violations'] });
    return r.violations.flatMap((v: { nodes: { target: string[]; any: { data?: { contrastRatio?: number; expectedContrastRatio?: string } }[] }[] }) => v.nodes.map((n) => {
      const d = n.any[0]?.data || {};
      return `${n.target.join(' ')} (${d.contrastRatio ?? '?'} / ${d.expectedContrastRatio ?? '?'})`;
    }));
  });
}

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('contraste et largeur du kit, clair et sombre, 360 / 768 / 1280 px', async ({ page }) => {
  test.setTimeout(45 * 60 * 1000);
  fs.mkdirSync(OUT, { recursive: true });
  await page.goto('/login?local=1');
  await page.fill('#email', process.env.HELP_USER || '');
  await page.fill('#password', process.env.HELP_PASSWORD || '');
  await page.click('button[type=submit]');
  await page.waitForURL((u) => !u.pathname.startsWith('/login'));
  await page.waitForLoadState('networkidle');
  const report: string[] = [];
  const bad: string[] = [];
  const check = async (label: string, shot?: string) => {
    const c = await contrast(page);
    const o = await overflow(page);
    report.push(`${c.length || o > 1 ? 'DÉFAUT' : 'OK    '} ${label}${o > 1 ? ` : défilement horizontal de ${o} px` : ''}${c.length ? ` : ${c.join(' ; ')}` : ''}`);
    if (c.length || o > 1) bad.push(label);
    if (shot) await page.screenshot({ path: path.join(OUT, `${shot}.png`) });
  };
  try {
    for (const theme of THEMES) {
      await pref(page, { theme, preferred_lang: 'fr', ui_menu_view: 'themes' });
      for (const w of WIDTHS) {
        await page.setViewportSize({ width: w, height: 900 });
        const mobile = w < 768;
        // Chaque écran du menu ; un écran refusé au compte de démonstration (l'application redirige) est sauté.
        for (const p of MENU.map((e) => e.path)) {
          await page.goto(p); await page.waitForLoadState('networkidle'); await page.waitForTimeout(400);
          if (new URL(page.url()).pathname !== p) continue;
          await check(`${theme} ${w} ${p}`, p === '/registre' || p === '/help' ? `${theme}-${w}${p.replace(/\//g, '-')}` : undefined);
        }
        // Panneau d'aide de l'écran.
        await page.goto('/registre'); await page.waitForLoadState('networkidle');
        await page.locator('header button[aria-label="Aide"]').click(); await page.waitForSelector('.ant-drawer .help-topic'); await page.waitForTimeout(600);
        await check(`${theme} ${w} panneau d'aide du registre`, `${theme}-${w}-panneau`);
        await page.keyboard.press('Escape'); await page.waitForTimeout(300);
        // Menu ouvert : sur téléphone dans un tiroir ; recherche, vue Par parcours.
        if (mobile) { await page.locator('header button[aria-label="Ouvrir ou fermer le menu"]').click(); await page.waitForSelector('.ant-drawer .app-nav'); await page.waitForTimeout(500); }
        await page.locator('.app-menu-find input').fill('reg'); await page.waitForTimeout(300);
        await check(`${theme} ${w} menu : « Trouver un écran »`, `${theme}-${w}-trouver`);
        await page.locator('.app-menu-find input').fill('');
        await page.locator('.app-menu-view .ant-segmented-item').nth(1).click(); await page.waitForTimeout(500);
        await check(`${theme} ${w} menu Par parcours`, `${theme}-${w}-parcours`);
        await page.locator('.app-menu-view .ant-segmented-item').nth(0).click(); await page.waitForTimeout(400);
        if (mobile) await page.keyboard.press('Escape');
        // Barre repliée (poste de travail) : icônes des groupes, entrées au survol.
        if (!mobile) {
          await page.locator('header button[aria-label="Ouvrir ou fermer le menu"]').click(); await page.waitForTimeout(400);
          await page.locator('.app-nav > .ant-menu-submenu').first().hover(); await page.waitForSelector('.ant-menu-submenu-popup:not(.ant-menu-submenu-hidden)'); await page.waitForTimeout(400);
          await check(`${theme} ${w} barre repliée, groupe survolé`, `${theme}-${w}-replie`);
          await page.mouse.move(w - 10, 600); await page.waitForTimeout(300);
          await page.locator('header button[aria-label="Ouvrir ou fermer le menu"]').click(); await page.waitForTimeout(400);
        }
      }
    }
  } finally {
    await pref(page, { theme: 'clair', ui_menu_view: 'themes' }).catch(() => undefined);
    await page.setViewportSize({ width: 1440, height: 900 });
    fs.writeFileSync(path.join(HERE, 'contraste.txt'), report.join('\n') + '\n');
  }
  expect(bad, `écrans en défaut (voir help-capture/contraste.txt) : ${bad.join(', ')}`).toEqual([]);
});
