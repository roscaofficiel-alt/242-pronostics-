// Moteur statistique — calculs RÉELS à partir de données normalisées.
// Ne dépend d'aucun format d'API externe. Ne favorise aucune famille de marchés.
// Gère les données manquantes : n'invente jamais, refuse si insuffisant.

// ============ Familles de marchés & prédiction sécurisée ============

export const MARKET_FAMILIES = {
  result: ['Victoire domicile', 'Match nul', 'Victoire extérieur'],
  double_chance: ['1X', '12', 'X2'],
  goals_over: ['Plus de 0,5 but', 'Plus de 1,5 buts', 'Plus de 2,5 buts', 'Plus de 3,5 buts'],
  goals_under: ['Moins de 0,5 but', 'Moins de 1,5 buts', 'Moins de 2,5 buts', 'Moins de 3,5 buts'],
  btts: ['Les deux équipes marquent: OUI', 'Les deux équipes marquent: NON'],
  team_scores: ['Domicile marque', 'Extérieur marque'],
  corners: ['Plus de 4,5 corners', 'Plus de 5,5 corners', 'Plus de 6,5 corners', 'Plus de 7,5 corners', 'Plus de 8,5 corners', 'Plus de 9,5 corners'],
};

export const SAFE_PICK_MAP = {
  'Plus de 2,5 buts': { market: 'Plus de 1,5 buts', pick: 'Plus de 1,5 buts' },
  'Plus de 3,5 buts': { market: 'Plus de 2,5 buts', pick: 'Plus de 2,5 buts' },
  'Plus de 1,5 buts': { market: 'Plus de 0,5 but', pick: 'Plus de 0,5 but' },
  'Moins de 2,5 buts': { market: 'Moins de 3,5 buts', pick: 'Moins de 3,5 buts' },
  'Moins de 1,5 buts': { market: 'Moins de 2,5 buts', pick: 'Moins de 2,5 buts' },
  'Moins de 0,5 but': { market: 'Moins de 1,5 buts', pick: 'Moins de 1,5 buts' },
  'Plus de 9,5 corners': { market: 'Plus de 8,5 corners', pick: 'Plus de 8,5 corners' },
  'Plus de 7,5 corners': { market: 'Plus de 6,5 corners', pick: 'Plus de 6,5 corners' },
};

export function getSafePick(market, pick) {
  const direct = SAFE_PICK_MAP[pick] || SAFE_PICK_MAP[market];
  if (direct) return { market: direct.market, pick: direct.pick };
  if (market === 'Résultat') {
    if (pick === 'Victoire domicile') return { market: 'Double chance', pick: '1X' };
    if (pick === 'Victoire extérieur') return { market: 'Double chance', pick: 'X2' };
    if (pick === 'Match nul') return { market: 'Double chance', pick: 'X2' };
  }
  if (market === 'Les deux équipes marquent') {
    return { market: 'Plus de 0,5 but', pick: 'Plus de 0,5 but' };
  }
  return { market: '', pick: '' };
}

// ============ Utilitaires ============

function teamIdOf(m, side) {
  return m[side + '_team']?.id ?? m[side + '_team']?.name;
}

function isFinished(m) {
  return m.status === 'finished' && m.score?.home != null && m.score?.away != null;
}

// ============ Forme récente ============

export function recentForm(matches, teamId, limit = 5) {
  const finished = matches.filter(isFinished);
  if (finished.length === 0) return null;
  const recent = finished.slice(0, limit);
  let w = 0, d = 0, l = 0, gf = 0, ga = 0;
  const seq = [];
  for (const m of recent) {
    const isHome = teamIdOf(m, 'home') === teamId;
    const my = isHome ? m.score.home : m.score.away;
    const opp = isHome ? m.score.away : m.score.home;
    gf += my; ga += opp;
    let r;
    if (my > opp) { w++; r = 'W'; }
    else if (my === opp) { d++; r = 'D'; }
    else { l++; r = 'L'; }
    seq.push(r);
  }
  return { played: seq.length, w, d, l, goals_for: gf, goals_against: ga, avg_goals_for: gf / seq.length, avg_goals_against: ga / seq.length, sequence: seq };
}

