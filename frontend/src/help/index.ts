/** Liste des fiches d'aide, dans l'ordre du menu, et recherche de la fiche d'un écran ; parcours pas à pas et questions générales (0.11.0). */
import type { HelpTopic, Journey } from './types';
import { JOURNEYS } from './journeys';
import { GENERAL_FAQ } from './faq';
import home from './topics/home';
import bannettes from './topics/bannettes';
import register from './topics/register';
import inbox from './topics/inbox';
import registration from './topics/registration';
import contacts from './topics/contacts';
import consultations from './topics/consultations';
import gdpr from './topics/gdpr';
import users from './topics/users';
import entities from './topics/entities';
import services from './topics/services';
import types from './topics/types';
import settings from './topics/settings';
import tickets from './topics/tickets';
import help from './topics/help';
import accessibility from './topics/accessibility';
import search from './topics/search';
import dashboard from './topics/dashboard';
import substitutions from './topics/substitutions';
import outgoing from './topics/outgoing';
import outgoingBatch from './topics/outgoingBatch';
import tasks from './topics/tasks';
import circuits from './topics/circuits';
import stats from './topics/stats';
import connectors from './topics/connectors';
import imports from './topics/imports';
import college from './topics/college';

export const TOPICS: HelpTopic[] = [home, dashboard, bannettes, register, search, tasks, substitutions, outgoing, outgoingBatch, college, inbox, registration, contacts, stats, consultations, users, entities, services, imports, types, circuits, settings, connectors, gdpr, tickets, help, accessibility];

export function topicForPath(path: string): HelpTopic | undefined {
  const clean = path.replace(/\/+$/, '') || '/';
  return TOPICS.find((t) => t.path === clean);
}

export const topicById = (id: string) => TOPICS.find((t) => t.id === id);

/**
 * Fiches que la personne lit (0.11.0, kit de Renaud) : celles de ses rôles. L'administrateur de l'application les lit toutes : il crée
 * les comptes de chaque rôle et répond à leurs questions. L'aide reste lisible de tous (Aide, Tickets, Accessibilité sont à tous les rôles).
 */
export function visibleTopics(isAdmin: boolean, roles: string[]): HelpTopic[] {
  if (isAdmin) return TOPICS;
  return TOPICS.filter((t) => t.roles.some((r) => roles.includes(r)));
}

/** Parcours pas à pas de la personne : ceux de ses rôles, tous pour l'administrateur. */
export function visibleJourneys(isAdmin: boolean, roles: string[]): Journey[] {
  if (isAdmin) return JOURNEYS;
  return JOURNEYS.filter((j) => j.roles.some((r) => roles.includes(r)));
}

export { JOURNEYS, GENERAL_FAQ };
