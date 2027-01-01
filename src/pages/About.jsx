import { Info, ShieldAlert, Database, Cpu, CheckCircle2 } from 'lucide-react';

export default function About() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Info className="text-emerald-400" size={24} />
        <div>
          <h1 className="text-2xl font-black tracking-tight">À propos de Rosca Prono 2</h1>
          <p className="text-slate-400 text-sm mt-0.5">Transparence, méthodologie et limites.</p>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
        <h2 className="font-bold text-lg mb-2">Le projet</h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          <span className="text-emerald-400 font-semibold">Rosca</span> est le créateur de Rosca Prono 2. L'application utilise des données réelles et des méthodes statistiques afin de produire des estimations sur les matchs de football. Elle compare objectivement plusieurs familles de marchés et refuse toute prédiction insuffisamment soutenue par les données.
        </p>
      </section>

      <section className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6">
        <div className="flex gap-3">
          <ShieldAlert className="text-amber-400 shrink-0" size={22} />
          <div>
            <h2 className="font-bold text-amber-200 mb-2">Avertissement</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Aucune prédiction n'est garantie à 100 %. Une estimation élevée reste une estimation.
            </p>
            <p className="text-sm text-slate-400 leading-relaxed mt-2">
              Une prédiction à 88 % peut échouer. Les résultats peuvent changer à cause de :
            </p>
            <ul className="text-sm text-slate-400 mt-2 space-y-1 list-disc list-inside">
              <li>blessures ;</li>
              <li>cartons rouges ;</li>
              <li>changements tactiques ;</li>
              <li>performances exceptionnelles ;</li>
              <li>événements imprévisibles.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
        <h2 className="font-bold text-lg mb-3">Comment lire la confiance</h2>
        <div className="space-y-2 text-sm text-slate-400">
          <p><span className="text-emerald-400 font-mono font-bold">88%</span> = estimation statistique, <span className="text-slate-200">pas garantie</span>.</p>
          <p>La confiance est calculée à partir des données disponibles (forme, historique, profil de compétition). Elle n'est jamais présentée comme « 100 % garanti » ou « certain ».</p>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
          <Database className="text-emerald-400 mb-2" size={20} />
          <h3 className="font-semibold text-sm mb-2">Transparence du moteur</h3>
          <ul className="text-xs text-slate-400 space-y-1">
            <li className="flex gap-2"><CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" /> Données utilisées</li>
            <li className="flex gap-2"><CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" /> Heure de mise à jour</li>
            <li className="flex gap-2"><CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" /> Qualité des données</li>
            <li className="flex gap-2"><CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" /> Confiance & condition originale</li>
            <li className="flex gap-2"><CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" /> Sources</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
          <Cpu className="text-rose-400 mb-2" size={20} />
          <h3 className="font-semibold text-sm mb-2">Non publié (sécurité)</h3>
          <ul className="text-xs text-slate-400 space-y-1">
            <li>· Prompts internes</li>
            <li>· Clés API & secrets</li>
            <li>· Poids exacts</li>
            <li>· Code sensible</li>
            <li>· Règles internes de sécurité</li>
          </ul>
        </div>
      </section>
    </div>
  );
}