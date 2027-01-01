// Couche de normalisation — convertit les formats externes vers le format interne Rosca commun.
// Le moteur statistique ne dépend JAMAIS directement du format d'une API externe.
// Ajouter une source = ajouter un convertisseur ici. Aucune reconstruction de l'app.

// ============ MODÈLES NORMALISÉS (format interne Rosca) ============

export function createNormalizedCompetition(raw = {}) {
  return {
    id: raw.id ?? null,
    name: raw.name ?? '',
    country: raw.country ?? raw.area ?? '',
    code: raw.code ?? '',
    season: raw.season ?? '',
    logo: raw.logo ?? '',
  };
}

export function createNormalizedSeason(raw = {}) {
  return {
    id: raw.id ?? null,
    name: raw.name ?? '',
    start_date: raw.start_date ?? '',
    end_date: raw.end_date ?? '',
    current_matchday: raw.current_matchday ?? null,
  };
}

export function createNormalizedTeam(raw = {}) {
  return {
    id: raw.id ?? null,
    name: raw.name ?? '',
    logo: raw.logo ?? '',
    country: raw.country ?? '',
    short_name: raw.short_name ?? raw.name ?? '',
  };
}

export function createNormalizedPlayer(raw = {}) {
  return {
    id: raw.id ?? null,
    name: raw.name ?? '',
    team_id: raw.team_id ?? null,
    position: raw.position ?? '',
    nationality: raw.nationality ?? '',
  };
}

export function createNormalizedEvent(raw = {}) {
  return {
    type: raw.type ?? '',          // goal, yellow_card, red_card, substitution, corner, etc.
    minute: raw.minute ?? null,
    team: raw.team ?? '',
    team_id: raw.team_id ?? null,
    player: raw.player ?? '',
    detail: raw.detail ?? '',
  };
}

export function createNormalizedMatch(raw = {}) {
  return {
    id: raw.id ?? null,
    external_id: raw.external_id ?? raw.id ?? null,
    competition: createNormalizedCompetition(raw.competition || {}),
    season: createNormalizedSeason(raw.season || {}),
    home_team: createNormalizedTeam(raw.home_team || {}),
    away_team: createNormalizedTeam(raw.away_team || {}),
    kickoff: raw.kickoff ?? null,
    status: raw.status ?? 'scheduled', // scheduled | live | finished | postponed | cancelled
    score: {
      home: raw.score?.home ?? null,
      away: raw.score?.away ?? null,
      ht_home: raw.score?.ht_home ?? null,
      ht_away: raw.score?.ht_away ?? null,
    },
    events: Array.isArray(raw.events) ? raw.events.map(createNormalizedEvent) : [],
    stats: raw.stats || { home: {}, away: {} }, // shots, shots_on_target, corners, fouls, yellow, red, possession
    odds: Array.isArray(raw.odds) ? raw.odds : [], // [{market, selection, value, source}]
    provenance: raw.provenance || null, // {source, fetched_at, freshness, validation, quality}
  };
}

export function createNormalizedStanding(raw = {}) {
  return {
    team: createNormalizedTeam(raw.team || {}),
    position: raw.position ?? null,
    played: raw.played ?? null,
    won: raw.won ?? null,
    draw: raw.draw ?? null,
    lost: raw.lost ?? null,
    goals_for: raw.goals_for ?? null,
    goals_against: raw.goals_against ?? null,
    points: raw.points ?? null,
  };
}

export function createNormalizedProvenance(source, fetchedAt, opts = {}) {
  const ageMs = fetchedAt ? Date.now() - new Date(fetchedAt).getTime() : null;
  let freshness = 'unknown';
  if (ageMs != null) {
    if (ageMs < 60_000) freshness = 'fresh';
    else if (ageMs < 3_600_000) freshness = 'recent';
    else if (ageMs < 86_400_000) freshness = 'stale';
    else freshness = 'old';
  }
  return {
    source,
    fetched_at: fetchedAt,
    freshness,
    validation: opts.validation || 'pending',
    quality: opts.quality || 'unknown',
  };
}

// ============ CONVERTISSEURS PAR SOURCE ============
// Chaque convertisseur prend la réponse brute d'une API et renvoie des modèles normalisés.

