// Vérificateur — niveau de vérification après l'IA.
// Vérifie cohérence, données disponibles, confiance, contradictions, justification, respect du marché.
// Une prédiction insuffisamment soutenue est REJETÉE.

export function verify(pred, stats, candidates) {
  const reasons = [];
  const warnings = [];

  // 1. Données disponibles
  if (!pred.market || !pred.pick) reasons.push('Marché ou sélection manquant');
  if (pred.confidence == null) reasons.push('Confiance non définie');

  // 2. Qualité des données
  if (pred.data_quality === 'insufficient') reasons.push('Qualité des données insuffisante');

  // 3. Confiance réaliste (jamais 100%)
  if (pred.confidence != null && pred.confidence >= 96) reasons.push('Confiance irréaliste (jamais 100%)');
  if (pred.confidence != null && pred.confidence < 30) reasons.push('Confiance trop faible (<30%)');

  // 4. Le candidat doit exister dans la liste soutenus
  const matching = candidates?.find((c) => c.market === pred.market && c.pick === pred.pick);
  if (!matching) {
    reasons.push('Sélection non présente dans les candidats du moteur');
  } else {
    // 5. Cohérence confiance/probabilité
    if (pred.confidence != null && matching.probability != null) {
      const expected = matching.confidence;
      if (Math.abs(pred.confidence - expected) > 15) {
        warnings.push(`Confiance IA (${pred.confidence}%) éloignée du moteur (${expected}%)`);
      }
    }
    // 6. Soutien suffisant
    if (!matching.supported) warnings.push('Candidat non marqué comme soutenu (seuil < 55-70%)');
  }

  // 7. Contradictions entre marchés (ex: Over 2.5 et Under 2.5 sélectionnés ensemble)
  if (Array.isArray(pred.ai_selected)) {
    const picks = pred.ai_selected.map((s) => s.pick);
    const hasOver = picks.some((p) => p?.includes('Plus de 2,5'));
    const hasUnder = picks.some((p) => p?.includes('Moins de 2,5'));
    if (hasOver && hasUnder) reasons.push('Contradiction: Over 2.5 et Under 2.5 sélectionnés ensemble');
  }

  // 8. Justification présente
  if (!pred.rationale || pred.rationale.length < 10) warnings.push('Justification insuffisante');

  const status = reasons.length === 0 ? 'approved' : 'rejected';
  return {
    status,
    notes: reasons.join('; '),
    warnings: warnings.join('; '),
    matching_candidate: matching || null,
  };
}

// Verrouille la condition originale au démarrage du match.
export function lockPrediction(pred, kickoff) {
  if (!kickoff) return pred;
  const started = new Date(kickoff).getTime() <= Date.now();
  if (started && !pred.locked) {
    return {
      ...pred,
      locked: true,
      original_condition: { market: pred.market, pick: pred.pick, confidence: pred.confidence },
      locked_at: new Date().toISOString(),
    };
  }
  return pred;
}