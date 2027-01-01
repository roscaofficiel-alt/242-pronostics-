// Données de démonstration INTERNES — pour tester les calculs du moteur uniquement.
// JAMAIS affichées comme de vrais matchs. Clairement étiquetées "DEMO".

export const DEMO_HOME_TEAM = { id: 'demo-H', name: 'Demo Home FC', logo: '' };
export const DEMO_AWAY_TEAM = { id: 'demo-A', name: 'Demo Away FC', logo: '' };
export const DEMO_COMPETITION = { id: 'demo-C', name: 'Demo League', country: 'Demo Land', code: 'DL' };

// Matchs terminés de l'équipe domicile (joue à domicile dans ces matchs)
export const DEMO_HOME_MATCHES = [
  m('demo-H', 'demo-X', 2, 1, { corners: 6, shots: 12, shots_on_target: 5 }),
  m('demo-H', 'demo-Y', 3, 0, { corners: 7, shots: 15, shots_on_target: 7 }),
  m('demo-H', 'demo-Z', 1, 1, { corners: 5, shots: 9, shots_on_target: 3 }),
  m('demo-H', 'demo-W', 2, 2, { corners: 8, shots: 14, shots_on_target: 6 }),
  m('demo-H', 'demo-V', 1, 0, { corners: 6, shots: 10, shots_on_target: 4 }),
  m('demo-H', 'demo-U', 3, 1, { corners: 9, shots: 16, shots_on_target: 8 }),
  m('demo-H', 'demo-T', 0, 0, { corners: 4, shots: 8, shots_on_target: 2 }),
  m('demo-H', 'demo-S', 2, 1, { corners: 7, shots: 13, shots_on_target: 5 }),
];

// Matchs terminés de l'équipe extérieur (joue à l'extérieur dans ces matchs)
export const DEMO_AWAY_MATCHES = [
  m('demo-P', 'demo-A', 1, 2, { corners: 5, shots: 11, shots_on_target: 4 }),
  m('demo-Q', 'demo-A', 0, 1, { corners: 6, shots: 9, shots_on_target: 3 }),
  m('demo-R', 'demo-A', 2, 2, { corners: 7, shots: 12, shots_on_target: 5 }),
  m('demo-S2', 'demo-A', 1, 3, { corners: 8, shots: 14, shots_on_target: 7 }),
  m('demo-T2', 'demo-A', 0, 2, { corners: 5, shots: 8, shots_on_target: 2 }),
  m('demo-U2', 'demo-A', 1, 1, { corners: 6, shots: 10, shots_on_target: 4 }),
  m('demo-V2', 'demo-A', 2, 1, { corners: 7, shots: 13, shots_on_target: 6 }),
  m('demo-W2', 'demo-A', 0, 0, { corners: 4, shots: 7, shots_on_target: 1 }),
];

// H2H entre les deux équipes
export const DEMO_H2H = [
  m('demo-H', 'demo-A', 2, 1),
  m('demo-H', 'demo-A', 1, 1),
  m('demo-H', 'demo-A', 0, 2),
  m('demo-H', 'demo-A', 3, 2),
];

// Profil de compétition (matchs de la ligue démo)
export const DEMO_COMPETITION_MATCHES = [
  ...DEMO_HOME_MATCHES, ...DEMO_AWAY_MATCHES,
  m('demo-X', 'demo-Y', 1, 1), m('demo-Z', 'demo-W', 2, 0), m('demo-V', 'demo-U', 3, 2),
  m('demo-T', 'demo-S', 1, 2), m('demo-P', 'demo-Q', 0, 0), m('demo-R', 'demo-S2', 2, 1),
];

// Version alternative d'une même donnée depuis une seconde source (pour test de conflit)
export const DEMO_HOME_MATCHES_SOURCE_B = [
  m('demo-H', 'demo-X', 2, 1, { corners: 6, shots: 12, shots_on_target: 5 }), // identique
  m('demo-H', 'demo-Y', 3, 0, { corners: 7, shots: 15, shots_on_target: 7 }), // identique
  m('demo-H', 'demo-Z', 1, 2, { corners: 5, shots: 9, shots_on_target: 3 }), // CONFLIT: 1-2 vs 1-1
];

function m(homeId, awayId, homeScore, awayScore, stats) {
  return {
    id: 'demo-' + Math.random().toString(36).slice(2, 8),
    competition: DEMO_COMPETITION,
    home_team: { id: homeId, name: homeId },
    away_team: { id: awayId, name: awayId },
    kickoff: '2024-01-01T00:00:00Z',
    status: 'finished',
    score: { home: homeScore, away: awayScore, ht_home: null, ht_away: null },
    events: [],
    stats: stats ? { home: stats, away: {} } : { home: {}, away: {} },
    odds: [],
    provenance: { source: 'demo', fetched_at: new Date().toISOString(), freshness: 'fresh', validation: 'validated', quality: 'good' },
    _demo: true,
  };
}