const fdStatusMap = { SCHEDULED: 'scheduled', TIMED: 'scheduled', IN_PLAY: 'live', PAUSED: 'live', FINISHED: 'finished', POSTPONED: 'postponed', SUSPENDED: 'postponed', CANCELLED: 'cancelled' };

export const normalizers = {
  'football-data.org': {
    normalizeMatch(raw) {
      return createNormalizedMatch({
        id: raw.id,
        external_id: raw.id,
        competition: { id: raw.competition?.id, name: raw.competition?.name, country: raw.competition?.area?.name, code: raw.competition?.code },
        season: { id: raw.season?.id, current_matchday: raw.season?.currentMatchday },
        home_team: { id: raw.homeTeam?.id, name: raw.homeTeam?.name, short_name: raw.homeTeam?.shortName },
        away_team: { id: raw.awayTeam?.id, name: raw.awayTeam?.name, short_name: raw.awayTeam?.shortName },
        kickoff: raw.utcDate,
        status: fdStatusMap[raw.status] || 'scheduled',
        score: { home: raw.score?.fullTime?.home, away: raw.score?.fullTime?.away, ht_home: raw.score?.halfTime?.home, ht_away: raw.score?.halfTime?.away },
      });
    },
    normalizeStandings(raw) {
      const table = raw.standings?.[0]?.table || [];
      return table.map((r) => createNormalizedStanding({
        team: { id: r.team?.id, name: r.team?.name },
        position: r.position, played: r.playedGames, won: r.won, draw: r.draw, lost: r.lost,
        goals_for: r.goalsFor, goals_against: r.goalsAgainst, points: r.points,
      }));
    },
  },
  'sportmonks': {
    normalizeMatch(raw) {
      const parts = raw.participants || [];
      const home = parts.find((p) => p.meta?.location === 'home') || parts[0];
      const away = parts.find((p) => p.meta?.location === 'away') || parts[1];
      const ft = (raw.scores || []).find((s) => s.type === 'FT') || {};
      const ht = (raw.scores || []).find((s) => s.type === 'HT') || {};
      const stateMap = { 'Not Started': 'scheduled', 'Finished': 'finished', 'In Play': 'live' };
      return createNormalizedMatch({
        id: raw.id, external_id: raw.id,
        competition: { id: raw.league?.id, name: raw.league?.name },
        home_team: { id: home?.id, name: home?.name },
        away_team: { id: away?.id, name: away?.name },
        kickoff: raw.starting_at,
        status: stateMap[raw.state] || 'scheduled',
        score: { home: ft.score?.home, away: ft.score?.away, ht_home: ht.score?.home, ht_away: ht.score?.away },
        events: (raw.events || []).map((e) => ({ type: e.type, minute: e.minute, team_id: e.participant_id, player: e.player_name, detail: e.result })),
        stats: (() => {
          const home = {}, away = {};
          for (const s of raw.statistics || []) {
            const tgt = s.team_id === home?.id ? home : away;
            tgt[s.type] = s.data?.value;
          }
          return { home, away };
        })(),
      });
    },
  },
  'thesportsdb': {
    normalizeMatch(raw) {
      const toStatus = () => {
        if (raw.strPostponed === 'yes') return 'postponed';
        if (raw.intHomeScore != null && raw.intAwayScore != null) return 'finished';
        return 'scheduled';
      };
      return createNormalizedMatch({
        id: raw.idEvent, external_id: raw.idEvent,
        competition: { name: raw.strLeague },
        home_team: { name: raw.strHomeTeam },
        away_team: { name: raw.strAwayTeam },
        kickoff: raw.dateEvent ? `${raw.dateEvent}T${raw.strTime || '00:00:00'}Z` : null,
        status: toStatus(),
        score: { home: raw.intHomeScore != null ? Number(raw.intHomeScore) : null, away: raw.intAwayScore != null ? Number(raw.intAwayScore) : null },
      });
    },
  },
  // Convertisseur générique : accepte déjà le format normalisé Rosca.
  'generic': {
    normalizeMatch(raw) { return createNormalizedMatch(raw); },
    normalizeStandings(raw) { return Array.isArray(raw) ? raw.map(createNormalizedStanding) : []; },
  },
};

export function getNormalizer(sourceName) {
  return normalizers[sourceName] || normalizers.generic;
}

// Liste des sources supportées par la couche de normalisation
export const SUPPORTED_SOURCES = Object.keys(normalizers);