import { Link } from 'react-router-dom';
import { Radar, Wand2, Ticket, Radio, ShieldAlert, TrendingUp } from 'lucide-react';

export default function Home() {
  const cards = [
    { to: '/surveille', title: 'ROSCA SURVEILLE', desc: 'Conditions statistiques intéressantes détectées automatiquement.', icon: Radar, accent: 'from-red-500/20 to-red-700/10', iconColor: 'text-red-300' },
    { to: '/generateur', title: 'Générateur de coupons', desc: 'Construisez des coupons selon votre cote cible et confiance minimale.', icon: Wand2, accent: 'from-violet-400/20 to-indigo-600/10', iconColor: 'text-violet-300' },
    { to: '/coupons', title: 'Coupons quotidiens', desc: 'Sélections quotidiennes, hebdomadaires et mensuelles.', icon: Ticket, accent: 'from-amber-400/20 to-orange-600/10', iconColor: 'text-amber-300' },
    { to: '/live', title: 'Matchs en direct', desc: 'Suivi live avec score, minute et événements (selon source).', icon: Radio, accent: 'from-rose-400/20 to-pink-600/10', iconColor: 'text-rose-300' },
  ];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 p-8 sm:p-10">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-300 text-xs font-semibold mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> Moteur statistique v1.0 · Sources à connecter
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
            Analyse & prédiction football<br /><span className="text-red-400">propulsée par la donnée.</span>
          </h1>
          <p className="text-slate-400 mt-3 max-w-xl text-sm sm:text-base">
            242 Pronostics analyse les matchs à partir de données disponibles, compare les marchés et écarte les sélections qui ne sont pas suffisamment étayées. Aucune statistique ni prédiction ne doit être inventée.
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link to="/surveille" className="px-5 py-2.5 rounded-xl bg-red-600 text-white font-semibold text-sm hover:bg-red-500 transition-colors">Lancer l'analyse</Link>
            <Link to="/a-propos" className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-200 font-semibold text-sm hover:bg-slate-800 transition-colors">En savoir plus</Link>
          </div>
        </div>
      </section>

      {/* Quick cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {cards.map((c) => (
          <Link key={c.to} to={c.to} className={`group rounded-2xl border border-slate-800 bg-gradient-to-br ${c.accent} p-5 hover:border-slate-700 transition-all`}>
            <div className="flex items-start gap-4">
              <div className={`w-11 h-11 rounded-xl bg-slate-900/60 flex items-center justify-center ${c.iconColor}`}>
                <c.icon size={20} />
              </div>
              <div>
                <h3 className="font-bold text-slate-100">{c.title}</h3>
                <p className="text-sm text-slate-400 mt-1">{c.desc}</p>
              </div>
            </div>
          </Link>
        ))}
      </section>

      {/* Transparency banner */}
      <section className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5 flex gap-4">
        <ShieldAlert className="text-amber-400 shrink-0" size={22} />
        <div>
          <h3 className="font-semibold text-amber-200 text-sm">Transparence</h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Aucune prédiction n'est garantie à 100 %. Une confiance de 88 % reste une estimation statistique, pas une certitude. Les résultats peuvent changer à cause de blessures, cartons rouges, changements tactiques ou événements imprévisibles.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-center">
          <TrendingUp className="mx-auto text-red-400 mb-2" size={20} />
          <div className="text-2xl font-black">0</div>
          <div className="text-[11px] text-slate-500 uppercase tracking-wider">Prédictions validées</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-center">
          <Radar className="mx-auto text-violet-400 mb-2" size={20} />
          <div className="text-2xl font-black">0</div>
          <div className="text-[11px] text-slate-500 uppercase tracking-wider">Sources actives</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-center">
          <Ticket className="mx-auto text-amber-400 mb-2" size={20} />
          <div className="text-2xl font-black">0</div>
          <div className="text-[11px] text-slate-500 uppercase tracking-wider">Coupons générés</div>
        </div>
      </section>
    </div>
  );
}