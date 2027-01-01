import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Calendar, Search, Trophy, AlertCircle } from 'lucide-react';

export default function Matches() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all'); // all | scheduled | live | finished

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const list = await base44.entities.Match.list('-kickoff', 100);
        setMatches(list);
      } catch (e) {
        setMatches([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = matches.filter((m) => {
    const q = query.toLowerCase();
    const matchQ = !q || `${m.home_team} ${m.away_team} ${m.competition_name}`.toLowerCase().includes(q);
    const matchF = filter === 'all' || m.status === filter;
    return matchQ && matchF;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black tracking-tight">Matchs</h1>
        <p className="text-slate-400 text-sm mt-1">Calendrier et résultats — uniquement les matchs réellement fournis par les sources configurées.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une équipe, une compétition..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/50"
          />
        </div>
        <div className="flex gap-2">
          {['all', 'scheduled', 'live', 'finished'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-2.5 rounded-xl text-xs font-semibold capitalize transition-colors ${
                filter === f ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 border border-slate-800 text-slate-400'
              }`}
            >
              {f === 'all' ? 'Tous' : f === 'scheduled' ? 'À venir' : f === 'live' ? 'Live' : 'Terminés'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-500 text-sm">Chargement des matchs...</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-10 text-center">
          <AlertCircle className="mx-auto text-slate-600 mb-3" size={28} />
          <p className="text-slate-400 text-sm">Aucun match disponible actuellement.</p>
          <p className="text-slate-600 text-xs mt-2">Les matchs apparaissent dès qu'une source de données est configurée et synchronisée dans l'administration.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((m) => (
            <div key={m.id} className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 hover:border-slate-700 transition-colors">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-2">
                    <Trophy size={12} />
                    <span className="truncate">{m.competition_name || 'Compétition'}</span>
                    <span>·</span>
                    <Calendar size={12} />
                    <span>{m.kickoff ? new Date(m.kickoff).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">{m.home_team}</span>
                    {m.status === 'finished' || m.status === 'live' ? (
                      <span className="font-mono font-bold text-emerald-300 text-sm">{m.home_score ?? 0} - {m.away_score ?? 0}</span>
                    ) : (
                      <span className="text-slate-600 text-xs">vs</span>
                    )}
                    <span className="font-semibold text-sm truncate text-right">{m.away_team}</span>
                  </div>
                </div>
                {m.status === 'live' && (
                  <span className="shrink-0 px-2 py-1 rounded-md bg-rose-500/15 text-rose-300 text-[10px] font-bold uppercase tracking-wider animate-pulse">Live {m.minute ?? ''}'</span>
                )}
              </div>
              {m.source_name && <div className="text-[10px] text-slate-600 mt-2">Source : {m.source_name}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}