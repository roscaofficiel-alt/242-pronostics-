import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { computeMatchAnalysis, getSafePick } from '../../shared/statisticsEngine.ts';
import { runAiAnalyst } from '../../shared/aiAnalyst.ts';
import { verify, lockPrediction } from '../../shared/verifier.ts';
import { dbMatchToInternal } from '../../shared/dbAdapter.ts';
import {
  DEMO_HOME_MATCHES, DEMO_AWAY_MATCHES, DEMO_H2H, DEMO_COMPETITION_MATCHES,
  DEMO_HOME_TEAM, DEMO_AWAY_TEAM,
} from '../../shared/demoData.ts';

// Pipeline complet d'analyse : DONNÉES → STATS → IA → VÉRIFICATEUR → PRÉDICTION → AUDIT.
// source: 'demo' (données internes de test) | 'real' (matchs historiques réels de la base Rosca).
// En mode 'real', utilise TOUS les matchs pertinents réellement disponibles pour chaque équipe.
// Ne fabrique jamais les matchs manquants. Moins de 10 matchs ne bloque pas ; la taille réelle
// de l'échantillon influence la qualité/confiance via le moteur.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const useDemo = body.source !== 'real';

    let homeMatches, awayMatches, h2hMatches, competitionMatches, matchLabel, kickoff, sources;

    if (useDemo) {
      homeMatches = DEMO_HOME_MATCHES;
      awayMatches = DEMO_AWAY_MATCHES;
      h2hMatches = DEMO_H2H;
      competitionMatches = DEMO_COMPETITION_MATCHES;
      matchLabel = `${DEMO_HOME_TEAM.name} - ${DEMO_AWAY_TEAM.name}`;
      kickoff = new Date(Date.now() + 86400000).toISOString();
      sources = ['demo'];
    } else {
      const homeId = String(body.home_team_id);
      const awayId = String(body.away_team_id);
      const compId = body.competition_id ? String(body.competition_id) : null;
      if (!homeId || !awayId) return Response.json({ error: 'home_team_id et away_team_id requis en mode real' }, { status: 400 });

      // Tous les matchs pertinents réellement disponibles pour chaque équipe
      const [hHome, hAway, aHome, aAway] = await Promise.all([
        base44.asServiceRole.entities.Match.filter({ home_team_id: homeId, status: 'finished' }, '-kickoff', 50),
        base44.asServiceRole.entities.Match.filter({ away_team_id: homeId, status: 'finished' }, '-kickoff', 50),
        base44.asServiceRole.entities.Match.filter({ home_team_id: awayId, status: 'finished' }, '-kickoff', 50),
        base44.asServiceRole.entities.Match.filter({ away_team_id: awayId, status: 'finished' }, '-kickoff', 50),
      ]);
      const dedupById = (list) => {
        const map = new Map();
        for (const m of list) map.set(m.id, m);
        return [...map.values()];
      };
      homeMatches = dedupById([...hHome, ...hAway]).map(dbMatchToInternal);
      awayMatches = dedupById([...aHome, ...aAway]).map(dbMatchToInternal);

      // H2H
      const [h2hAB, h2hBA] = await Promise.all([
        base44.asServiceRole.entities.Match.filter({ home_team_id: homeId, away_team_id: awayId, status: 'finished' }, '-kickoff', 20),
        base44.asServiceRole.entities.Match.filter({ home_team_id: awayId, away_team_id: homeId, status: 'finished' }, '-kickoff', 20),
      ]);
      h2hMatches = dedupById([...h2hAB, ...h2hBA]).map(dbMatchToInternal);

      // Matchs de la compétition
      competitionMatches = compId
        ? (await base44.asServiceRole.entities.Match.filter({ competition_id: compId, status: 'finished' }, '-kickoff', 100)).map(dbMatchToInternal)
        : [];

      const homeName = homeMatches[0]?.home_team?.id === homeId ? homeMatches[0].home_team.name : (homeMatches[0]?.away_team?.name || homeId);
      const awayName = awayMatches[0]?.away_team?.id === awayId ? awayMatches[0].away_team.name : (awayMatches[0]?.home_team?.name || awayId);
      matchLabel = `${homeName} - ${awayName}`;
      kickoff = body.kickoff || new Date(Date.now() + 86400000).toISOString();
      sources = ['football-data.org'];
    }

    // MOTEUR STATISTIQUE
    const analysis = computeMatchAnalysis({ homeMatches, awayMatches, h2hMatches, competitionMatches });
    if (analysis.candidates.length === 0 || analysis.data_quality.quality === 'insufficient') {
      return Response.json({
        status: 'refused',
        reason: 'Données insuffisantes pour produire une prédiction fiable.',
        data_quality: analysis.data_quality,
        sample: { home: homeMatches.length, away: awayMatches.length, h2h: h2hMatches.length, comp: competitionMatches.length },
        engine_version: '1.0.0',
        demo: useDemo,
      });
    }

    // IA ANALYSTE
    const ai = await runAiAnalyst(base44, analysis.candidates, analysis.stats);
    if (ai.rejected || ai.selected.length === 0) {
      return Response.json({
        status: 'refused',
        reason: ai.rationale || 'Aucun marché suffisamment soutenu par les données.',
        data_quality: analysis.data_quality,
        engine_version: '1.0.0',
        demo: useDemo,
      });
    }

    // SÉLECTION PRINCIPALE + PRÉDICTION SÉCURISÉE
    const top = ai.selected[0];
    const safe = getSafePick(top.market, top.pick);
    const matching = analysis.candidates.find((c) => c.market === top.market && c.pick === top.pick);

    let pred = {
      match_id: body.match_id || '',
      match_label: matchLabel,
      competition_name: competitionMatches[0]?.competition?.name || '',
      kickoff,
      market: top.market,
      pick: top.pick,
      safe_market: safe.market,
      safe_pick: safe.pick,
      confidence: top.confidence,
      data_quality: matching?.data_quality ?? analysis.data_quality.quality,
      data_quality_score: analysis.data_quality.score,
      rationale: top.reason ? `${ai.rationale} [${top.reason}]` : ai.rationale,
      stats_used: {
        home_form: analysis.stats.home_form?.sequence,
        away_form: analysis.stats.away_form?.sequence,
        avg_goals: analysis.stats.competition_profile?.avg_goals ?? null,
        h2h: analysis.stats.h2h,
        corners_avg: analysis.stats.corners?.avg_corners ?? null,
        sample_home: homeMatches.length,
        sample_away: awayMatches.length,
      },
      sources,
      engine_version: '1.0.0',
      experimental: useDemo,
      ai_available: ai.ai_available,
      ai_selected: ai.selected,
    };

    // VÉRIFICATEUR
    const v = verify(pred, analysis.stats, analysis.candidates);
    pred.verifier_status = v.status;
    pred.verifier_notes = v.notes;
    if (v.warnings) pred.verifier_warnings = v.warnings;

    if (v.status === 'rejected') {
      return Response.json({ status: 'rejected', reason: v.notes, prediction: pred, engine_version: '1.0.0', demo: useDemo });
    }

    // VERROUILLAGE + AUDIT
    pred = lockPrediction(pred, kickoff);

    // Stockage de la prédiction (audit) — uniquement si approuvée
    let predictionId = null;
    if (!useDemo) {
      try {
        const stored = await base44.asServiceRole.entities.Prediction.create({
          match_id: pred.match_id,
          match_label: pred.match_label,
          competition_name: pred.competition_name,
          kickoff: pred.kickoff,
          market: pred.market,
          pick: pred.pick,
          safe_market: pred.safe_market,
          safe_pick: pred.safe_pick,
          confidence: pred.confidence,
          data_quality: pred.data_quality,
          data_quality_score: pred.data_quality_score,
          rationale: pred.rationale,
          stats_used: pred.stats_used,
          sources: pred.sources,
          engine_version: pred.engine_version,
          verifier_status: pred.verifier_status,
          verifier_notes: pred.verifier_notes,
          status: 'upcoming',
          locked: pred.locked || false,
          created_at: new Date().toISOString(),
        });
        predictionId = stored.id;
      } catch (e) {
        pred.audit_error = e.message;
      }
    }

    return Response.json({
      status: 'approved',
      prediction_id: predictionId,
      prediction: { ...pred, id: predictionId },
      data_quality: analysis.data_quality,
      candidates_count: analysis.candidates.length,
      sample: { home: homeMatches.length, away: awayMatches.length, h2h: h2hMatches.length, comp: competitionMatches.length },
      engine_version: '1.0.0',
      demo: useDemo,
    });
  } catch (error) {
    return Response.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}