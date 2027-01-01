import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { secrets } from 'base44:runtime';

// Data Provider Manager — vérifie les sources configurées et leur santé.
// Ne simule jamais une source. Signale clairement l'indisponibilité.
// Architecture multi-sources interchangeable : ajouter/retirer une source ne reconstruit pas l'app.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const sources = await base44.entities.DataSource.list('-priority', 50);

    // Pour chaque source, vérifier la disponibilité réelle (clé API présente si requise)
    const health = sources.map((s) => {
      let available = s.active;
      let reason = '';
      if (s.active && s.requires_api_key && s.secret_name) {
        const key = secrets.get(s.secret_name);
        if (!key) {
          available = false;
          reason = 'Clé API non configurée côté serveur';
        }
      }
      return {
        id: s.id,
        name: s.name,
        type: s.type,
        status: s.status,
        active: s.active,
        available,
        reason,
        priority: s.priority,
        live_available: s.live_available,
        history_available: s.history_available,
        advanced_stats_available: s.advanced_stats_available,
        competitions_covered: s.competitions_covered,
        last_success: s.last_success,
        error_count: s.error_count,
      };
    });

    const activeAvailable = health.filter((h) => h.available);
    const needsConfig = health.filter((h) => h.active && !h.available);

    return Response.json({
      sources: health,
      active_count: activeAvailable.length,
      needs_configuration: needsConfig,
      summary: activeAvailable.length === 0
        ? 'Aucune source de données active disponible. Configurez les clés API côté serveur dans les paramètres de l\'application.'
        : `${activeAvailable.length} source(s) active(s).`,
      engine_version: '1.0.0',
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}