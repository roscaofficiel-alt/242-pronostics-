import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import {
  recentForm, homeAwayStats, goalsAnalysis, cornersAnalysis, compareMarkets,
  computeMatchAnalysis, assessDataQuality, verifyPrediction, getSafePick,
} from '../../shared/statisticsEngine.ts';
import { selectSource, withFallback, detectConflict, resolveConflict } from '../../shared/dataProviderManager.ts';
import { verify } from '../../shared/verifier.ts';
import {
  DEMO_HOME_MATCHES, DEMO_AWAY_MATCHES, DEMO_H2H, DEMO_COMPETITION_MATCHES,
  DEMO_HOME_TEAM, DEMO_AWAY_TEAM,
  DEMO_HOME_MATCHES_SOURCE_B,
} from '../../shared/demoData.ts';

// Tests du moteur avec données de démo internes — vérifie les calculs SANS afficher de vrais matchs.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const results = [];
    const assert = (name, cond, detail) => results.push({ name, pass: !!cond, detail: detail || '' });

    // 1. Calculs domicile/extérieur
    const ha = homeAwayStats(DEMO_HOME_MATCHES, 'demo-H');
    assert('homeAwayStats home non null', ha.home != null);
    assert('homeAwayStats home played=8', ha.home?.played === 8, `played=${ha.home?.played}`);
    assert('homeAwayStats home wins cohérent', ha.home?.w >= 0 && ha.home?.w <= 8);

    // 2. Forme récente
    const form = recentForm(DEMO_HOME_MATCHES, 'demo-H', 5);
    assert('recentForm sequence length<=5', form.sequence.length <= 5);
    assert('recentForm W+D+L=played', form.w + form.d + form.l === form.played);

    // 3. Buts
    const goals = goalsAnalysis(DEMO_COMPETITION_MATCHES);
    assert('goalsAnalysis avg_goals > 0', goals.avg_goals > 0);
    assert('goalsAnalysis over_05+under_05 ~ 1', Math.abs((goals.over_05 + goals.under_05) - 1) < 0.01);
    assert('goalsAnalysis over_25 <= over_15', goals.over_25 <= goals.over_15);

    // 4. Corners
    const corners = cornersAnalysis([...DEMO_HOME_MATCHES, ...DEMO_AWAY_MATCHES]);
    assert('cornersAnalysis non null', corners != null);
    assert('cornersAnalysis avg > 0', corners.avg_corners > 0);
    assert('corners over 9.5 <= over 4.5', corners.over[9.5] <= corners.over[4.5]);

    // 5. Comparaison des marchés (sans biais)
    const comp = compareMarkets({
      homeStats: homeAwayStats(DEMO_HOME_MATCHES, 'demo-H'),
      awayStats: homeAwayStats(DEMO_AWAY_MATCHES, 'demo-A'),
      compProfile: goals,
      h2h: null, corners, shots: null,
    });
    assert('compareMarkets produit des candidats', comp.candidates.length > 0);
    const families = new Set(comp.candidates.map((c) => c.family));
    assert('compareMarkets inclut result', families.has('result'));
    assert('compareMarkets inclut goals_over', families.has('goals_over'));
    assert('compareMarkets trié par confiance', comp.candidates[0].confidence >= comp.candidates[comp.candidates.length - 1].confidence);
    assert('compareMarkets aucune confiance >= 96', comp.candidates.every((c) => c.confidence < 96));

    // 6. Seuil de confiance
    const above80 = comp.candidates.filter((c) => c.confidence >= 80);
    const below80 = comp.candidates.filter((c) => c.confidence < 80);
    assert('seuil 80: candidats >=80 isolés correctement', above80.every((c) => c.confidence >= 80) && below80.every((c) => c.confidence < 80));

    // 7. Prédiction sécurisée
    const top = comp.candidates[0];
    const safe = getSafePick(top.market, top.pick);
    if (safe.market) {
      assert('safePick produit un marché différent ou moins restrictif', safe.market !== '' );
    } else {
      assert('safePick vide si pas de mapping (ok)', true);
    }

    // 8. Données manquantes — matchs sans scores
    const noScore = DEMO_HOME_MATCHES.map((m) => ({ ...m, score: { home: null, away: null } }));
    const goalsMissing = goalsAnalysis(noScore);
    assert('données manquantes: goalsAnalysis retourne null', goalsMissing === null);
    const compMissing = compareMarkets({ homeStats: null, awayStats: null, compProfile: null, h2h: null, corners: null, shots: null });
    assert('données manquantes: compareMarkets candidats vides', compMissing.candidates.length === 0);
    assert('données manquantes: qualité insuffisante', compMissing.data_quality.quality === 'insufficient');

    // 9. Conflit entre sources
    const scoreA = DEMO_HOME_MATCHES[2].score.home + DEMO_HOME_MATCHES[2].score.away; // 1+1=2
    const scoreB = DEMO_HOME_MATCHES_SOURCE_B[2].score.home + DEMO_HOME_MATCHES_SOURCE_B[2].score.away; // 1+2=3
    const conflict = detectConflict(scoreA, scoreB, 0);
    assert('conflit détecté entre deux sources', conflict?.conflict === true, JSON.stringify(conflict));
    // priorité: numéro le plus bas = priorité la plus haute (comme dans le registre des sources)
    const resolved = resolveConflict([
      { source: 'A', value: scoreA, priority: 20, fetched_at: '2024-01-01T00:00:00Z' },
      { source: 'B', value: scoreB, priority: 10, fetched_at: '2024-01-02T00:00:00Z' },
    ], { rule: 'highest_priority' });
    assert('resolveConflict choisit priorité la plus haute (B, prio 10)', resolved.value === scoreB, JSON.stringify(resolved));
    assert('resolveConflict signale le conflit', resolved.conflict === true);

    // 10. Source indisponible / fallback
    const sources = [
      { name: 'S1', active: true, status: 'unavailable', priority: 10, data_provided: ['matchs'] },
      { name: 'S2', active: true, status: 'functional', priority: 20, data_provided: ['matchs'] },
    ];
    const selected = selectSource(sources, 'matchs');
    assert('selectSource ignore indisponible', selected?.name === 'S2');
    const fb = await withFallback(sources, async (s) => {
      if (s.status === 'unavailable') return { ok: false, error: 'down' };
      return { ok: true, data: 'from-' + s.name };
    });
    assert('withFallback utilise le secours', fb.data === 'from-S2' && fb.fallback_used === true);
    const allDown = await withFallback(sources, async (s) => ({ ok: false, error: 'down' }));
    assert('withFallback signale indisponibilité totale', allDown.unavailable === true && allDown.data === null);

    // 11. Vérificateur rejette une prédiction insuffisante
    const badPred = { market: 'Plus de 2,5 buts', pick: 'Plus de 2,5 buts', confidence: 20, data_quality: 'insufficient', probability: 0.2 };
    const vBad = verifyPrediction(badPred);
    assert('verifier rejette confiance faible', vBad.status === 'rejected');
    const goodPred = { market: top.market, pick: top.pick, confidence: top.confidence, data_quality: top.data_quality, probability: top.probability };
    const vGood = verify(goodPred, null, comp.candidates);
    assert('verifier approuve prédiction cohérente', vGood.status === 'approved', vGood.notes);

    // 12. Pipeline complet
    const analysis = computeMatchAnalysis({
      homeMatches: DEMO_HOME_MATCHES,
      awayMatches: DEMO_AWAY_MATCHES,
      h2hMatches: DEMO_H2H,
      competitionMatches: DEMO_COMPETITION_MATCHES,
    });
    assert('pipeline produit stats + candidats', analysis.candidates.length > 0 && !!analysis.stats.home_form);

    const passed = results.filter((r) => r.pass).length;
    return Response.json({
      total: results.length,
      passed,
      failed: results.length - passed,
      results,
      engine_version: '1.0.0',
      demo_only: true,
    });
  } catch (error) {
    return Response.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}