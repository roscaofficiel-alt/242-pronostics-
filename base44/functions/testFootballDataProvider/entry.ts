import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import {
  rawFetch, normalizeCompetitionList, normalizeTeamList, normalizeMatchList, normalizeStandingsList,
  FOOTBALL_DATA_ORG_META,
} from '../../shared/providers/footballDataOrg.ts';
import {
  MOCK_COMPETITIONS_RESPONSE, MOCK_TEAMS_RESPONSE, MOCK_STANDINGS_RESPONSE,
  MOCK_EMPTY_RESPONSE, MOCK_INVALID_JSON, MOCK_HOME_TEAM_MATCHES_RAW,
} from '../../shared/providers/footballDataOrgMocks.ts';
import { withFallback } from '../../shared/dataProviderManager.ts';

// Tests unitaires du provider football-data.org — SANS réseau, via mocks.
// Vérifie normalisation, gestion d'erreurs, edge cases, fallback.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const results = [];
    const assert = (name, cond, detail) => results.push({ name, pass: !!cond, detail: detail || '' });

    // 1. Réponse valide — compétitions
    const comps = normalizeCompetitionList(MOCK_COMPETITIONS_RESPONSE);
    assert('réponse valide: compétitions normalisées', comps.length === 3, `len=${comps.length}`);
    assert('compétition a code', comps[0].code === 'PL');
    assert('compétition a country', comps[0].country === 'England');

    // 2. Réponse vide
    const empty = normalizeCompetitionList(MOCK_EMPTY_RESPONSE);
    assert('réponse vide: liste vide (pas de données fictives)', empty.length === 0);

    // 3. Erreur HTTP 500
    const httpErr = await rawFetch('/competitions', 'fake-key', { fetchImpl: makeFetch({ '/competitions': { status: 500, body: { error: 'Server error' } } }) });
    assert('erreur HTTP 500 détectée', httpErr.ok === false && httpErr.kind === 'http_error', JSON.stringify(httpErr));

    // 4. Timeout
    const timeoutFetch = (url, init) => new Promise((_, reject) => {
      const t = setTimeout(() => resolve(new Response('{}', { status: 200 })), 5000);
      if (init && init.signal) init.signal.addEventListener('abort', () => { clearTimeout(t); reject(new DOMException('Aborted', 'AbortError')); });
    });
    const timeoutRes = await rawFetch('/competitions', 'fake-key', { fetchImpl: timeoutFetch, timeoutMs: 50 });
    assert('timeout détecté', timeoutRes.ok === false && timeoutRes.kind === 'timeout', JSON.stringify(timeoutRes));

    // 5. JSON invalide
    const invalidJson = await rawFetch('/competitions', 'fake-key', { fetchImpl: makeFetch({ '/competitions': { status: 200, body: MOCK_INVALID_JSON } }) });
    assert('JSON invalide détecté', invalidJson.ok === false && invalidJson.kind === 'invalid_json', JSON.stringify(invalidJson));

    // 6. Match valide
    const matches = normalizeMatchList(MOCK_HOME_TEAM_MATCHES_RAW);
    assert('match valide: normalisé', matches.length === 8, `len=${matches.length}`);
    assert('match valide: home_team id', matches[0].home_team.id === 100);
    assert('match valide: score home', matches[0].score.home === 2);
    assert('match valide: status finished', matches[0].status === 'finished');
    assert('match valide: provenance source', matches[0].provenance?.source === 'football-data.org');

    // 7. Équipe valide
    const teams = normalizeTeamList(MOCK_TEAMS_RESPONSE);
    assert('équipe valide: normalisée', teams.length === 2);
    assert('équipe valide: logo', teams[0].logo?.includes('x.com'));

    // 8. Compétition valide (déjà testé) + classement valide
    const standings = normalizeStandingsList(MOCK_STANDINGS_RESPONSE);
    assert('classement valide: normalisé', standings.length === 2);
    assert('classement valide: position', standings[0].position === 1);
    assert('classement valide: points', standings[0].points === 17);

    // 9. Résultat valide (match terminé avec score)
    const finished = matches.filter((m) => m.status === 'finished' && m.score.home != null && m.score.away != null);
    assert('résultat valide: tous les matchs ont un score', finished.length === 8);

    // 10. Doublon — normalisation idempotente + dédoublonnage par external_id
    const doubled = [...matches, ...matches];
    const seen = new Set();
    const dedup = doubled.filter((m) => { const k = m.external_id; if (seen.has(k)) return false; seen.add(k); return true; });
    assert('doublon: dédoublonnage par external_id', dedup.length === matches.length, `${dedup.length} vs ${matches.length}`);

    // 11. Donnée incomplète — match sans homeTeam
    const incompleteRaw = { matches: [{ id: 999, competition: { id: 2021, name: 'PL' }, awayTeam: { id: 200, name: 'Away' }, status: 'SCHEDULED', score: {} }] };
    const incomplete = normalizeMatchList(incompleteRaw);
    assert('donnée incomplète: match sans homeTeam ne plante pas', incomplete.length === 1);
    assert('donnée incomplète: home_team vide', incomplete[0].home_team.name === '' && incomplete[0].home_team.id == null);

    // 12. Source indisponible — pas de clé
    const noKey = await rawFetch('/competitions', '', {});
    assert('source indisponible: no_key sans clé', noKey.ok === false && noKey.kind === 'no_key', JSON.stringify(noKey));

    // 13. Erreur 403 (clé invalide)
    const forbidden = await rawFetch('/competitions', 'bad', { fetchImpl: makeFetch({ '/competitions': { status: 403, body: { message: 'bad key' } } }) });
    assert('erreur 403: unauthorized', forbidden.ok === false && forbidden.kind === 'unauthorized');

    // 14. Erreur 429 (rate limit)
    const rateLimited = await rawFetch('/competitions', 'k', { fetchImpl: makeFetch({ '/competitions': { status: 429, body: {} } }) });
    assert('erreur 429: rate_limit', rateLimited.ok === false && rateLimited.kind === 'rate_limit');

    // 15. Fallback vers un autre provider
    const sources = [
      { name: 'football-data.org', active: true, status: 'unavailable', priority: 10 },
      { name: 'sportmonks', active: true, status: 'functional', priority: 20 },
    ];
    const fb = await withFallback(sources, async (s) => {
      if (s.status === 'unavailable') return { ok: false, error: 'down' };
      return { ok: true, data: 'from-' + s.name };
    });
    assert('fallback: utilise le secours', fb.data === 'from-sportmonks' && fb.fallback_used === true, JSON.stringify(fb));

    // 16. Limites de la source — pas de stats avancées
    const sampleMatch = matches[0];
    assert('limites source: pas de corners', sampleMatch.stats?.home?.corners == null);
    assert('limites source: pas de tirs', sampleMatch.stats?.home?.shots == null);
    assert('limites source: pas de xG', sampleMatch.stats?.home?.xg == null);

    const passed = results.filter((r) => r.pass).length;
    return Response.json({
      total: results.length, passed, failed: results.length - passed,
      results, provider: FOOTBALL_DATA_ORG_META.name, no_real_api_calls: true,
    });
  } catch (error) {
    return Response.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}

function makeFetch(responseMap) {
  return async (url) => {
    const entry = Object.entries(responseMap).find(([key]) => url.endsWith(key)) || [, responseMap['default']];
    const [, val] = entry;
    if (!val) throw new Error('No mock for ' + url);
    const status = val.status || 200;
    const body = typeof val.body === 'string' ? val.body : JSON.stringify(val.body || {});
    return new Response(body, { status, headers: { 'Content-Type': 'application/json' } });
  };
}