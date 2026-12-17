/** Chargement des paramètres publics de l'instance, par api.ts comme tout appel (standard v3.2, section 6.2), et pose des couleurs en variables CSS. */
import api from './api';
import { FALLBACK_SETTINGS, type InstanceSettings } from './contexts/SettingsContext';

export async function loadSettings(): Promise<InstanceSettings> {
  try {
    return await api.get<InstanceSettings>('/settings/public');
  } catch {
    return FALLBACK_SETTINGS;
  }
}

export function applyThemeVariables(s: InstanceSettings) {
  const r = document.documentElement.style;
  r.setProperty('--app-primary', s.theme.primary);
  r.setProperty('--app-primary-text', s.theme.primary);
  r.setProperty('--app-primary-text-dark', s.theme.primary_text_dark);
  r.setProperty('--app-menu-bg', s.theme.menu_bg);
  r.setProperty('--app-selection', s.theme.selection);
  r.setProperty('--app-selection-dark', s.theme.selection_dark);
  // 0.11.0, kit de Renaud : fond de l'élément choisi d'un menu, tiré de la couleur de l'institution (clair : 10 % sur blanc ;
  // sombre : 30 % sur le fond des cadres), pour que le texte de la couleur de l'institution y garde un contraste AA.
  r.setProperty('--app-tint-primary-light', mix(s.theme.primary, '#ffffff', 0.1));
  r.setProperty('--app-tint-primary-dark', mix(s.theme.primary, '#1f1f1f', 0.3));
}

/** Mélange de deux couleurs #rrggbb : `part` de la première, le reste de la seconde. Une couleur mal formée rend la seconde. */
export function mix(color: string, base: string, part: number): string {
  const rgb = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : null);
  const a = rgb(color); const b = rgb(base);
  if (!a || !b) return base;
  return `#${a.map((v, i) => Math.round(v * part + b[i] * (1 - part)).toString(16).padStart(2, '0')).join('')}`;
}
