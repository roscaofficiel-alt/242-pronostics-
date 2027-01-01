import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { FlaskConical, Plus, X } from 'lucide-react';

export default function Lab() {
  const [preds, setPreds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ match_label: '', competition_name: '', market: 'Plus de 2,5 buts', pick: '', confidence: 70, notes: '' });

  const load = async () => {
    setLoading(true);
    try {
      const list = await base44.entities.LabPrediction.list('-created_date', 100);
      setPreds(list);
    } catch (e) {
      setPreds([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!form.match_label || !form.pick) return;
    try {
      await base44.entities.LabPrediction.create({ ...form, status: 'pending', sources: ['lab'], engine_version: '1.0.0' });
      setShowForm(false);
      setForm({ match_label: '', competition_name: '', market: 'Plus de 2,5 buts', pick: '', confidence: 70, notes: '' });
      load();
    } catch (e) {
      // ignore
    }
  };

  const validated = preds.filter((p) => p.status === 'validated').length;
  const notValidated = preds.filter((p) => p.status === 'not_validated').length;
  const rate = (validated + notValidated) > 0 ? (validated / (validated + notValidated) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <FlaskConical className="text-violet-400" size={24} />
        <div className="flex-1">
          <h1 className="text-2xl font-black tracking-tight">Laboratoire Rosca</h1>
          <p className="text-slate-400 text-sm mt-0.5">Espace privé ADMIN — prédictions expérimentales et analyse de performance.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-violet-500 text-slate-950 text-xs font-bold hover:bg-violet-400">
          <Plus size={14} /> Prédiction expérimentale
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-center">
          <div className="text-2xl font-black">{preds.length}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-wider">Expérimentales</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-center">
          <div className="text-2xl font-black text-emerald-400">{validated}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-wider">Validées</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-center">
          <div className="text-2xl font-black text-emerald-400">{rate.toFixed(0)}%</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-wider">Taux validation</div>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setShowForm(false)}>
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Nouvelle prédiction expérimentale</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400"><X size={18} /></button>
            </div>
            <input placeholder="Match (ex: Real Madrid - Barcelona)" value={form.match_label} onChange={(e) => setForm({ ...form, match_label: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-violet-500/50" />
            <input placeholder="Compétition" value={form.competition_name} onChange={(e) => setForm({ ...form, competition_name: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-violet-500/50" />
            <div className="grid grid-cols-2 gap-3">
              <select value={form.market} onChange={(e) => setForm({ ...form, market: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-violet-500/50">
                <option>Plus de 2,5 buts</option><option>Moins de 2,5 buts</option><option>Résultat</option><option>Double chance</option><option>Les deux équipes marquent</option>
              </select>
              <input placeholder="Sélection" value={form.pick} onChange={(e) => setForm({ ...form, pick: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-violet-500/50" />
            </div>
            <div>
              <label className="text-xs text-slate-400">Confiance: {form.confidence}%</label>
              <input type="range" min="1" max="100" value={form.confidence} onChange={(e) => setForm({ ...form, confidence: parseInt(e.target.value) })} className="w-full mt-1 accent-violet-500" />
            </div>
            <textarea placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-violet-500/50" rows={2} />
            <button onClick={create} className="w-full py-2.5 rounded-xl bg-violet-500 text-slate-950 font-bold text-sm hover:bg-violet-400">Créer</button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-16 text-slate-500 text-sm">Chargement...</div>
      ) : preds.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-10 text-center text-slate-400 text-sm">
          Aucune prédiction expérimentale. Créez-en une pour tester le moteur en privé.
        </div>
      ) : (
        <div className="space-y-2">
          {preds.map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">{p.match_label}</div>
                <div className="text-xs text-slate-500">{p.competition_name} · {p.market}: {p.pick}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-violet-300">{p.confidence}%</div>
                <div className={`text-[10px] uppercase font-bold ${p.status === 'validated' ? 'text-emerald-400' : p.status === 'not_validated' ? 'text-rose-400' : 'text-slate-500'}`}>{p.status}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}