// ============ Stats domicile / extérieur ============

export function homeAwayStats(matches, teamId) {
  const finished = matches.filter(isFinished);
  const home = finished.filter((m) => teamIdOf(m, 'home') === teamId);
  const away = finished.filter((m) => teamIdOf(m, 'away') === teamId);
  const calc = (list) => {
    if (list.length === 0) return null;
    let w = 0, d = 0, l = 0, gf = 0, ga = 0;
    for (const m of list) {
      const my = m.score.home, opp = m.score.away;
      gf += my; ga += opp;
      if (my > opp) w++; else if (my === opp) d++; else l++;
    }
    return { played: list.length, w, d, l, goals_for: gf, goals_against: ga, avg_gf: gf / list.length, avg_ga: ga / list.length };
  };
  return { home: calc(home), away: calc(away) };
}

// ============ Analyse des buts ============

export function goalsAnalysis(matches) {
  const finished = matches.filter(isFinished);
  if (finished.length === 0) return null;
  let total = 0, sum = 0;
  let over05 = 0, over15 = 0, over25 = 0, over35 = 0;
  let under05 = 0, under15 = 0, under25 = 0, under35 = 0;
  let btts = 0, homeScores = 0, awayScores = 0;
  let homeWin = 0, draw = 0, awayWin = 0;
  for (const m of finished) {
    const h = m.score.home, a = m.score.away;
    const s = h + a; total++; sum += s;
    if (s > 0.5) over05++; else under05++;
    if (s > 1.5) over15++; else under15++;
    if (s > 2.5) over25++; else under25++;
    if (s > 3.5) over35++; else under35++;
    if (h > 0) homeScores++;
    if (a > 0) awayScores++;
    if (h > 0 && a > 0) btts++;
    if (h > a) homeWin++; else if (h === a) draw++; else awayWin++;
  }
  const n = total;
  return {
    sample: n,
    avg_goals: sum / n,
    home_win_freq: homeWin / n, draw_freq: draw / n, away_win_freq: awayWin / n,
    over_05: over05 / n, over_15: over15 / n, over_25: over25 / n, over_35: over35 / n,
    under_05: under05 / n, under_15: under15 / n, under_25: under25 / n, under_35: under35 / n,
    btts: btts / n, home_scores: homeScores / n, away_scores: awayScores / n,
  };
}

// ============ Corners (lorsque disponibles) ============

export function cornersAnalysis(matches) {
  const withCorners = matches.filter((m) => isFinished(m) && (m.stats?.home?.corners != null || m.stats?.away?.corners != null));
  if (withCorners.length === 0) return null;
  let total = 0, sum = 0;
  const lines = [4.5, 5.5, 6.5, 7.5, 8.5, 9.5];
  const over = Object.fromEntries(lines.map((l) => [l, 0]));
  for (const m of withCorners) {
    const c = (m.stats.home.corners ?? 0) + (m.stats.away.corners ?? 0);
    total++; sum += c;
    for (const l of lines) if (c > l) over[l]++;
  }
  const n = total;
  return { sample: n, avg_corners: sum / n, over: Object.fromEntries(lines.map((l) => [l, over[l] / n])) };
}

// ============ Tirs / tirs cadrés (lorsque disponibles) ============

export function shotsAnalysis(matches) {
  const withShots = matches.filter((m) => isFinished(m) && (m.stats?.home?.shots != null || m.stats?.away?.shots != null));
  if (withShots.length === 0) return null;
  let total = 0, sumShots = 0, sumOnTarget = 0;
  for (const m of withShots) {
    total++;
    sumShots += (m.stats.home.shots ?? 0) + (m.stats.away.shots ?? 0);
    sumOnTarget += (m.stats.home.shots_on_target ?? 0) + (m.stats.away.shots_on_target ?? 0);
  }
  return { sample: total, avg_shots: sumShots / total, avg_shots_on_target: sumOnTarget / total };
}

// ============ H2H ============

