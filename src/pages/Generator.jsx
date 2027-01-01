import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Wand2, Sparkles, AlertCircle, Loader2 } from 'lucide-react';

const confidenceThresholds = [100, 95, 90, 80, 70, 60, 50, 40, 30, 20, 10, 1];
const marketOptions = ['Résultat', 'Double chance', 'Plus de 1,5 buts', 'Plus de 2,5 buts', 'Moins de 2,5 buts', 'Les deux équipes marquent', 'Corners'];

export default function Generator() {
  const [minConf, setMinConf] = useState(80);
  const [minMatches, setMinMatches] = useState(10);
  const [maxMatches, setMaxMatches] = useState(20);
  const [targetOdds, setTargetOdds] = useState('');
  const [allowedMarkets, setAllowedMarkets] = useState(marketOptions);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const toggleMarket = (m) => {
    setAllowedMarkets((prev) => prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]);
  };

  const generate = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await base44.functions.invoke('generateCoupon', {
        min_confidence: minConf,
        min_matches: minMatches,
        max_matches: maxMatches,
        target_odds: targetOdds ? parseFloat(targetOdds) : null,
        allowed_markets: allowedMarkets,
      });
      setResult(res);
    } catch (e) {
      setError(e?.message || 'Erreur lors de la génération.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Wand2 className="text-violet-400" size={24} />
        <div>
          <h1 className="text-2xl font-black tracking-tight">Générateur de coupons</h1>
          <p className="text-slate-400 text-sm mt-0.5">Le seuil de confiance est respecté strictement. Aucun match n'est ajouté en dessous du seuil.</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 space-y-5">
        <div>
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Confiance minimale</label>
          <div className="flex flex-wrap gap-2 mt-2">
            {confidenceThresholds.map((c) => (
              <button key={c} onClick={() => setMinConf(c)} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${minConf === c ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'}`}>{c}%</button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Matchs min.</label>
            <input type="number" value={minMatches} onChange={(e) => setMinMatches(parseInt(e.target.value) || 0)} className="w-full mt-2 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-emerald-500/50" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Matchs max.</label>
            <input type="number" value={maxMatches} onChange={(e) => setMaxMatches(parseInt(e.target.value) || 0)} className="w-full mt-2 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-emerald-500/50" />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Cote cible (optionnel)</label>
          <input type="number" step="0.1" value={targetOdds} onChange={(e) => setTargetOdds(e.target.value)} placeholder="ex: 200" className="w-full mt-2 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-emerald-500/50" />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Marchés autorisés</label>
          <div className="flex flex-wrap gap-2 mt-2">
            {marketOptions.map((m) => (
              <button key={m} onClick={() => toggleMarket(m)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${allowedMarkets.includes(m) ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30' : 'bg-slate-800 text-slate-500 border border-slate-700'}`}>{m}</button>
            ))}
          </div>
        </div>

        <button onClick={generate} disabled={loading || allowedMarkets.length === 0} className="w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400 disabled:opacity-50 flex items-center justify-center gap-2">
          {loading ? <><Loader2 size={16} className="animate-spin" /> Génération...</> : <><Sparkles size={16} /> Générer le coupon</>}
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4 flex gap-3">
          <AlertCircle className="text-rose-400 shrink-0" size={18} />
          <p className="text-sm text-rose-300">{error}</p>
        </div>
      )}

      {result && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold">Résultat</h3>
            <span className="text-xs text-slate-500">{result.selections?.length || 0} sélection(s)</span>
          </div>
          {result.note && <div className="text-xs text-amber-300 bg-amber-500/10 rounded-lg p-3 mb-3">{result.note}</div>}
          {(!result.selections || result.selections.length === 0) ? (
            <p className="text-sm text-slate-400">Aucune sélection ne répond aux critères. Aucune confiance n'a été abaissée automatiquement.</p>
          ) : (
            <div className="space-y-2">
              {result.selections.map((s, i) => (
                <div key={i} className="flex items-center justify-between gap-2 py-2 border-b border-slate-800 last:border-0">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{s.match_label}</div>
                    <div className="text-xs text-slate-500">{s.market}: {s.pick}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-emerald-400">{s.confidence}%</div>
                    {s.odds && <div className="text-[10px] text-slate-500">cote {s.odds}</div>}
                  </div>
                </div>
              ))}
              <div className="flex justify-between pt-3 text-sm">
                <span className="text-slate-400">Cote totale: <span className="font-bold text-slate-200">{result.total_odds?.toFixed(2) || '—'}</span></span>
                <span className="text-slate-400">Confiance moy.: <span className="font-bold text-emerald-400">{result.avg_confidence?.toFixed(0) || 0}%</span></span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}