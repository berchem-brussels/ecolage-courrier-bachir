/**
 * Filtres et tri des listes du courrier (CDC CE-121), gardés dans l'adresse de la page : un lien partagé rouvre la même liste.
 * Les noms d'adresse sont en français (du, au, type, service, urgence, niveau, tri, ordre) ; l'API reçoit ses propres noms.
 */
import type { SorterResult } from 'antd/es/table/interface';

export const SORTABLE = ['number', 'received_date', 'registered_at', 'sender', 'subject', 'type', 'status', 'service', 'due'] as const;
const API_NAME: Record<string, string> = { du: 'date_from', au: 'date_to', type: 'type_id', service: 'service_id', urgence: 'urgency', niveau: 'confidentiality', retard: 'late' };
export const FILTER_PARAMS = Object.keys(API_NAME);

/** Filtres de l'adresse, sous les noms de l'API. */
export function filtersFromParams(p: URLSearchParams): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(API_NAME)) { const val = p.get(k); if (val) out[v] = val; }
  return out;
}

export const activeFilterCount = (p: URLSearchParams) => FILTER_PARAMS.filter((k) => p.get(k)).length;

/** Tri de l'adresse ; absent : le plus récent d'abord (le serveur applique son tri par défaut). */
export function sortFromParams(p: URLSearchParams): { sort?: string; order?: string } {
  const tri = p.get('tri');
  if (!tri || !(SORTABLE as readonly string[]).includes(tri)) return {};
  return { sort: tri, order: p.get('ordre') === 'asc' ? 'asc' : 'desc' };
}

/** Propriétés d'une colonne triable : le sens courant se lit dans l'adresse ; le numéro descend par défaut. */
export function sorterProps(field: (typeof SORTABLE)[number], p: URLSearchParams) {
  const tri = p.get('tri');
  const order: 'ascend' | 'descend' | null = tri === field ? (p.get('ordre') === 'asc' ? 'ascend' : 'descend') : (!tri && field === 'number' ? 'descend' : null);
  return { sorter: true as const, sortOrder: order, sortDirections: ['ascend', 'descend'] as ('ascend' | 'descend')[] };
}

/** Réaction d'un tableau antd à un clic de tri : écrit « tri » et « ordre » dans l'adresse et revient à la première page. */
export function applySort(p: URLSearchParams, sorter: SorterResult<never> | SorterResult<never>[]): URLSearchParams {
  const s = Array.isArray(sorter) ? sorter[0] : sorter;
  const n = new URLSearchParams(p);
  n.delete('page');
  if (!s || !s.order) { n.delete('tri'); n.delete('ordre'); return n; }
  n.set('tri', String(s.columnKey));
  n.set('ordre', s.order === 'ascend' ? 'asc' : 'desc');
  return n;
}

/** Récupère toutes les lignes d'une liste par pages de 200 (impression), plafonnées. */
export async function fetchAll<T>(page: (offset: number) => Promise<{ data: T[]; pagination: { total: number } }>, cap = 2000): Promise<T[]> {
  const out: T[] = [];
  for (let offset = 0; offset < cap; offset += 200) {
    const r = await page(offset);
    out.push(...r.data);
    if (out.length >= r.pagination.total || r.data.length === 0) break;
  }
  return out;
}
