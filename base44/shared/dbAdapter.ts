// Adaptateur DB → format interne Rosca.
// Convertit un enregistrement de l'entité Match (base Rosca) en modèle normalisé interne
// que le moteur statistique peut consommer. Le moteur ne dépend jamais du format DB directement.

export function dbMatchToInternal(db) {
  return {
    id: db.id,
    external_id: db.external_id,
    competition: { id: db.competition_id, name: db.competition_name || '' },
    home_team: { id: db.home_team_id || db.home_team, name: db.home_team },
    away_team: { id: db.away_team_id || db.away_team, name: db.away_team },
    kickoff: db.kickoff,
    status: db.status,
    score: { home: db.home_score, away: db.away_score, ht_home: null, ht_away: null },
    events: Array.isArray(db.live_events) ? db.live_events : [],
    stats: db.stats || { home: {}, away: {} },
    provenance: {
      source: db.source_name || db.source_id || 'unknown',
      fetched_at: db.last_update || db.created_date,
      freshness: 'recent',
      validation: 'validated',
      quality: 'good',
    },
  };
}

// Convertit un match normalisé (provider) en objet pour l'entité Match (upsert DB).
export function normalizedMatchToEntity(n, sourceId) {
  return {
    external_id: String(n.external_id ?? n.id),
    competition_id: n.competition?.id ? String(n.competition.id) : '',
    competition_name: n.competition?.name || '',
    home_team: n.home_team?.name || '',
    away_team: n.away_team?.name || '',
    home_team_id: n.home_team?.id ? String(n.home_team.id) : '',
    away_team_id: n.away_team?.id ? String(n.away_team.id) : '',
    kickoff: n.kickoff,
    status: n.status,
    home_score: n.score?.home ?? null,
    away_score: n.score?.away ?? null,
    source_id: sourceId,
    source_name: 'football-data.org',
    last_update: new Date().toISOString(),
  };
}

export function normalizedCompetitionToEntity(n, sourceId) {
  return {
    name: n.name,
    country: n.country || '',
    code: n.code || '',
    source_ids: [sourceId],
  };
}