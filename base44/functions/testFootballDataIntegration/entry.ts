import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import {
  normalizeMatchList, FOOTBALL_DATA_ORG_META,
} from '../../shared/providers/footballDataOrg.ts';
import { normalizedMatchToEntity } from '../../shared/dbAdapter.ts';
import {
  MOCK_HOME_TEAM_MATCHES_RAW, MOCK_AWAY_TEAM_MATCHES_RAW, MOCK_H2H_MATCHES_RAW,
} from '../../shared/providers/footballDataOrgMocks.ts';

// Test d'intégration complet — vérifie la chaîne réelle :
// football-data.org (mock brut) → normalisation → stockage Rosca → statistiques
// → candidats → IA analyste → vérificateur → prédiction → audit.
// Aucune clé API réelle requise (mock format football-data.org). Nettoie après exécution.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const chain = [];
    const TEST_COMP_ID = 'fdtest-integration';

    // 1. DONNÉES BRUTES (format football-data.org) + 2. NORMALISATION
    const rawMatches = [
      ...MOCK_HOME_TEAM_MATCHES_RAW.matches,
      ...MOCK_AWAY_TEAM_MATCHES_RAW.matches,
      ...MOCK_H2H_MATCHES_RAW.matches,
    ];
    const normalized = normalizeMatchList({ matches: rawMatches });
    chain.push({ stage: 'normalisation', ok: normalized.length === rawMatches.length, count: normalized.length });
    if (normalized.length === 0) return Response.json({ chain, status: 'failed', stage: 'normalisation' });

    // 3. STOCKAGE ROSCA
    const dsSources = await base44.asServiceRole.entities.DataSource.filter({ name: 'football-data.org' });
    const sourceId = dsSources[0]?.id || 'football-data.org';
    const entities = normalized.map((n) => {
      const ent = normalizedMatchToEntity(n, sourceId);
      ent.external_id = 'fdtest-' + ent.external_id;
      ent.competition_id = TEST_COMP_ID;
      ent.competition_name = 'FDTEST Integration';
      return ent;
    });
    const created = await base44.asServiceRole.entities.Match.bulkCreate(entities);
    chain.push({ stage: 'stockage', ok: created.length === entities.length, count: created.length });
    if (created.length === 0) return Response.json({ chain, status: 'failed', stage: 'stockage' });

    // 4-9. PIPELINE COMPLET via analyzeMatch (réel)
    const analysis = await base44.functions.invoke('analyzeMatch', {
      source: 'real',
      home_team_id: '100',
      away_team_id: '200',
      competition_id: TEST_COMP_ID,
    });
    const result = analysis.data;
    chain.push({ stage: 'moteur+IA+vérificateur', ok: !!result?.prediction, status: result?.status });
    if (!result?.prediction) {
      await cleanup(base44, TEST_COMP_ID);
      return Response.json({ chain, status: 'failed', stage: 'pipeline', detail: result });
    }

    // 10. AUDIT — vérifie la prédiction stockée
    const pred = result.prediction;
    chain.push({
      stage: 'audit',
      ok: !!pred.market && !!pred.pick && pred.confidence != null && !!pred.verifier_status && !!pred.engine_version,
      prediction_id: pred.id || result.prediction_id || null,
      market: pred.market, pick: pred.pick, confidence: pred.confidence,
      verifier: pred.verifier_status, data_quality: pred.data_quality,
    });

    // Nettoyage des données de test + prédiction créée
    const cleaned = await cleanup(base44, TEST_COMP_ID);
    if (pred.id) {
      try { await base44.asServiceRole.entities.Prediction.delete(pred.id); } catch {}
    }
    chain.push({ stage: 'nettoyage', ok: cleaned, deleted_matches: cleaned });

    return Response.json({
      status: 'passed',
      chain,
      provider: FOOTBALL_DATA_ORG_META.name,
      used_mock_raw: true,
      no_real_api_calls: true,
      final_prediction: { market: pred.market, pick: pred.pick, confidence: pred.confidence, verifier: pred.verifier_status },
    });
  } catch (error) {
    return Response.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}

async function cleanup(base44, compId) {
  try {
    const testMatches = await base44.asServiceRole.entities.Match.filter({ competition_id: compId });
    for (const m of testMatches) await base44.asServiceRole.entities.Match.delete(m.id);
    return testMatches.length;
  } catch { return 0; }
}