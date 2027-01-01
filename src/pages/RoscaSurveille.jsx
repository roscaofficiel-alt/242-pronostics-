import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Radar, AlertCircle, ShieldCheck } from 'lucide-react';

const periodOptions = [
  { key: 'today', label: "Aujourd'hui" },
  { key: 'tomorrow', label: 'Demain' },
  { key: 'day_after', label: 'Après-demain' },
  { key: 'week', label: 'Semaine' },
  { key: 'month', label: 'Mois' },
];

const qualityLabel = {
  excellent: { txt: 'Excellente', color: 'text-emerald-400', dot: 'bg-emerald-400' },
  good: { txt: 'Bonne', color: 'text-lime-400', dot: 'bg-lime-400' },
  limited: { txt: 'Limitée', color: 'text-amber-400', dot: 'bg-amber-400' },
  insufficient: { txt: 'Insuffisante', color: 'text-rose-400', dot: 'bg-rose-400' },
};

export default function RoscaSurveille() {
  const [period, setPeriod] = useState('today');
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        // Récupère les prédictions vérifiées/approuvées à venir
        const list = await base44.entities.Prediction.filter({ verifier_status: 'approved', status: 'upcoming' }, '-kickoff', 60);
        setPredictions(list);
      } catch (e) {
        setPredictions([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [period]);

  const now = new Date();
  const filtered = predictions.filter((p) => {
    if (!p.kickoff) return false;
    const d = new Date(p.kickoff);
    const diffDays = (d - now) / (1000 * 60 * 60 * 24);
    if (period === 'today') return d.toDateString() === now.toDateString();
    if (period === 'tomorrow') return diffDays >= 1 && diffDays < 2;
    if (period === 'day_after') return diffDays >= 2 && diffDays < 3;
    if (period === 'week') return diffDays >= 0 && diffDays < 7;
    if (period === 'month') return diffDays >= 0 && diffDays < 30;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Radar className="text-emerald-400" size={24} />
        <div>
          <h1 className="text-2xl font-black tracking-tight">ROSCA SURVEILLE</h1>
          <p className="text-slate-400 text-sm mt-0.5">Conditions statistiques intéressantes détectées automatiquement. Aucun remplissage artificiel.</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {periodOptions.map((p) => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              period === p.key ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 border border-slate-800 text-slate-400'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-500 text-sm">Analyse en cours...</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-10 text-center">
          <AlertCircle className="mx-auto text-slate-600 mb-3" size={28} />
          <p className="text-slate-400 text-sm">Aucune condition statistique validée pour cette période.</p>
          <p className="text-slate-600 text-xs mt-2">ROSCA SURVEILLE n'affiche que des prédictions approuvées par le vérificateur. Aucune sélection n'est ajoutée artificiellement.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((p) => {
            const q = qualityLabel[p.data_quality] || qualityLabel.insufficient;
            return (
              <div key={p.id} className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 mb-1">{p.competition_name} · {p.kickoff ? new Date(p.kickoff).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}</div>
                    <div className="font-semibold text-sm">{p.match_label}</div>
                    <div className="mt-2 flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 text-xs font-semibold">{p.market}: {p.pick}</span>
                      {p.safe_pick && <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 text-xs">Sécurisé: {p.safe_market} {p.safe_pick}</span>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-2xl font-black text-emerald-400">{p.confidence}%</div>
                    <div className={`text-[10px] flex items-center gap-1 justify-end ${q.color}`}><span className={`w-1.5 h-1.5 rounded-full ${q.dot}`} />{q.txt}</div>
                  </div>
                </div>
                {p.rationale && <p className="text-xs text-slate-400 mt-3 leading-relaxed border-t border-slate-800 pt-3">{p.rationale}</p>}
                <div className="text-[10px] text-slate-600 mt-2 flex items-center gap-1"><ShieldCheck size={11} /> Vérificateur : {p.verifier_status} · Moteur v{p.engine_version}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}