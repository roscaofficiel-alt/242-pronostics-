import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Radio, AlertCircle, Clock } from 'lucide-react';

export default function Live() {
  const [live, setLive] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const list = await base44.entities.Match.filter({ status: 'live' }, '-kickoff', 50);
        setLive(list);
      } catch (e) {
        setLive([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="relative">
          <Radio className="text-rose-400" size={24} />
          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 animate-ping" />
        </div>
        <div>
          <h1 className="text-2xl font-black tracking-tight">Matchs en direct</h1>
          <p className="text-slate-400 text-sm mt-0.5">Suivi live — uniquement si une source live est disponible.</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-500 text-sm">Chargement...</div>
      ) : live.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-10 text-center">
          <AlertCircle className="mx-auto text-slate-600 mb-3" size={28} />
          <p className="text-slate-400 text-sm">Aucun match en direct disponible.</p>
          <p className="text-slate-600 text-xs mt-2">Aucune source live n'est inventée. Configurez une source avec flux live dans l'administration.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {live.map((m) => (
            <div key={m.id} className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] text-slate-400">{m.competition_name}</span>
                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold uppercase tracking-wider">En direct · {m.minute ?? 0}'</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold">{m.home_team}</span>
                <span className="font-mono font-black text-2xl text-emerald-300">{m.home_score ?? 0} <span className="text-slate-600">-</span> {m.away_score ?? 0}</span>
                <span className="font-bold">{m.away_team}</span>
              </div>
              {m.live_events?.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-800 space-y-1.5">
                  {m.live_events.slice(-5).map((ev, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-400">
                      <Clock size={12} /> <span className="font-mono">{ev.minute}'</span> · {ev.type} — {ev.team} {ev.player ? `(${ev.player})` : ''}
                    </div>
                  ))}
                </div>
              )}
              {m.last_update && <div className="text-[10px] text-slate-600 mt-3">Dernière mise à jour : {new Date(m.last_update).toLocaleTimeString('fr-FR')} · Source : {m.source_name || '—'}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}