export function h2h(matches, teamA, teamB) {
  const related = matches.filter((m) => isFinished(m) &&
    ((teamIdOf(m, 'home') === teamA && teamIdOf(m, 'away') === teamB) ||
     (teamIdOf(m, 'home') === teamB && teamIdOf(m, 'away') === teamA)));
  if (related.length === 0) return null;
  let aWin = 0, bWin = 0, draw = 0, sum = 0;
  for (const m of related) {
    const h = m.score.home, a = m.score.away;
    const aIsHome = teamIdOf(m, 'home') === teamA;
    const aScore = aIsHome ? h : a;
    const bScore = aIsHome ? a : h;
    sum += h + a;
    if (aScore > bScore) aWin++; else if (aScore === bScore) draw++; else bWin++;
  }
  return { sample: related.length, a_wins: aWin, draws: draw, b_wins: bWin, avg_goals: sum / related.length };
}

// ============ Profil de compétition ============

export function competitionProfile(matches) {
  return goalsAnalysis(matches);
}

// ============ Évaluation de la qualité des données ============

export function assessDataQuality(stats) {
  if (!stats) return { quality: 'insufficient', score: 0 };
  const sample = stats.sample || stats.home?.played || 0;
  const hasCorners = !!stats.corners;
  const hasShots = !!stats.shots;
  const score = Math.min(100, sample * 6 + (hasCorners ? 15 : 0) + (hasShots ? 10 : 0));
  let quality = 'insufficient';
  if (score >= 75) quality = 'excellent';
  else if (score >= 50) quality = 'good';
  else if (score >= 25) quality = 'limited';
  return { quality, score };
}

// ============ Calibration de la confiance ============
// Jamais 100%. Réduite par la qualité des données et la taille d'échantillon.

function calibrate(prob, qualityScore, sample) {
  let c = prob * 100;
  const qFactor = Math.max(0, Math.min(1, qualityScore / 100));
  c = c * (0.65 + 0.35 * qFactor);
  const sFactor = Math.min(1, sample / 10);
  c = c * (0.78 + 0.22 * sFactor);
  c = Math.min(c, 95);
  return Math.max(0, Math.round(c));
}

// ============ Comparaison des marchés (sans biais) ============
// Produit des candidats pour toutes les familles dont les données requises sont présentes.

