// Provider dédié football-data.org — collecte brute + normalisation Rosca + provenance.
// Un fournisseur parmi d'autres. Le moteur statistique ne dépend jamais de ce module.
// Gère : succès, erreur HTTP, timeout, réponse vide, JSON invalide, compétition/saison
// indisponible, limite de débit, données incomplètes. Ne transforme JAMAIS une erreur en données fictives.
//
// LIMITES CONNUES de football-data.org (free tier) :
//   - PAS de corners, tirs, tirs cadrés, xG, possession, événements détaillés.
//   - PAS de live (scores en temps réel). Résultats finaux uniquement.
//   - Couverture : principales compétitions européennes (PL, PD, BL1, SA, FL1, CL, etc.).
// Ces limites sont respectées : les stats avancées restent nulles/indisponibles.

import { getNormalizer, createNormalizedCompetition, createNormalizedTeam, createNormalizedProvenance } from '../normalizers.ts';

export const FOOTBALL_DATA_ORG_META = {
  name: 'football-data.org',
  base_url: 'https://api.football-data.org/v4',
  data_provided: ['competitions', 'seasons', 'teams', 'matches', 'results', 'standings'],
  requires_api_key: true,
  secret_name: 'FOOTBALL_DATA_ORG_API_KEY',
  rate_limit: '10 req/sec (free tier)',
  live_available: false,
  history_available: true,
  advanced_stats_available: false,
  notes: 'Pas de corners, tirs, tirs cadrés, xG ni événements détaillés. Scores et classements uniquement.',
};

const TIMEOUT_MS = 8000;
const normalizer = getNormalizer('football-data.org');

// ============ FETCH BRUT avec gestion d'erreurs ============

export async function rawFetch(endpoint, apiKey, opts = {}) {
  if (!apiKey) return { ok: false, kind: 'no_key', error: 'Clé API non configurée', status: null };
  const url = endpoint.startsWith('http') ? endpoint : FOOTBALL_DATA_ORG_META.base_url + endpoint;
  const controller = new AbortController();
  const timeoutMs = opts.timeoutMs || TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const fetchImpl = opts.fetchImpl || fetch;
    const res = await fetchImpl(url, {
      headers: { 'X-Auth-Token': apiKey, 'X-Response-Control': 'minified' },
      signal: controller.signal,
    });
    const text = await res.text();
    let body = null;
    if (text) {
      try { body = JSON.parse(text); }
      catch { return { ok: false, kind: 'invalid_json', error: 'Réponse JSON invalide', status: res.status, raw: text.slice(0, 200) }; }
    }
    if (res.status === 429) return { ok: false, kind: 'rate_limit', error: 'Limite de requêtes atteinte', status: 429 };
    if (res.status === 403) return { ok: false, kind: 'unauthorized', error: 'Clé API invalide ou quota dépassé', status: 403 };
    if (res.status === 404) return { ok: false, kind: 'not_found', error: 'Ressource non disponible (compétition/saison inexistante)', status: 404 };
    if (!res.ok) return { ok: false, kind: 'http_error', error: `Erreur HTTP ${res.status}`, status: res.status, raw: text ? text.slice(0, 500) : '' };
    if (body == null) return { ok: false, kind: 'empty', error: 'Réponse vide', status: res.status };
    return { ok: true, data: body, status: res.status };
  } catch (e) {
    if (e && e.name === 'AbortError') return { ok: false, kind: 'timeout', error: `Timeout (${timeoutMs}ms)`, status: null };
    return { ok: false, kind: 'network', error: (e && e.message) || 'Erreur réseau', status: null };
  } finally {
    clearTimeout(timer);
  }
}

// ============ FONCTIONS DE NORMALISATION PURES (testables sans réseau) ============

export function normalizeCompetitionList(raw) {
  const list = raw?.competitions || [];
  return list.map((c) => createNormalizedCompetition({
    id: c.id, name: c.name, country: c.area?.name, code: c.code,
    season: c.currentSeason?.startDate ? `${c.currentSeason.startDate.slice(0, 4)}` : '',
  }));
}

export function normalizeTeamList(raw) {
  const list = raw?.teams || [];
  return list.map((t) => createNormalizedTeam({
    id: t.id, name: t.name, short_name: t.shortName, logo: t.crest, country: t.area?.name,
  }));
}

export function normalizeMatchList(raw) {
  const list = raw?.matches || [];
  return list.map((m) => {
    const n = normalizer.normalizeMatch(m);
    n.provenance = createNormalizedProvenance('football-data.org', new Date().toISOString(), { validation: 'validated', quality: 'good' });
    return n;
  });
}

export function normalizeStandingsList(raw) {
  return normalizer.normalizeStandings(raw).map((s) => {
    s.provenance = createNormalizedProvenance('football-data.org', new Date().toISOString(), { validation: 'validated', quality: 'good' });
    return s;
  });
}

// ============ FONCTIONS DE COLLECTE (fetch + normalisation + provenance) ============

function withProvenance(items) {
  const fetchedAt = new Date().toISOString();
  const prov = createNormalizedProvenance('football-data.org', fetchedAt, { validation: 'validated', quality: 'good' });
  return (items || []).map((it) => ({ ...it, provenance: it.provenance || prov }));
}

export async function getCompetitions(apiKey, opts = {}) {
  const r = await rawFetch('/competitions', apiKey, opts);
  if (!r.ok) return { ok: false, ...r, competitions: [] };
  return { ok: true, competitions: withProvenance(normalizeCompetitionList(r.data)), source: 'football-data.org', fetched_at: new Date().toISOString() };
}

export async function getTeams(competitionId, apiKey, opts = {}) {
  const r = await rawFetch(`/competitions/${competitionId}/teams`, apiKey, opts);
  if (!r.ok) return { ok: false, ...r, teams: [] };
  return { ok: true, teams: withProvenance(normalizeTeamList(r.data)), source: 'football-data.org', fetched_at: new Date().toISOString() };
}

export async function getMatches(competitionId, apiKey, opts = {}) {
  const qs = opts?.matchday ? `?matchday=${opts.matchday}` : '';
  const r = await rawFetch(`/competitions/${competitionId}/matches${qs}`, apiKey, opts);
  if (!r.ok) return { ok: false, ...r, matches: [] };
  return { ok: true, matches: withProvenance(normalizeMatchList(r.data)), source: 'football-data.org', fetched_at: new Date().toISOString() };
}

export async function getStandings(competitionId, apiKey, opts = {}) {
  const r = await rawFetch(`/competitions/${competitionId}/standings`, apiKey, opts);
  if (!r.ok) return { ok: false, ...r, standings: [] };
  return { ok: true, standings: withProvenance(normalizeStandingsList(r.data)), source: 'football-data.org', fetched_at: new Date().toISOString() };
}

// Test de connexion : récupère la liste des compétitions pour valider la clé.
export async function testConnection(apiKey, opts = {}) {
  const r = await getCompetitions(apiKey, opts);
  if (!r.ok) return { connected: false, kind: r.kind, error: r.error, status: r.status, raw: r.raw || null };
  return { connected: true, competitions_count: r.competitions.length, sample: r.competitions.slice(0, 5).map((c) => c.name) };
}