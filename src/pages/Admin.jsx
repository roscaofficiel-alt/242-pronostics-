import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Shield, Database, Users, Activity, Plus, RefreshCw, Eye, Plug, Loader2 } from 'lucide-react';

const statusInfo = {
  functional: { label: '🟢 Fonctionnelle', color: 'text-emerald-400', dot: 'bg-emerald-400' },
  partial: { label: '🟡 Partielle', color: 'text-amber-400', dot: 'bg-amber-400' },
  unavailable: { label: '🔴 Indisponible', color: 'text-rose-400', dot: 'bg-rose-400' },
  inactive: { label: '⚪ Inactive', color: 'text-slate-500', dot: 'bg-slate-500' },
};

export default function Admin() {
  const [tab, setTab] = useState('sources');
  const [sources, setSources] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [actionLoading, setActionLoading] = useState({});
  const [actionResult, setActionResult] = useState({});

  const loadSources = async () => {
    const [s, u] = await Promise.all([
      base44.entities.DataSource.list('-priority', 50),
      base44.entities.User.list('-created_date', 50),
    ]);
    setSources(s);
    setUsers(u);
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try { await loadSources(); } catch (e) {} finally { setLoading(false); }
    })();
  }, []);

  const activeCount = sources.filter((s) => s.active && s.status === 'functional').length;

  const runSourceAction = async (source, step) => {
    setActionLoading((p) => ({ ...p, [source.id]: step }));
    try {
      const res = await base44.functions.invoke('syncFootballData', { step, source_id: source.id });
      setActionResult((p) => ({ ...p, [source.id]: res.data }));
      await loadSources();
    } catch (e) {
      setActionResult((p) => ({ ...p, [source.id]: { error: e.message || 'Erreur' } }));
    } finally {
      setActionLoading((p) => ({ ...p, [source.id]: null }));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Shield className="text-amber-400" size={24} />
        <div className="flex-1">
          <h1 className="text-2xl font-black tracking-tight">Administration</h1>
          <p className="text-slate-400 text-sm mt-0.5">Sources, utilisateurs, moteur et configuration. Sécurisé côté serveur.</p>
        </div>
        <button onClick={() => setPreviewMode((v) => !v)} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800">
          <Eye size={14} /> {previewMode ? 'Quitter aperçu' : 'Aperçu utilisateur'}
        </button>
      </div>

      {previewMode && (
        <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-4 text-sm text-violet-200">
          Mode aperçu utilisateur activé — vous voyez l'application comme un USER. Les fonctions admin restent sécurisées côté serveur.
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { key: 'sources', label: 'Sources de données', icon: Database },
          { key: 'users', label: 'Utilisateurs', icon: Users },
          { key: 'engine', label: 'Moteur', icon: Activity },
        ].map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${tab === t.key ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 border border-slate-800 text-slate-400'}`}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-500 text-sm">Chargement...</div>
      ) : tab === 'sources' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm text-slate-400">Santé des sources — <span className="text-emerald-400 font-semibold">{activeCount} active(s)</span></div>
            <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-semibold"><Plus size={14} /> Ajouter</button>
          </div>
          {sources.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-10 text-center text-slate-400 text-sm">
              Aucune source configurée. Ajoutez des sources (Sportmonks, football-data, TheSportsDB...) avec leurs clés API côté serveur.
            </div>
          ) : (
            sources.map((s) => {
              const st = statusInfo[s.status] || statusInfo.inactive;
              return (
                <div key={s.id} className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                        <span className="font-semibold text-sm">{s.name}</span>
                        {s.active && <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[9px] font-bold uppercase">Actif</span>}
                      </div>
                      <div className="text-xs text-slate-500 mt-1 truncate">{s.url}</div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {s.data_provided?.map((d) => (
                          <span key={d} className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">{d}</span>
                        ))}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-xs font-semibold ${st.color}`}>{st.label}</div>
                      {s.requires_api_key && <div className="text-[10px] text-amber-400 mt-1">Clé API requise</div>}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-800 text-[10px] text-slate-500">
                    <div>Live: <span className={s.live_available ? 'text-emerald-400' : 'text-slate-600'}>{s.live_available ? 'Oui' : 'Non'}</span></div>
                    <div>Historique: <span className={s.history_available ? 'text-emerald-400' : 'text-slate-600'}>{s.history_available ? 'Oui' : 'Non'}</span></div>
                    <div>Erreurs: <span className={s.error_count > 0 ? 'text-rose-400' : 'text-slate-400'}>{s.error_count}</span></div>
                    <div>Dernière sync: <span className="text-slate-400">{s.last_sync ? new Date(s.last_sync).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'}</span></div>
                  </div>
                  {s.name === 'football-data.org' && (
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => runSourceAction(s, 'test')}
                        disabled={!!actionLoading[s.id]}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-500/15 text-sky-300 text-xs font-semibold hover:bg-sky-500/25 disabled:opacity-50"
                      >
                        {actionLoading[s.id] === 'test' ? <Loader2 size={13} className="animate-spin" /> : <Plug size={13} />}
                        Tester la connexion
                      </button>
                      <button
                        onClick={() => runSourceAction(s, 'all')}
                        disabled={!!actionLoading[s.id]}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-semibold hover:bg-emerald-500/25 disabled:opacity-50"
                      >
                        {actionLoading[s.id] === 'all' ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                        Synchroniser
                      </button>
                    </div>
                  )}
                  {actionResult[s.id] && (
                    <div className={`mt-2 rounded-lg p-2 text-[11px] ${actionResult[s.id].error ? 'bg-rose-500/10 text-rose-300' : 'bg-emerald-500/10 text-emerald-300'}`}>
                      {actionResult[s.id].error
                        ? `Erreur: ${actionResult[s.id].error}`
                        : actionResult[s.id].connected != null
                          ? `Connexion ${actionResult[s.id].connected ? 'OK' : 'échouée'} — ${actionResult[s.id].competitions_count ?? 0} compétitions`
                          : `Sync: ${actionResult[s.id].competitions ?? 0} compétitions, ${actionResult[s.id].matches ?? 0} matchs${(actionResult[s.id].errors || []).length ? `, ${actionResult[s.id].errors.length} erreur(s)` : ''}`}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : tab === 'users' ? (
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u.id} className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">{u.full_name || u.email}</div>
                <div className="text-xs text-slate-500">{u.email}</div>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${u.role === 'admin' ? 'bg-amber-500/15 text-amber-300' : 'bg-slate-800 text-slate-400'}`}>{u.role}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 space-y-3">
          <div className="flex justify-between text-sm"><span className="text-slate-400">Version du moteur</span><span className="font-mono text-emerald-400">v1.0.0</span></div>
          <div className="flex justify-between text-sm"><span className="text-slate-400">Biais des buts</span><span className="text-emerald-400">Désactivé (comparaison objective)</span></div>
          <div className="flex justify-between text-sm"><span className="text-slate-400">Vérificateur</span><span className="text-emerald-400">Actif</span></div>
          <div className="flex justify-between text-sm"><span className="text-slate-400">Verrouillage post-coup d'envoi</span><span className="text-emerald-400">Actif</span></div>
          <div className="flex justify-between text-sm"><span className="text-slate-400">Sources interchangeables</span><span className="text-emerald-400">Oui</span></div>
        </div>
      )}
    </div>
  );
}