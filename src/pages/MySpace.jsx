import { Link } from 'react-router-dom';
import { UserCircle, Settings, Bell, Lock, Trophy, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function MySpace() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <UserCircle className="text-emerald-400" size={24} />
        <div>
          <h1 className="text-2xl font-black tracking-tight">Mon espace</h1>
          <p className="text-slate-400 text-sm mt-0.5">Compte, préférences et paramètres.</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center font-black text-xl text-slate-950">
          {(user?.full_name?.[0] || user?.email?.[0] || 'U').toUpperCase()}
        </div>
        <div>
          <div className="font-bold">{user?.full_name || user?.email || 'Utilisateur'}</div>
          <div className="text-xs text-slate-500">{user?.email}</div>
          <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${isAdmin ? 'bg-amber-500/15 text-amber-300' : 'bg-slate-800 text-slate-400'}`}>{isAdmin ? 'Admin' : 'User'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <SettingCard icon={Bell} title="Notifications" desc="Activer/désactiver les alertes" />
        <SettingCard icon={Trophy} title="Compétitions préférées" desc="Choisir vos championnats" />
        <SettingCard icon={Settings} title="Marchés préférés" desc="Filtrer les marchés affichés" />
        <SettingCard icon={Lock} title="Sécurité & mot de passe" desc="Changer le mot de passe" />
      </div>

      <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-5">
        <h3 className="font-semibold text-violet-200 text-sm">Fonction Premium — bientôt disponible</h3>
        <p className="text-xs text-slate-400 mt-1">Les paiements ne sont pas encore activés. Aucun faux paiement n'est créé. Mobile Money et autres moyens seront ajoutés ultérieurement avec vérification serveur.</p>
      </div>

      <button onClick={handleLogout} className="w-full py-3 rounded-xl border border-slate-800 text-slate-400 hover:text-rose-300 hover:border-rose-500/30 transition-colors flex items-center justify-center gap-2 text-sm font-semibold">
        <LogOut size={16} /> Déconnexion
      </button>
    </div>
  );
}

function SettingCard({ icon: Icon, title, desc }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 flex items-center gap-3 hover:border-slate-700 transition-colors cursor-pointer">
      <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-emerald-400"><Icon size={18} /></div>
      <div>
        <div className="font-semibold text-sm">{title}</div>
        <div className="text-xs text-slate-500">{desc}</div>
      </div>
    </div>
  );
}