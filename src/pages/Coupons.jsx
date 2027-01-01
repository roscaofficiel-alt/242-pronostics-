import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Ticket, AlertCircle, Share2, Save } from 'lucide-react';

const couponTypes = [
  { key: 'daily', label: 'Quotidien', desc: '~15-20 matchs · cote cible ~150-250' },
  { key: 'weekly', label: 'Hebdomadaire', desc: '~20-25 matchs' },
  { key: 'monthly', label: 'Mensuel', desc: '~25-35 matchs' },
];

export default function Coupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const list = await base44.entities.Coupon.list('-created_date', 50);
        setCoupons(list);
      } catch (e) {
        setCoupons([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Ticket className="text-amber-400" size={24} />
        <div>
          <h1 className="text-2xl font-black tracking-tight">Coupons</h1>
          <p className="text-slate-400 text-sm mt-0.5">Coupons quotidiens, hebdomadaires, mensuels et sauvegardés. Chaque coupon a un code unique.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {couponTypes.map((c) => (
          <div key={c.key} className="rounded-2xl border border-slate-800 bg-gradient-to-br from-amber-500/10 to-transparent p-4">
            <h3 className="font-bold text-amber-200">{c.label}</h3>
            <p className="text-xs text-slate-400 mt-1">{c.desc}</p>
            <p className="text-[10px] text-slate-600 mt-2">Généré uniquement si assez de prédictions qualifiées existent.</p>
          </div>
        ))}
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">Coupons sauvegardés</h3>
        {loading ? (
          <div className="text-center py-10 text-slate-500 text-sm">Chargement...</div>
        ) : coupons.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-10 text-center">
            <AlertCircle className="mx-auto text-slate-600 mb-3" size={28} />
            <p className="text-slate-400 text-sm">Aucun coupon sauvegardé.</p>
            <p className="text-slate-600 text-xs mt-2">Générez un coupon puis sauvegardez-le. Chaque coupon reçoit un code unique (ex: ROSCA-8F42K) pour le partager ou l'importer.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {coupons.map((c) => (
              <div key={c.id} className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono font-bold text-emerald-300 text-sm">{c.code}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{c.label || c.type} · {c.selections?.length || 0} sélections</div>
                  {c.total_odds && <div className="text-xs text-slate-400 mt-1">Cote totale: {c.total_odds.toFixed(2)} · Confiance moy: {c.avg_confidence?.toFixed(0) || 0}%</div>}
                </div>
                <div className="flex gap-2">
                  <button className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-100"><Share2 size={15} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}