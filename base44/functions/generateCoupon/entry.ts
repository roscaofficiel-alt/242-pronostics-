import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { verifyPrediction, generateCouponCode } from '../../shared/statisticsEngine.ts';

// Générateur de coupons — respecte strictement le seuil de confiance.
// N'abaisse jamais automatiquement la confiance. N'ajoute jamais de match en dessous du seuil.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const minConfidence = Number(body.min_confidence) || 0;
    const minMatches = Number(body.min_matches) || 1;
    const maxMatches = Number(body.max_matches) || 50;
    const targetOdds = body.target_odds ? Number(body.target_odds) : null;
    const allowedMarkets = Array.isArray(body.allowed_markets) ? body.allowed_markets : null;

    // Récupère les prédictions approuvées à venir, triées par confiance décroissante
    const predictions = await base44.entities.Prediction.filter(
      { verifier_status: 'approved', status: 'upcoming' },
      '-confidence',
      200
    );

    // Filtre par seuil de confiance strict et marchés autorisés
    let candidates = predictions.filter((p) => {
      if (p.confidence == null || p.confidence < minConfidence) return false;
      if (allowedMarkets && allowedMarkets.length > 0 && !allowedMarkets.includes(p.market)) return false;
      return true;
    });

    // Limite au maximum demandé
    candidates = candidates.slice(0, maxMatches);

    // Mode "je cherche une cote" : on tente d'atteindre la cote cible sans abaisser la confiance
    let note = '';
    let selections = candidates.map((p) => ({
      prediction_id: p.id,
      match_label: p.match_label,
      competition_name: p.competition_name,
      market: p.market,
      pick: p.pick,
      confidence: p.confidence,
      odds: p.stats_used?.odds || null,
    }));

    let totalOdds = null;
    if (selections.some((s) => s.odds)) {
      totalOdds = selections.reduce((acc, s) => acc * (s.odds || 1), 1);
    }

    if (targetOdds) {
      // On ajoute des sélections tant que la cote totale < cible et qu'il reste des candidats
      // (déjà tous inclus ci-dessus via maxMatches). On calcule juste la note.
      if (totalOdds && totalOdds < targetOdds) {
        note = `Cote cible ${targetOdds} non atteinte. Meilleure cote atteignable avec ce niveau de confiance : ${totalOdds.toFixed(2)}. La confiance n'a pas été abaissée automatiquement.`;
      }
    }

    // Note si moins de matchs que le minimum demandé
    if (selections.length < minMatches) {
      note = `${selections.length} match(s) répond(ent) à vos critères. Pour obtenir ${minMatches} matchs, le seuil de confiance devrait être abaissé. Demandez confirmation avant de modifier le seuil. La confiance n'a pas été abaissée automatiquement.`;
    }

    const avgConfidence = selections.length > 0
      ? selections.reduce((acc, s) => acc + s.confidence, 0) / selections.length
      : 0;

    return Response.json({
      selections,
      total_odds: totalOdds,
      avg_confidence: avgConfidence,
      count: selections.length,
      note,
      min_confidence_used: minConfidence,
      engine_version: '1.0.0',
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}