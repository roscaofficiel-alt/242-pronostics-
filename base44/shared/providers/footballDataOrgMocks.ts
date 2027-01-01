// Mocks de réponses brutes football-data.org — pour tests du provider SANS réseau.
// Format réaliste v4. Permet de tester normalisation, erreurs, edge cases.

export const MOCK_COMPETITIONS_RESPONSE = {
  competitions: [
    { id: 2021, name: 'Premier League', code: 'PL', area: { name: 'England' }, currentSeason: { startDate: '2024-08-01' } },
    { id: 2014, name: 'La Liga', code: 'PD', area: { name: 'Spain' }, currentSeason: { startDate: '2024-08-01' } },
    { id: 2002, name: 'Bundesliga', code: 'BL1', area: { name: 'Germany' }, currentSeason: { startDate: '2024-08-01' } },
  ],
};

export const MOCK_TEAMS_RESPONSE = {
  teams: [
    { id: 100, name: 'Test Home FC', shortName: 'Home', crest: 'https://x.com/h.png', area: { name: 'England' } },
    { id: 200, name: 'Test Away FC', shortName: 'Away', crest: 'https://x.com/a.png', area: { name: 'England' } },
  ],
};

export const MOCK_STANDINGS_RESPONSE = {
  standings: [{
    table: [
      { position: 1, team: { id: 100, name: 'Test Home FC' }, playedGames: 8, won: 5, draw: 2, lost: 1, goalsFor: 14, goalsAgainst: 6, points: 17 },
      { position: 2, team: { id: 200, name: 'Test Away FC' }, playedGames: 8, won: 4, draw: 3, lost: 1, goalsFor: 12, goalsAgainst: 7, points: 15 },
    ],
  }],
};

export const MOCK_EMPTY_RESPONSE = { competitions: [], matches: [], teams: [] };

export const MOCK_INVALID_JSON = '{not valid json';

// Matchs terminés de l'équipe domicile (id 100 joue à domicile)
export const MOCK_HOME_TEAM_MATCHES_RAW = {
  matches: [
    fdMatch(100, 300, 2, 1, 'FINISHED'),
    fdMatch(100, 301, 3, 0, 'FINISHED'),
    fdMatch(100, 302, 1, 1, 'FINISHED'),
    fdMatch(100, 303, 2, 2, 'FINISHED'),
    fdMatch(100, 304, 1, 0, 'FINISHED'),
    fdMatch(100, 305, 3, 1, 'FINISHED'),
    fdMatch(100, 306, 0, 0, 'FINISHED'),
    fdMatch(100, 307, 2, 1, 'FINISHED'),
  ],
};

// Matchs terminés de l'équipe extérieur (id 200 joue à l'extérieur)
export const MOCK_AWAY_TEAM_MATCHES_RAW = {
  matches: [
    fdMatch(400, 200, 1, 2, 'FINISHED'),
    fdMatch(401, 200, 0, 1, 'FINISHED'),
    fdMatch(402, 200, 2, 2, 'FINISHED'),
    fdMatch(403, 200, 1, 3, 'FINISHED'),
    fdMatch(404, 200, 0, 2, 'FINISHED'),
    fdMatch(405, 200, 1, 1, 'FINISHED'),
    fdMatch(406, 200, 2, 1, 'FINISHED'),
    fdMatch(407, 200, 0, 0, 'FINISHED'),
  ],
};

// H2H entre 100 et 200
export const MOCK_H2H_MATCHES_RAW = {
  matches: [
    fdMatch(100, 200, 2, 1, 'FINISHED'),
    fdMatch(100, 200, 1, 1, 'FINISHED'),
    fdMatch(100, 200, 0, 2, 'FINISHED'),
    fdMatch(100, 200, 3, 2, 'FINISHED'),
  ],
};

// Match à venir (cible de l'analyse)
export const MOCK_UPCOMING_MATCH_RAW = {
  matches: [fdMatch(100, 200, null, null, 'SCHEDULED', '2026-09-25T14:00:00Z')],
};

function fdMatch(homeId, awayId, homeScore, awayScore, status, utcDate) {
  return {
    id: Math.floor(Math.random() * 900000) + 100000,
    competition: { id: 2021, name: 'Premier League', code: 'PL', area: { name: 'England' } },
    season: { id: 999, currentMatchday: 5 },
    homeTeam: { id: homeId, name: `Team ${homeId}`, shortName: `T${homeId}` },
    awayTeam: { id: awayId, name: `Team ${awayId}`, shortName: `T${awayId}` },
    utcDate: utcDate || '2024-08-17T14:00:00Z',
    status,
    score: { fullTime: { home: homeScore, away: awayScore }, halfTime: { home: null, away: null } },
  };
}

// Helpers pour simuler fetch avec différents scénarios
export function makeFetchImpl(responseMap) {
  return async (url, init) => {
    const entry = responseMap[url] || responseMap['default'];
    if (!entry) throw new Error('No mock for ' + url);
    if (entry.throw) throw entry.throw;
    if (entry.abort) {
      // simule un timeout : le signal abort est géré par l'appelant
      return new Response('', { status: 0 });
    }
    const status = entry.status || 200;
    const body = entry.body != null ? (typeof entry.body === 'string' ? entry.body : JSON.stringify(entry.body)) : '';
    return new Response(body, { status, headers: { 'Content-Type': 'application/json' } });
  };
}