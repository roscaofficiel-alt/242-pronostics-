import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, BarChart3, Bell, ChevronRight, CircleUserRound, ClipboardList, Home, Menu, Radar, Radio, ShieldCheck, Ticket, Trophy, WandSparkles, X } from 'lucide-react';

const sections = [
  { id: 'accueil', label: 'Accueil', icon: Home },
  { id: 'matchs', label: 'Matchs', icon: Trophy },
  { id: 'direct', label: 'En direct', icon: Radio },
  { id: 'surveille', label: 'ROSCA SURVEILLE', icon: Radar },
  { id: 'generateur', label: 'Générateur', icon: WandSparkles },
  { id: 'coupons', label: 'Coupons', icon: Ticket },
  { id: 'performances', label: 'Performances', icon: BarChart3 },
];

const demoMatches = [
  { home: 'Équipe A', away: 'Équipe B', comp: 'Exemple de championnat', time: 'À venir' },
  { home: 'Équipe C', away: 'Équipe D', comp: 'Exemple de championnat', time: 'À venir' },
  { home: 'Équipe E', away: 'Équipe F', comp: 'Exemple de championnat', time: 'À venir' },
];

function Tag({ children }) { return <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-red-300">{children}</span>; }
function Panel({ title, children, action }) { return <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-bold text-slate-100">{title}</h2>{action}</div>{children}</section>; }

export default function Preview() {
  const [active, setActive] = useState('accueil');
  const [menuOpen, setMenuOpen] = useState(false);
  const current = sections.find(s => s.id === active) || sections[0];
  const go = id => { setActive(id); setMenuOpen(false); };
  return <div className="min-h-screen bg-[#080a0f] text-slate-100">
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#080a0f]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-red-800 text-lg font-black text-white shadow-lg shadow-red-950/40">242</div><div><div className="font-black tracking-tight">242 PRONOSTICS</div><div className="text-[9px] font-bold tracking-[.22em] text-red-400">FOOTBALL · ANALYSE</div></div></div>
        <div className="hidden items-center gap-3 sm:flex"><Tag>Mode aperçu</Tag><Link to="/login" className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-500">Se connecter</Link></div>
        <button onClick={() => setMenuOpen(v => !v)} className="rounded-lg p-2 text-slate-300 sm:hidden" aria-label="Ouvrir le menu">{menuOpen ? <X/> : <Menu/>}</button>
      </div>
      {menuOpen && <div className="border-t border-slate-800 bg-slate-950 p-3 sm:hidden">{sections.map(s => <button key={s.id} onClick={() => go(s.id)} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-slate-300 hover:bg-slate-800"><s.icon size={17}/>{s.label}</button>)}<Link to="/login" className="mt-2 block rounded-lg bg-red-600 px-3 py-3 text-center text-sm font-bold">Se connecter / créer un compte</Link></div>}
    </header>
    <div className="mx-auto flex max-w-7xl">
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col border-r border-slate-800/80 bg-slate-950/40 p-4 lg:flex">
        <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-slate-600">Navigation</div>
        <nav className="space-y-1">{sections.map(s => <button key={s.id} onClick={() => go(s.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${active === s.id ? 'bg-red-500/15 text-red-300 ring-1 ring-red-500/20' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}><s.icon size={18}/>{s.label}</button>)}</nav>
        <div className="mt-auto rounded-xl border border-slate-800 bg-slate-900/70 p-3"><div className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-300"><ShieldCheck size={15} className="text-emerald-400"/>Espace sécurisé</div><p className="text-xs leading-relaxed text-slate-500">La connexion sera demandée pour enregistrer vos coupons et accéder à votre espace personnel.</p></div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><div className="mb-1 text-xs text-slate-500">242 Pronostics / Aperçu</div><h1 className="text-2xl font-black sm:text-3xl">{current.label}</h1></div><Tag>Interface de démonstration</Tag></div>
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">{sections.map(s => <button key={s.id} onClick={() => go(s.id)} className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold ${active === s.id ? 'border-red-500/40 bg-red-500/10 text-red-300' : 'border-slate-800 bg-slate-900 text-slate-400'}`}>{s.label}</button>)}</div>
        {active === 'accueil' && <><section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-red-950/40 p-6 sm:p-9"><div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-red-600/10 blur-3xl"/><div className="relative max-w-2xl"><Tag>Analyse football · Version 2</Tag><h2 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">Comprendre les matchs.<br/><span className="text-red-400">Décider avec les données.</span></h2><p className="mt-3 text-sm leading-relaxed text-slate-400">Une interface conçue pour analyser les rencontres, explorer les marchés et construire des coupons avec méthode et transparence.</p><button onClick={() => go('surveille')} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold shadow-lg shadow-red-950/40 hover:bg-red-500">Découvrir l'analyse <ChevronRight size={16}/></button></div></section><div className="mt-5 grid gap-3 sm:grid-cols-3">{[['Matchs suivis','—',Trophy],['Analyses disponibles','—',Activity],['Coupons enregistrés','—',Ticket]].map(([label,value,Icon])=><div key={label} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4"><Icon className="mb-3 text-red-400" size={20}/><div className="text-2xl font-black">{value}</div><div className="text-xs text-slate-500">{label}</div></div>)}</div><div className="mt-5 grid gap-4 md:grid-cols-2"><Panel title="ROSCA SURVEILLE"><p className="text-sm text-slate-400">Repérage de rencontres présentant des indicateurs statistiques intéressants.</p><button onClick={() => go('surveille')} className="mt-4 text-sm font-bold text-red-300">Explorer <span aria-hidden>→</span></button></Panel><Panel title="Générateur de coupons"><p className="text-sm text-slate-400">Choix des marchés, seuil de confiance et nombre de sélections souhaité.</p><button onClick={() => go('generateur')} className="mt-4 text-sm font-bold text-red-300">Voir le générateur →</button></Panel></div></>}
        {active === 'matchs' && <Panel title="Rencontres à analyser"><p className="mb-4 text-xs text-amber-300">Exemples d'affichage uniquement — aucun match réel n'est chargé dans cet aperçu.</p><div className="space-y-3">{demoMatches.map(m=><div key={m.home} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4"><div><div className="text-xs text-slate-500">{m.comp}</div><div className="mt-1 font-bold">{m.home} <span className="px-1 text-slate-600">vs</span> {m.away}</div></div><span className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-400">{m.time}</span></div>)}</div></Panel>}
        {active === 'direct' && <Panel title="Centre des matchs en direct"><div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center"><Radio className="mx-auto mb-3 text-red-400" size={28}/><p className="font-bold">Suivi en direct</p><p className="mt-2 text-sm text-slate-500">Les scores, minutes et événements seront affichés lorsque la source de données sera connectée.</p><Tag>Source à connecter</Tag></div></Panel>}
        {active === 'surveille' && <Panel title="Détection statistique"><p className="mb-4 text-sm text-slate-400">Le module compare les rencontres et les marchés disponibles, puis écarte les sélections insuffisamment documentées.</p><div className="grid gap-3 sm:grid-cols-2">{['Forme récente et dynamique','Statistiques domicile / extérieur','Buts marqués et encaissés','Confrontations directes','Corners et tirs si disponibles','Qualité et fraîcheur des données'].map(x=><div key={x} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-sm text-slate-300"><span className="mr-2 text-red-400">✓</span>{x}</div>)}</div><p className="mt-4 text-xs text-slate-500">Aucune sélection ni probabilité réelle n'est affichée tant que les données vérifiées ne sont pas disponibles.</p></Panel>}
        {active === 'generateur' && <Panel title="Construire un coupon"><p className="mb-4 text-sm text-slate-400">Voici les réglages prévus pour composer un coupon personnalisé.</p><div className="grid gap-3 sm:grid-cols-2">{[['Nombre de matchs','1 à 10 sélections'],['Cote visée','Votre objectif'],['Confiance minimale','Seuil choisi'],['Marchés autorisés','Buts · résultat · corners']].map(([a,b])=><div key={a} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"><div className="text-xs text-slate-500">{a}</div><div className="mt-1 font-bold">{b}</div></div>)}</div><div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-200">Le système ne baisse pas votre seuil et ne complète pas un coupon avec des choix forcés.</div></Panel>}
        {active === 'coupons' && <Panel title="Coupons et sélections"><div className="grid gap-3 sm:grid-cols-3">{['Quotidiens','Hebdomadaires','Mensuels'].map(x=><div key={x} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"><Ticket className="mb-3 text-red-400"/><div className="font-bold">{x}</div><div className="mt-1 text-xs text-slate-500">Aucun coupon réel publié</div></div>)}</div></Panel>}
        {active === 'performances' && <Panel title="Suivi des performances"><p className="mb-4 text-sm text-slate-400">Les statistiques seront calculées à partir des prédictions archivées et de leurs résultats réels.</p><div className="grid gap-3 sm:grid-cols-3">{[['Prédictions','—'],['Validées','—'],['Taux de réussite','—']].map(([a,b])=><div key={a} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"><div className="text-2xl font-black">{b}</div><div className="text-xs text-slate-500">{a}</div></div>)}</div></Panel>}
        <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-4 sm:flex-row sm:items-center"><div><div className="font-bold">Prêt à accéder à toutes les fonctionnalités ?</div><p className="mt-1 text-xs text-slate-500">Créez un compte ou connectez-vous pour utiliser votre espace personnel.</p></div><Link to="/login" className="shrink-0 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-500">Connexion / Inscription</Link></div>
        <p className="mt-5 text-center text-[10px] leading-relaxed text-slate-600">APERÇU PUBLIC · CONTENU DE DÉMONSTRATION · LES DONNÉES AFFICHÉES ICI NE SONT PAS DES PRONOSTICS RÉELS</p>
      </main>
    </div>
  </div>;
}
