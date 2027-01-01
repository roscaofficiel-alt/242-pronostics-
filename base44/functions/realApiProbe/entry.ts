import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { secrets } from 'base44:runtime';
import {
  getCompetitions, getMatches, rawFetch, testConnection, FOOTBALL_DATA_ORG_META,
} from '../../shared/providers/footballDataOrg.ts';
import { normalizedMatchToEntity, normalizedCompetitionToEntity } from '../../shared/dbAdapter.ts';

// Premier test RÉEL contrôlé de football-data.org.
// Étapes instrumentées : connexion → découverte → sync limitée → normalisation → dédoublonnage → qualité → moteur.
// Ne supprime aucune donnée existante. N'expose jamais la clé au frontend.
// Respecte les limites du provider : pas de corners/tirs/xG (laisse le moteur utiliser uniquement les données présentes).
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const apiKey = secrets.get('FOOTBALL_DATA_ORG_API_KEY');
    const preferredComp = body.competition_code || null; // ex: 'PL'
    const matchLimit = Math.min(Number(body.match_limit) || 20, 50);

    const report = {
      provider: 'football-data.org',
      timestamp: new Date().toISOString(),
      stages: {},
      limits_acknowledged: { corners: false, shots: false, shots_on_target: false, xg: false, live: false },
    };

    // ───────── 1. TEST DE CONNEXION RÉEL ─────────
    const t0 = Date.now();
    const conn = await testConnection(apiKey);
    const elapsedMs = Date.now() - t0;
    report.stages.connection = {
      attempted: true,
      connected: conn.connected,
      http_ok: conn.connected,
      authenticated: conn.connected,
      response_ms: elapsedMs,
      kind: conn.kind || null,
      error: conn.error || null,
      status: conn.status || null,
      raw: conn.raw || null,
      competitions_count: conn.competitions_count ?? 0,
      sample_names: conn.sample || [],
    };
    if (!conn.connected) {
      return Response.json({ status: 'connection_failed', report, final: false });
    }

    // ───────── 2. DÉCOUVERTE ─────────
    const compsResp = await getCompetitions(apiKey);
    if (!compsResp.ok) {
      report.stages.discovery = { ok: false, error: compsResp.error };
      return Response.json({ status: 'discovery_failed', report, final: false });
    }
    // Compétitions réellement accessibles (la liste /competitions ne renvoie que celles autorisées pour la clé)
    const accessible = compsResp.competitions.map((c) => ({
      name: c.name,
      external_id: c.id,
      code: c.code,
      country: c.country,
      season: c.season,
      available: true,
    }));
    report.stages.discovery = {
      ok: true,
      accessible_count: accessible.length,
      competitions: accessible,
    };

    // Choix de la compétition pour la sync limitée
    const chosen = (preferredComp && accessible.find((c) => c.code === preferredComp))
      || accessible.find((c) => ['PL', 'PD', 'BL1', 'SA', 'FL1', 'CL'].includes(c.code))
      || accessible[0];
    if (!chosen) {
      report.stages.limited_sync = { ok: false, error: 'Aucune compétition accessible pour la sync' };
      return Response.json({ status: 'no_competition', report, final: false });
    }

    // ───────── 3. PREMIÈRE SYNCHRONISATION LIMITÉE ─────────
    // Localise DataSource + Competition existante
    const dsList = await base44.asServiceRole.entities.DataSource.filter({ name: 'football-data.org' });
    const ds = dsList[0];
    const existingComps = await base44.asServiceRole.entities.Competition.list('-created_date', 200);
    let compEntity = existingComps.find((c) => c.code === chosen.code);
    if (!compEntity) {
      compEntity = await base44.asServiceRole.entities.Competition.create({
        ...normalizedCompetitionToEntity({
          id: chosen.external_id, name: chosen.name, country: chosen.country,
          code: chosen.code, season: chosen.season,
        }, ds?.id || ''),
        available: true,
      });
    } else if (!compEntity.available) {
      await base44.asServiceRole.entities.Competition.update(compEntity.id, { available: true });
    }

    const matchesResp = await getMatches(chosen.code, apiKey);
    const qc = {
      competition: chosen.name,
      competition_code: chosen.code,
      requested: matchLimit,
      received: 0,
      valid: 0,
      inserted: 0,
      already_present: 0,
      rejected: 0,
      rejection_reasons: [],
      normalized_sample: null,
    };

    if (!matchesResp.ok) {
      qc.error = matchesResp.error;
      report.stages.limited_sync = { ok: false, ...qc };
      return Response.json({ status: 'matches_fetch_failed', report, final: false });
    }

    const allReceived = matchesResp.matches || [];
    qc.received = allReceived.length;
    // Limite le volume traité
    const subset = allReceived.slice(0, matchLimit);

    // ───────── 4. NORMALISATION (déjà faite par le provider) + vérification ─────────
    // Vérifie qu'aucune donnée brute n'est utilisée directement : on inspecte le premier match normalisé.
    if (subset[0]) {
      qc.normalized_sample = {
        external_id: subset[0].external_id,
        home_team: subset[0].home_team?.name,
        away_team: subset[0].away_team?.name,
        kickoff: subset[0].kickoff,
        status: subset[0].status,
        score: subset[0].score,
        provenance_source: subset[0].provenance?.source,
        has_raw_fields: !!subset[0].home_team?.id, // champ normalisé, pas brut
      };
    }

    // ───────── 5. DÉDOUBLONNAGE par external_id ─────────
    const existingMatches = await base44.asServiceRole.entities.Match.filter({ source_id: ds?.id || 'football-data.org' });
    const byExt = new Map(existingMatches.filter((m) => m.external_id).map((m) => [String(m.external_id), m]));
    const toCreate = [];
    const toUpdate = [];
    const rejected = [];

    for (const n of subset) {
      // Validation minimale
      if (!n.external_id || !n.home_team?.name || !n.away_team?.name || !n.kickoff) {
        qc.rejected++;
        qc.rejection_reasons.push({ external_id: n.external_id, reason: 'champs obligatoires manquants' });
        rejected.push(n);
        continue;
      }
      qc.valid++;
      const ent = normalizedMatchToEntity(n, ds?.id || 'football-data.org');
      ent.competition_id = compEntity.id;
      ent.competition_name = chosen.name;
      const key = String(ent.external_id);
      if (byExt.has(key)) {
        // Ne pas écraser silencieusement : on met à jour (préserve provenance via source_id)
        toUpdate.push({ id: byExt.get(key).id, ...ent });
        qc.already_present++;
      } else {
        toCreate.push(ent);
      }
    }

    if (toCreate.length) {
      const created = await base44.asServiceRole.entities.Match.bulkCreate(toCreate);
      qc.inserted = created.length;
    }
    for (const u of toUpdate) {
      await base44.asServiceRole.entities.Match.update(u.id, u);
    }

    report.stages.limited_sync = { ok: true, ...qc };

    // ───────── 6. CONTRÔLE QUALITÉ déjà rempli ci-dessus ─────────
    // ───────── Mise à jour DataSource ─────────
    if (ds) {
      await base44.asServiceRole.entities.DataSource.update(ds.id, {
        status: 'functional',
        last_sync: new Date().toISOString(),
        last_success: new Date().toISOString(),
        error_count: 0,
        active: true,
      });
    }

    // ───────── 7. TEST DU MOTEUR SUR DONNÉES RÉELLES ─────────
    // Cherche un match terminé avec suffisamment d'historique (≥6 matchs par équipe).
    const finished = subset.filter((m) => m.status === 'finished' && m.score?.home != null);
    let engineTest = { attempted: false, sufficient_history: false };

    for (const m of finished) {
      const homeId = String(m.home_team.id);
      const awayId = String(m.away_team.id);
      const [hHome, hAway, aHome, aAway] = await Promise.all([
        base44.asServiceRole.entities.Match.filter({ home_team_id: homeId, status: 'finished' }, '-kickoff', 50),
        base44.asServiceRole.entities.Match.filter({ away_team_id: homeId, status: 'finished' }, '-kickoff', 50),
        base44.asServiceRole.entities.Match.filter({ home_team_id: awayId, status: 'finished' }, '-kickoff', 50),
        base44.asServiceRole.entities.Match.filter({ away_team_id: awayId, status: 'finished' }, '-kickoff', 50),
      ]);
      const homeTotal = hHome.length + hAway.length;
      const awayTotal = aHome.length + aAway.length;
      if (homeTotal >= 6 && awayTotal >= 6) {
        engineTest.attempted = true;
        engineTest.match = `${m.home_team.name} - ${m.away_team.name}`;
        engineTest.history = { home: homeTotal, away: awayTotal };
        try {
          const res = await base44.functions.invoke('analyzeMatch', {
            source: 'real',
            home_team_id: homeId,
            away_team_id: awayId,
            competition_id: compEntity.id,
            match_id: '',
            kickoff: m.kickoff,
          });
          engineTest.result = res.data;
          engineTest.sufficient_history = true;
        } catch (e) {
          engineTest.error = e.message;
        }
        break;
      } else {
        engineTest = {
          attempted: false,
          insufficient_match: `${m.home_team.name} - ${m.away_team.name} (home:${homeTotal}, away:${awayTotal})`,
        };
      }
    }
    if (!engineTest.attempted && finished.length > 0) {
      engineTest.note = 'Aucun match terminé avec ≥6 matchs d\'historique par équipe trouvés dans le volume synchronisé.';
    }
    report.stages.engine_test = engineTest;

    // ───────── 9. RAPPORT FINAL ─────────
    return Response.json({
      status: 'completed',
      report,
      summary: {
        connection: conn.connected ? 'OK' : 'échouée',
        competitions_accessible: accessible.length,
        competition_synced: chosen.name,
        matches_received: qc.received,
        matches_inserted: qc.inserted,
        matches_already_present: qc.already_present,
        matches_rejected: qc.rejected,
        data_quality: engineTest.result?.data_quality || null,
        data_available: { scores: true, standings: true, corners: false, shots: false, xg: false, live: false },
        data_missing: ['corners', 'shots', 'shots_on_target', 'xg', 'live_events'],
        engine_result: engineTest.result ? {
          status: engineTest.result.status,
          market: engineTest.result.prediction?.market,
          pick: engineTest.result.prediction?.pick,
          confidence: engineTest.result.prediction?.confidence,
          verifier: engineTest.result.prediction?.verifier_status,
        } : null,
        limits_encountered: FOOTBALL_DATA_ORG_META.rate_limit,
      },
    });
  } catch (error) {
    return Response.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}