/**
 * Noms lus des icônes et des commandes à icône seule (E125, action 81, version 0.11.5 ; standard 12).
 * Une icône d'Ant Design garde par défaut son nom anglais (« plus », « search »…), lu seul ou devant le libellé de la commande.
 * La règle de kit/icon-names.ts, posée par le fournisseur de langue : icône au nom par défaut cachée, icône nommée en français gardée,
 * commande d'Ant Design sans libellé nommée dans la langue de la personne.
 */
import React from 'react';
import fs from 'fs';
import path from 'path';
import { afterEach, describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { Button, ConfigProvider, Input, InputNumber, Pagination } from 'antd';
import frFR from 'antd/es/locale/fr_FR';
import nlNL from 'antd/es/locale/nl_NL';
import { PaperClipOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { I18nProvider } from '../contexts/I18nContext';
import { hasDefaultName, nameIcons } from '../kit/icon-names';
import { translations } from '../i18n';

const tr = (lang: 'fr' | 'nl') => (k: string) => translations[k]?.[lang] || k;

/** Icônes d'Ant Design encore exposées au lecteur d'écran sous leur nom anglais. */
const englishIcons = (root: ParentNode) => [...root.querySelectorAll('.anticon[role="img"]')]
  .filter((i) => hasDefaultName(i) && i.getAttribute('aria-hidden') !== 'true' && !i.closest('[aria-hidden="true"]')).map((i) => i.getAttribute('aria-label'));

function wrap(node: React.ReactNode, lang: 'fr' | 'nl' = 'fr') {
  return <I18nProvider defaultLang={lang}><ConfigProvider locale={lang === 'nl' ? nlNL : frFR}>{node}</ConfigProvider></I18nProvider>;
}

describe('règle des noms d’icône, sur un fragment de page', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('une icône au nom anglais par défaut est cachée ; une icône nommée en français reste lue', () => {
    document.body.innerHTML = '<button><span role="img" aria-label="plus" class="anticon anticon-plus"></span><span>Nouveau</span></button>'
      + '<span role="img" aria-label="Fichiers : 2" class="anticon anticon-paper-clip"></span>';
    nameIcons(document.body, tr('fr'));
    expect(document.querySelector('.anticon-plus')!.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('.anticon-paper-clip')!.hasAttribute('aria-hidden')).toBe(false);
    expect(englishIcons(document.body)).toEqual([]);
  });

  it('une commande dont le seul nom était l’icône prend le nom de sa bulle, ou celui du dictionnaire, et suit la langue', () => {
    document.body.innerHTML = '<ul><li title="Page précédente"><button class="ant-pagination-item-link"><span role="img" aria-label="left" class="anticon anticon-left"></span></button></li></ul>'
      + '<button class="ant-input-search-button"><span role="img" aria-label="search" class="anticon anticon-search"></span></button>'
      + '<span role="button" aria-label="Increase Value" class="ant-input-number-handler ant-input-number-handler-up"></span>'
      + '<button class="ant-input-search-button">Chercher</button>';
    nameIcons(document.body, tr('fr'));
    const [prev, search, own] = [...document.querySelectorAll('button')];
    expect(prev.getAttribute('aria-label')).toBe('Page précédente');
    expect(search.getAttribute('aria-label')).toBe('Rechercher');
    expect(document.querySelector('.ant-input-number-handler-up')!.getAttribute('aria-label')).toBe('Augmenter');
    expect(own.hasAttribute('aria-label')).toBe(false);
    nameIcons(document.body, tr('nl'));
    expect(search.getAttribute('aria-label')).toBe('Zoeken');
    expect(document.querySelector('.ant-input-number-handler-up')!.getAttribute('aria-label')).toBe('Verhogen');
    document.body.insertAdjacentHTML('beforeend', '<span aria-label="to" class="ant-picker-separator"><span role="img" aria-label="swap-right" class="anticon anticon-swap-right"></span></span>');
    nameIcons(document.body, tr('nl'));
    expect(document.querySelector('.ant-picker-separator')!.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('règle des noms d’icône, posée par le fournisseur de langue sur les composants réels', () => {
  for (const lang of ['fr', 'nl'] as const) {
    it(`bouton à icône et libellé, champ de recherche, pagination, nombre, icône porteuse de sens (${lang})`, async () => {
      const { container } = render(wrap(<>
        <Button icon={<PlusOutlined />}>Nouveau</Button>
        <Input.Search name="q" aria-label="Zone de recherche" enterButton />
        <Pagination total={60} pageSize={10} />
        <InputNumber name="n" aria-label="Durée" />
        <PaperClipOutlined aria-label="Fichiers : 2" />
        <Button aria-label="Recherche globale" icon={<SearchOutlined />} />
      </>, lang));
      await waitFor(() => expect(englishIcons(container)).toEqual([]));
      // Le libellé seul, sans « plus » devant.
      expect(screen.getByRole('button', { name: 'Nouveau' })).toBeTruthy();
      const names = translations;
      await waitFor(() => expect(screen.getByRole('button', { name: names['a11y.control.search'][lang] })).toBeTruthy());
      expect(screen.getByRole('button', { name: names['a11y.control.increase'][lang] })).toBeTruthy();
      expect(screen.getByRole('button', { name: names['a11y.control.decrease'][lang] })).toBeTruthy();
      expect(screen.getByRole('button', { name: lang === 'fr' ? 'Page précédente' : 'Vorige pagina' })).toBeTruthy();
      expect(screen.getByRole('img', { name: 'Fichiers : 2' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Recherche globale' })).toBeTruthy();
      expect(screen.queryByRole('button', { name: /^(Increase|Decrease) Value$/ })).toBeNull();
      // Chaque bouton a un nom.
      for (const b of screen.getAllByRole('button')) expect(b.getAttribute('aria-label') || (b.textContent || '').trim(), b.outerHTML.slice(0, 120)).toBeTruthy();
    });
  }

  it('une icône ajoutée après le premier rendu est cachée à son tour', async () => {
    function Later() {
      const [shown, setShown] = React.useState(false);
      React.useEffect(() => { setTimeout(() => setShown(true), 10); }, []);
      return shown ? <Button icon={<PlusOutlined />}>Ajouter</Button> : null;
    }
    const { container } = render(wrap(<Later />));
    await screen.findByText('Ajouter');
    await waitFor(() => expect(englishIcons(container)).toEqual([]));
    expect(screen.getByRole('button', { name: 'Ajouter' })).toBeTruthy();
  });
});

describe('noms écrits en anglais par Ant Design, contrôlés dans le code de chaque écran', () => {
  const SRC = path.resolve(process.cwd(), 'src');
  const sources = (dir: string): string[] => fs.readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) return f === 'test' ? [] : sources(p);
    return /\.tsx$/.test(f) ? [p] : [];
  });
  /** Balises ouvrantes d'un composant dans le code (jusqu'au « > » qui la ferme, accolades comprises). */
  const openings = (code: string, tag: string) => {
    const out: string[] = [];
    for (let i = code.indexOf(`<${tag}`); i >= 0; i = code.indexOf(`<${tag}`, i + 1)) {
      if (/[A-Za-z]/.test(code[i + tag.length + 1] || '')) continue;
      // Type générique éventuel (« <Segmented<Resource> ») : la balise commence après lui.
      let depth = 0; let j = code[i + tag.length + 1] === '<' ? code.indexOf('>', i + tag.length + 1) + 1 : i;
      for (; j < code.length; j += 1) { const c = code[j]; if (c === '{') depth += 1; else if (c === '}') depth -= 1; else if (c === '>' && depth === 0) break; }
      out.push(code.slice(i, j + 1));
    }
    return out;
  };

  it('chaque sélecteur segmenté porte un nom : sans lui, le lecteur d’écran lit « segmented control »', () => {
    const missing = sources(SRC).flatMap((f) => openings(fs.readFileSync(f, 'utf8'), 'Segmented').filter((o) => !/aria-label=/.test(o)).map((o) => `${path.relative(SRC, f)} : ${o.slice(0, 80)}`));
    expect(missing).toEqual([]);
  });

  it('chaque tableau à cases à cocher nomme sa case de tête : sans nom, le lecteur d’écran lit « Select all »', () => {
    const files = sources(SRC).filter((f) => /rowSelection=\{\{/.test(fs.readFileSync(f, 'utf8')));
    expect(files.length).toBeGreaterThan(0);
    const missing = files.filter((f) => !/getTitleCheckboxProps: \(\) => \(\{ 'aria-label': t\(/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(SRC, f));
    expect(missing).toEqual([]);
  });
});