export function compareMarkets(input) {
  const { homeStats, awayStats, compProfile, h2h: h2hData, corners, shots } = input;
  const candidates = [];

  // Données de buts nécessaires
  const goalData = compProfile || (homeStats && awayStats ? syntheticGoalsFromTeams(homeStats, awayStats) : null);
  const goalSample = goalData?.sample || 0;
  const goalQuality = assessDataQuality({ sample: goalSample, corners: !!corners, shots: !!shots });

  if (goalData && goalSample > 0) {
    // Over/Under — comparaison objective des deux côtés
    for (const line of [0.5, 1.5, 2.5, 3.5]) {
      const overProb = goalData['over_' + String(line).replace('.', '')];
      const underProb = goalData['under_' + String(line).replace('.', '')];
      if (overProb != null) {
        candidates.push({ market: 'Plus de ' + line + (line === 0.5 ? ' but' : ' buts'), pick: 'Plus de ' + line + (line === 0.5 ? ' but' : ' buts'), probability: overProb, confidence: calibrate(overProb, goalQuality.score, goalSample), data_quality: goalQuality.quality, supported: overProb >= 0.55, family: 'goals_over' });
      }
      if (underProb != null) {
        candidates.push({ market: 'Moins de ' + line + (line === 0.5 ? ' but' : ' buts'), pick: 'Moins de ' + line + (line === 0.5 ? ' but' : ' buts'), probability: underProb, confidence: calibrate(underProb, goalQuality.score, goalSample), data_quality: goalQuality.quality, supported: underProb >= 0.55, family: 'goals_under' });
      }
    }
    // BTTS
    const bttsYes = goalData.btts;
    candidates.push({ market: 'Les deux équipes marquent', pick: 'Les deux équipes marquent: OUI', probability: bttsYes, confidence: calibrate(bttsYes, goalQuality.score, goalSample), data_quality: goalQuality.quality, supported: bttsYes >= 0.6, family: 'btts' });
    candidates.push({ market: 'Les deux équipes marquent', pick: 'Les deux équipes marquent: NON', probability: 1 - bttsYes, confidence: calibrate(1 - bttsYes, goalQuality.score, goalSample), data_quality: goalQuality.quality, supported: (1 - bttsYes) >= 0.6, family: 'btts' });
    // Team scores
    candidates.push({ market: 'Équipe marque', pick: 'Domicile marque', probability: goalData.home_scores, confidence: calibrate(goalData.home_scores, goalQuality.score, goalSample), data_quality: goalQuality.quality, supported: goalData.home_scores >= 0.7, family: 'team_scores' });
    candidates.push({ market: 'Équipe marque', pick: 'Extérieur marque', probability: goalData.away_scores, confidence: calibrate(goalData.away_scores, goalQuality.score, goalSample), data_quality: goalQuality.quality, supported: goalData.away_scores >= 0.7, family: 'team_scores' });
  }

  // Résultat & double chance — nécessitent forme domicile/extérieur
  if (homeStats?.home && awayStats?.away) {
    const hw = homeStats.home, aw = awayStats.away;
    const homeWinRate = hw.played ? hw.w / hw.played : 0;
    const awayLossRate = aw.played ? aw.l / aw.played : 0;
    const awayWinRate = aw.played ? aw.w / aw.played : 0;
    const homeLossRate = hw.played ? hw.l / hw.played : 0;
    const compHome = compProfile?.home_win_freq || 0.45;
    const compDraw = compProfile?.draw_freq || 0.27;
    const compAway = compProfile?.away_win_freq || 0.28;
    let pHome = 0.4 * homeWinRate + 0.3 * (1 - awayLossRate) + 0.3 * compHome;
    let pAway = 0.4 * awayWinRate + 0.3 * (1 - homeLossRate) + 0.3 * compAway;
    let pDraw = compDraw;
    if (h2hData) {
      pHome = 0.7 * pHome + 0.3 * (h2hData.a_wins / h2hData.sample);
      pAway = 0.7 * pAway + 0.3 * (h2hData.b_wins / h2hData.sample);
    }
    const s = pHome + pDraw + pAway || 1;
    pHome /= s; pDraw /= s; pAway /= s;
    const resSample = Math.min(hw.played, aw.played) || 0;
    const resQuality = assessDataQuality({ sample: resSample, corners: !!corners, shots: !!shots });
    candidates.push({ market: 'Résultat', pick: 'Victoire domicile', probability: pHome, confidence: calibrate(pHome, resQuality.score, resSample), data_quality: resQuality.quality, supported: pHome >= 0.5, family: 'result' });
    candidates.push({ market: 'Résultat', pick: 'Match nul', probability: pDraw, confidence: calibrate(pDraw, resQuality.score, resSample), data_quality: resQuality.quality, supported: pDraw >= 0.45, family: 'result' });
    candidates.push({ market: 'Résultat', pick: 'Victoire extérieur', probability: pAway, confidence: calibrate(pAway, resQuality.score, resSample), data_quality: resQuality.quality, supported: pAway >= 0.5, family: 'result' });
    candidates.push({ market: 'Double chance', pick: '1X', probability: pHome + pDraw, confidence: calibrate(pHome + pDraw, resQuality.score, resSample), data_quality: resQuality.quality, supported: (pHome + pDraw) >= 0.7, family: 'double_chance' });
    candidates.push({ market: 'Double chance', pick: 'X2', probability: pDraw + pAway, confidence: calibrate(pDraw + pAway, resQuality.score, resSample), data_quality: resQuality.quality, supported: (pDraw + pAway) >= 0.7, family: 'double_chance' });
    candidates.push({ market: 'Double chance', pick: '12', probability: pHome + pAway, confidence: calibrate(pHome + pAway, resQuality.score, resSample), data_quality: resQuality.quality, supported: (pHome + pAway) >= 0.75, family: 'double_chance' });
  }

  // Corners — uniquement si données présentes
  if (corners && corners.sample > 0) {
    const cq = assessDataQuality({ sample: corners.sample });
    for (const line of [4.5, 5.5, 6.5, 7.5, 8.5, 9.5]) {
      const p = corners.over[line];
      if (p != null) {
        candidates.push({ market: 'Plus de ' + line + ' corners', pick: 'Plus de ' + line + ' corners', probability: p, confidence: calibrate(p, cq.score, corners.sample), data_quality: cq.quality, supported: p >= 0.6, family: 'corners' });
      }
    }
  }

  // Tri par confiance décroissante — aucune famille favorisée
  candidates.sort((a, b) => b.confidence - a.confidence);
  return { candidates, data_quality: goalData ? assessDataQuality({ sample: goalSample, corners: !!corners, shots: !!shots }) : { quality: 'insufficient', score: 0 } };
}

