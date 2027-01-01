// IA Analyste — reçoit UNIQUEMENT les données statistiques structurées produites par le moteur.
// Compare les marchés, sélectionne les candidats soutenus par les données.
// N'invente jamais de statistiques. Reçoit les candidats pré-calculés.

export async function runAiAnalyst(base44, candidates, stats) {
  const supported = candidates.filter((c) => c.supported && c.confidence >= 30);
  if (supported.length === 0) {
    return {
      selected: [],
      rationale: 'Aucun candidat suffisamment soutenu par les données. Prédiction refusée : données insuffisantes.',
      rejected: true,
    };
  }

  // Prépare le résumé structuré envoyé à l'IA (uniquement des stats réelles, jamais d'invention)
  const context = {
    instruction: 'Tu es un analyste football statistique. Compare objectivement les marchés ci-dessous. Sélectionne uniquement les marchés soutenus par les données. N\'invente aucune statistique. Si les données sont insuffisantes, refuse.',
    candidates: supported.map((c) => ({
      market: c.market, pick: c.pick, probability: Number(c.probability?.toFixed(3)),
      confidence: c.confidence, data_quality: c.data_quality, family: c.family,
    })),
    stats_summary: {
      home_form: stats.home_form?.sequence || null,
      away_form: stats.away_form?.sequence || null,
      avg_goals: stats.competition_profile?.avg_goals ?? null,
      h2h: stats.h2h ? { a_wins: stats.h2h.a_wins, draws: stats.h2h.draws, b_wins: stats.h2h.b_wins } : null,
      corners_avg: stats.corners?.avg_corners ?? null,
    },
  };

  try {
    const llm = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: JSON.stringify(context),
      response_json_schema: {
        type: 'object',
        properties: {
          selected: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                market: { type: 'string' },
                pick: { type: 'string' },
                confidence: { type: 'number' },
                reason: { type: 'string' },
              },
            },
          },
          rationale: { type: 'string' },
          refused: { type: 'boolean' },
        },
        required: ['selected', 'rationale', 'refused'],
      },
    });

    const result = typeof llm === 'string' ? safeParse(llm) : llm;
    if (!result || !Array.isArray(result.selected)) {
      return { selected: supported.slice(0, 1).map(topPick), rationale: 'Sélection par défaut (IA indisponible).', rejected: false, ai_available: false };
    }
    return {
      selected: result.selected,
      rationale: result.rationale || '',
      rejected: result.refused === true,
      ai_available: true,
    };
  } catch (e) {
    // Si l'IA échoue, on ne force pas : on garde le meilleur candidat soutenu, signalé comme sans-IA.
    return {
      selected: supported.slice(0, 1).map(topPick),
      rationale: 'IA indisponible — sélection du candidat le plus soutenu par les données.',
      rejected: false,
      ai_available: false,
      error: e?.message,
    };
  }
}

function topPick(c) {
  return { market: c.market, pick: c.pick, confidence: c.confidence, reason: 'Candidat le plus soutenu par les données disponibles.' };
}

function safeParse(s) {
  try { return JSON.parse(s); } catch { return null; }
}