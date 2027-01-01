import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { secrets } from 'base44:runtime';
import {
  getCompetitions, getMatches, getStandings, testConnection, FOOTBALL_DATA_ORG_META,
} from '../../shared/providers/footballDataOrg.ts';
import { normalizedMatchToEntity, normalizedCompetitionToEntity } from '../../shared/dbAdapter.ts';

// Synchronisation football-data.org — admin uniquement.
// Étapes : test | competitions | matches | standings | all.
// Upsert par external_id (matchs) et code (compétitions). Évite les doublons.
// Met à jour le DataSource (last_sync, last_success, error_count, status).
// Ne transforme jamais une erreur en données fictives.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const step = body.step || 'all';
    const sourceId = body.source_id;
    const apiKey = secrets.get('FOOTBALL_DATA_ORG_API_KEY');

    // Localise le DataSource football-data.org
    const sources = await base44.asServiceRole.entities.DataSource.filter({ name: 'football-data.org' });
    const ds = sources[0];
    if (!ds) return Response.json({ error: 'DataSource football-data.org non trouvée' }, { status: 404 });

    const updateDs = async (patch) => {
      await base44.asServiceRole.entities.DataSource.update(ds.id, patch);
    };

    // Étape TEST — valide la clé sans synchroniser
    if (step === 'test') {
      const t = await testConnection(apiKey);
      await updateDs({
        status: t.connected ? 'functional' : 'unavailable',
        last_sync: new Date().toISOString(),
        last_success: t.connected ? new Date().toISOString() : ds.last_success,
        error_count: t.connected ? 0 : (ds.error_count || 0) + 1,
        active: t.connected ? true : ds.active,
      });
      return Response.json({ step, ...t });
    }

    if (!apiKey) {
      await updateDs({ status: 'unavailable', error_count: (ds.error_count || 0) + 1 });
      return Response.json({ error: 'Clé API non configurée (secret FOOTBALL_DATA_ORG_API_KEY)' }, { status: 400 });
    }

    const report = { step, competitions: 0, matches: 0, standings: 0, errors: [] };

    // A. Compétitions
    if (step === 'all' || step === 'competitions') {
      try {
        const r = await getCompetitions(apiKey);
        if (!r.ok) { report.errors.push({ step: 'competitions', ...r }); }
        else {
          const existing = await base44.asServiceRole.entities.Competition.list('-created_date', 200);
          const byCode = new Map(existing.filter((c) => c.code).map((c) => [c.code, c]));
          for (const c of r.competitions) {
            const ent = normalizedCompetitionToEntity(c, ds.id);
            if (c.code && byCode.has(c.code)) {
              await base44.asServiceRole.entities.Competition.update(byCode.get(c.code).id, ent);
            } else {
              await base44.asServiceRole.entities.Competition.create({ ...ent, available: true });
            }
            report.competitions++;
          }
        }
      } catch (e) { report.errors.push({ step: 'competitions', error: e.message }); }
    }

    // B. Matchs (inclut résultats) + C. Classements — par compétition disponible
    if (step === 'all' || step === 'matches' || step === 'standings') {
      const comps = await base44.asServiceRole.entities.Competition.list('-created_date', 50);
      // Limite à quelques compétitions majeures pour la première sync (évite quota)
      const target = comps.filter((c) => c.available).slice(0, 4);
      for (const c of target) {
        const compFdId = c.code; // football-data.org utilise code (PL, PD, ...)
        if (step === 'all' || step === 'matches') {
          try {
            const r = await getMatches(compFdId, apiKey);
            if (!r.ok) { report.errors.push({ step: 'matches', competition: c.name, ...r }); }
            else {
              const existing = await base44.asServiceRole.entities.Match.filter({ source_id: ds.id });
              const byExt = new Map(existing.filter((m) => m.external_id).map((m) => [m.external_id, m]));
              const toCreate = [];
              const toUpdate = [];
              for (const n of r.matches) {
                const ent = normalizedMatchToEntity(n, ds.id);
                if (byExt.has(ent.external_id)) {
                  toUpdate.push({ id: byExt.get(ent.external_id).id, ...ent });
                } else {
                  toCreate.push(ent);
                }
              }
              if (toCreate.length) await base44.asServiceRole.entities.Match.bulkCreate(toCreate);
              for (const u of toUpdate) await base44.asServiceRole.entities.Match.update(u.id, u);
              report.matches += toCreate.length + toUpdate.length;
            }
          } catch (e) { report.errors.push({ step: 'matches', competition: c.name, error: e.message }); }
        }
        if (step === 'all' || step === 'standings') {
          try {
            const r = await getStandings(compFdId, apiKey);
            if (!r.ok) { report.errors.push({ step: 'standings', competition: c.name, ...r }); }
            else { report.standings += r.standings.length; }
          } catch (e) { report.errors.push({ step: 'standings', competition: c.name, error: e.message }); }
        }
      }
    }

    const success = report.errors.length === 0;
    await updateDs({
      status: success ? 'functional' : (report.errors.length > 0 && report.matches === 0 ? 'unavailable' : 'partial'),
      last_sync: new Date().toISOString(),
      last_success: success ? new Date().toISOString() : ds.last_success,
      error_count: success ? 0 : (ds.error_count || 0) + report.errors.length,
      active: success ? true : ds.active,
    });

    return Response.json({ ...report, success, source: 'football-data.org' });
  } catch (error) {
    return Response.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}