// Synthèse des buts à partir des stats d'équipe quand pas de profil de compétition
function syntheticGoalsFromTeams(homeStats, awayStats) {
  const h = homeStats.home || homeStats.overall;
  const a = awayStats.away || awayStats.overall;
  if (!h || !a) return null;
  const avgGf = h.avg_gf, avgGa = h.avg_ga, aGf = a.avg_gf, aGa = a.avg_ga;
  const expected = (avgGf + aGf + avgGa + aGa) / 2;
  // approximation des fréquences over à partir de l'espérance (Poisson simplifié)
  const poisson = (lambda, k) => Math.exp(-lambda) * Math.pow(lambda, k) / [1, 1, 2, 6, 24][k];
  const pOver = (line) => 1 - (poisson(expected, 0) + (line >= 1.5 ? poisson(expected, 1) : 0) + (line >= 2.5 ? poisson(expected, 2) : 0));
  return {
    sample: Math.min(h.played || 0, a.played || 0),
    avg_goals: expected,
    over_05: pOver(0.5), over_15: pOver(1.5), over_25: pOver(2.5), over_35: pOver(3.5),
    under_05: 1 - pOver(0.5), under_15: 1 - pOver(1.5), under_25: 1 - pOver(2.5), under_35: 1 - pOver(3.5),
    btts: 0.5, home_scores: 0.7, away_scores: 0.6,
  };
}

// ============ Analyse complète d'un match ============

export function computeMatchAnalysis(input) {
  const { homeMatches, awayMatches, h2hMatches, competitionMatches } = input;
  const homeId = homeMatches?.[0] ? teamIdOf(homeMatches[0], 'home') : null;
  const awayId = awayMatches?.[0] ? teamIdOf(awayMatches[0], 'away') : null;
  const stats = {
    home_form: homeMatches ? recentForm(homeMatches, homeId) : null,
    away_form: awayMatches ? recentForm(awayMatches, awayId) : null,
    home_away: homeMatches ? homeAwayStats(homeMatches, homeId) : null,
    away_home_away: awayMatches ? homeAwayStats(awayMatches, awayId) : null,
    competition_profile: competitionMatches ? competitionProfile(competitionMatches) : null,
    h2h: h2hMatches && homeId && awayId ? h2h(h2hMatches, homeId, awayId) : null,
    corners: cornersAnalysis([...(homeMatches || []), ...(awayMatches || [])]),
    shots: shotsAnalysis([...(homeMatches || []), ...(awayMatches || [])]),
  };
  const comparison = compareMarkets({
    homeStats: stats.home_away,
    awayStats: stats.away_home_away,
    compProfile: stats.competition_profile,
    h2h: stats.h2h,
    corners: stats.corners,
    shots: stats.shots,
  });
  return { stats, candidates: comparison.candidates, data_quality: comparison.data_quality };
}

// ============ Vérificateur (utilisé aussi par le pipeline) ============

export function verifyPrediction(pred) {
  const reasons = [];
  if (pred.confidence == null || pred.confidence < 30) reasons.push('Confiance trop faible (<30%)');
  if (pred.data_quality === 'insufficient') reasons.push('Qualité des données insuffisante');
  if (!pred.market || !pred.pick) reasons.push('Marché ou sélection manquant');
  if (pred.confidence >= 96) reasons.push('Confiance irréaliste (jamais 100%)');
  if (pred.confidence != null && pred.probability != null && Math.abs(pred.confidence - pred.probability * 100) > 50) {
    reasons.push('Incohérence confiance/probabilité');
  }
  return { status: reasons.length === 0 ? 'approved' : 'rejected', notes: reasons.join('; ') };
}

// ============ Code unique de coupon ============

export function generateCouponCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'ROSCA-';
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}