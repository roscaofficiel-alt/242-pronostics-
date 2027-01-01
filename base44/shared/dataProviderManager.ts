// Data Provider Manager — architecture multi-sources interchangeable.
// Aucune source obligatoire. Ajout/retrait/activation sans reconstruction.
// Gestion des erreurs, indisponibilités, source de secours, conflits entre sources.

// Sélectionne la meilleure source disponible pour un type de donnée, par priorité.
export function selectSource(sources, dataType, opts = {}) {
  const active = sources
    .filter((s) => s.active && s.status !== 'unavailable')
    .filter((s) => !dataType || (s.data_provided || []).includes(dataType))
    .sort((a, b) => (a.priority || 99) - (b.priority || 99));
  if (active.length === 0) return null;
  // Vérifie la fraîcheur si demandée
  if (opts.maxAgeMs) {
    const fresh = active.filter((s) => isFresh(s, opts.maxAgeMs));
    return fresh[0] || active[0];
  }
  return active[0];
}

function isFresh(source, maxAgeMs) {
  if (!source.last_success) return false;
  return Date.now() - new Date(source.last_success).getTime() < maxAgeMs;
}

// Exécute une fonction sur les sources par ordre de priorité, avec secours automatique.
// fetchFn(source) doit retourner { ok: true, data } ou { ok: false, error }.
// Retourne { data, source_used, errors, fallback_used }.
export async function withFallback(sources, fetchFn, opts = {}) {
  const ordered = sources
    .filter((s) => s.active)
    .sort((a, b) => (a.priority || 99) - (b.priority || 99));
  const errors = [];
  for (const src of ordered) {
    try {
      const res = await fetchFn(src);
      if (res && res.ok) {
        return {
          data: res.data,
          source_used: src,
          errors,
          fallback_used: errors.length > 0,
          attempts: ordered.length,
        };
      }
      errors.push({ source: src.name, error: res?.error || 'no data' });
    } catch (e) {
      errors.push({ source: src.name, error: e?.message || String(e) });
    }
  }
  return { data: null, source_used: null, errors, fallback_used: false, attempts: ordered.length, unavailable: true };
}

// Détecte un conflit entre deux valeurs de sources.
export function detectConflict(valueA, valueB, tolerance = 0) {
  if (valueA == null || valueB == null) return null;
  if (typeof valueA === 'number' && typeof valueB === 'number') {
    return Math.abs(valueA - valueB) > tolerance ? { conflict: true, diff: Math.abs(valueA - valueB) } : null;
  }
  return valueA !== valueB ? { conflict: true } : null;
}

// Résout un conflit en appliquant une règle de priorité configurable. Ne choisit jamais silencieusement.
// priorityConfig: { rule: 'highest_priority' | 'most_recent' | 'average' }
export function resolveConflict(values, priorityConfig = { rule: 'highest_priority' }) {
  // values: [{ source, value, priority, fetched_at }]
  const valid = values.filter((v) => v.value != null);
  if (valid.length === 0) return { value: null, conflict: false };
  if (valid.length === 1) return { value: valid[0].value, conflict: false, source: valid[0].source };
  const conflict = detectConflict(valid[0].value, valid[1].value, 0);
  let chosen;
  if (priorityConfig.rule === 'most_recent') {
    chosen = valid.slice().sort((a, b) => new Date(b.fetched_at) - new Date(a.fetched_at))[0];
  } else if (priorityConfig.rule === 'average' && valid.every((v) => typeof v.value === 'number')) {
    return { value: valid.reduce((s, v) => s + v.value, 0) / valid.length, conflict: !!conflict, sources: valid.map((v) => v.source), rule: 'average' };
  } else {
    chosen = valid.slice().sort((a, b) => (a.priority || 99) - (b.priority || 99))[0];
  }
  return { value: chosen.value, conflict: !!conflict, source: chosen.source, all_sources: valid.map((v) => v.source), rule: priorityConfig.rule };
}

// Vérifie la fraîcheur d'une provenance.
export function checkFreshness(provenance, maxAgeMs) {
  if (!provenance?.fetched_at) return { fresh: false, reason: 'no timestamp' };
  const age = Date.now() - new Date(provenance.fetched_at).getTime();
  return { fresh: age < maxAgeMs, age_ms: age, reason: age < maxAgeMs ? 'ok' : 'stale' };
}

// État de santé global des sources.
export function sourcesHealth(sources) {
  return sources.map((s) => ({
    name: s.name,
    status: s.status,
    active: s.active,
    available: s.active && s.status === 'functional',
    error_count: s.error_count || 0,
    last_success: s.last_success,
  }));
}