import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { BarChart3, TrendingUp, TrendingDown } from 'lucide-react';

export default function Performances() {
  const [preds, setPreds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const list = await base44.entities.Prediction.list('-created_at', 500);
        setPreds(list);
      } catch (e) {
        setPreds([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const total = preds.length;
  const validated = preds.filter((p) => p.status === 'validated').length;
  const notValidated = preds.filter((p) => p.status === 'not_validated').length;
  const pending = preds.filter((p) => p.status === 'pending' || p.status === 'upcoming' || p.status === 'live').length;
  const validationRate = (validated + notValidated) > 0 ? (validated / (validated + notValidated) * 100) : 0;

  // Performance par marché
  const byMarket = {};
  preds.filter((p) => p.status === 'validated' || p.status === 'not_validated').forEach((p) => {
    if (!byMarket[p.market]) byMarket[p.market] = { validated: 0, total: 0 };
    byMarket[p.market].total++;
    if (p.status === 'validated') byMarket[p.market].validated++;
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <BarChart3 className="text-emerald-400" size={24} />
        <div>
          <h1 className="text-2xl font-black tracking-tight">Performances ROSCA</h1>
          <p className="text-slate-400 text-sm mt-0.5">Transparence totale — les échecs ne sont jamais masqués.</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-500 text-sm">Chargement...</div>
      ) : total === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-10 text-center text-slate-400 text-sm">
          Aucune prédiction enregistrée pour l'instant. Les performances apparaissent dès que des matchs sont conclus et vérifiés.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat label="Total" value={total} color="text-slate-100" />
            <Stat label="Validées" value={validated} color="text-emerald-400" />
            <Stat label="Non validées" value={notValidated} color="text-rose-400" />
            <Stat label="En attente" value={pending} color="text-amber-400" />
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-slate-300">Taux de validation</span>
              <span className="text-2xl font-black text-emerald-400">{validationRate.toFixed(1)}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400" style={{ width: `${validationRate}%` }} />
            </div>
            <p className="text-[10px] text-slate-600 mt-2">Calculé sur les prédictions dont le match est terminé (validées + non validées).</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
            <h3 className="text-sm font-semibold text-slate-300 mb-4">Performance par marché</h3>
            {Object.keys(byMarket).length === 0 ? (
              <p className="text-xs text-slate-500">Pas encore de données conclues.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(byMarket).map(([market, d]) => {
                  const rate = d.total > 0 ? (d.validated / d.total * 100) : 0;
                  return (
                    <div key={market}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">{market}</span>
                        <span className={rate >= 50 ? 'text-emerald-400' : 'text-rose-400'}>{d.validated}/{d.total} ({rate.toFixed(0)}%)</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className={`h-full ${rate >= 50 ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ width: `${rate}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
      <div className={`text-3xl font-black ${color}`}>{value}</div>
      <div className="text-[11px] text-slate-500 uppercase tracking-wider mt-1">{label}</div>
    </div>
  );
}