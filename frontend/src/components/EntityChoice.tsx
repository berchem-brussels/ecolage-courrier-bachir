/**
 * Entité active (CE-002, E3, version 0.6.2). Le choix se fait une seule fois, dans l'en-tête (`HeaderEntity`), et vaut pour
 * tous les écrans. Il est gardé dans l'adresse (`?entite=CODE`, pour qu'un lien reste exact) et retenu dans le navigateur
 * (commodité seulement : sans stockage, l'application prend la première entité permise). Chaque écran ne propose que les
 * entités où la personne a le rôle voulu : si l'entité active n'en fait pas partie, l'écran prend la première permise.
 */
import { useSearchParams } from 'react-router-dom';
import type { Entity } from '../labels';

const KEY = 'courrier.entite';

export function readStoredEntity(): string | null {
  try { return window.localStorage.getItem(KEY); } catch { return null; }
}

export function storeEntity(code: string): void {
  try { window.localStorage.setItem(KEY, code); } catch { /* stockage indisponible : le choix reste dans l'adresse */ }
}

export function useEntityParam(allowed: Entity[]): Entity | undefined {
  const [params] = useSearchParams();
  const code = params.get('entite') || readStoredEntity();
  return allowed.find((e) => e.code === code) || allowed[0];
}

/** Gardé pour les écrans : le choix est désormais dans l'en-tête, ce composant n'affiche plus rien. */
export default function EntityChoice(_props: { allowed: Entity[]; value?: Entity }) {
  return null;
}
