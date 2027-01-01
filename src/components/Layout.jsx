import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import {
  Home, Trophy, Radio, Radar, Wand2, Ticket, BarChart3, UserCircle,
  Info, Shield, FlaskConical, Menu, X, LogOut, Bell
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Accueil', icon: Home, end: true },
  { to: '/matchs', label: 'Matchs', icon: Trophy },
  { to: '/live', label: 'En direct', icon: Radio },
  { to: '/surveille', label: 'ROSCA SURVEILLE', icon: Radar },
  { to: '/generateur', label: 'Générateur', icon: Wand2 },
  { to: '/coupons', label: 'Coupons', icon: Ticket },
  { to: '/performances', label: 'Performances', icon: BarChart3 },
  { to: '/mon-espace', label: 'Mon espace', icon: UserCircle },
  { to: '/a-propos', label: 'À propos', icon: Info },
];

const adminItems = [
  { to: '/administration', label: 'Administration', icon: Shield },
  { to: '/laboratoire', label: 'Laboratoire Rosca', icon: FlaskConical },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const NavList = ({ onNavigate }) => (
    <nav className="flex flex-col gap-1">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
              isActive
                ? 'bg-emerald-500/15 text-emerald-300 shadow-[inset_0_0_0_1px] shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
            }`
          }
        >
          <item.icon size={18} />
          {item.label}
        </NavLink>
      ))}
      {isAdmin && (
        <>
          <div className="mt-4 mb-1 px-4 text-[10px] uppercase tracking-widest text-slate-600 font-semibold">Espace Admin</div>
          {adminItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-amber-500/15 text-amber-300'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`
              }
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </>
      )}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-slate-800/80 bg-slate-900/40 backdrop-blur-xl p-4">
        <div className="flex items-center gap-2 px-2 py-4">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center font-black text-slate-950 text-lg">R</div>
          <div>
            <div className="font-bold tracking-tight leading-none">ROSCA PRONO</div>
            <div className="text-[10px] text-emerald-400 font-semibold tracking-widest">2 · ANALYSE</div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto mt-2">
          <NavList />
        </div>
        <div className="border-t border-slate-800 pt-3 mt-3">
          <div className="px-3 text-xs text-slate-500 mb-1">{user?.email || 'Utilisateur'}</div>
          <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-400 hover:text-rose-300 transition-colors">
            <LogOut size={16} /> Déconnexion
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between px-4 h-14 border-b border-slate-800 bg-slate-950/90 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center font-black text-slate-950">R</div>
          <span className="font-bold tracking-tight">ROSCA PRONO 2</span>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-2 text-slate-400 hover:text-slate-100"><Bell size={18} /></button>
          <button onClick={() => setOpen(true)} className="p-2 text-slate-200"><Menu size={20} /></button>
        </div>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[80%] bg-slate-900 border-r border-slate-800 p-4 flex flex-col animate-[slideIn_0.2s_ease-out]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center font-black text-slate-950">R</div>
                <span className="font-bold">ROSCA PRONO 2</span>
              </div>
              <button onClick={() => setOpen(false)} className="p-2 text-slate-400"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavList onNavigate={() => setOpen(false)} />
            </div>
            <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-3 text-sm text-slate-400 hover:text-rose-300 mt-2 border-t border-slate-800 pt-3">
              <LogOut size={16} /> Déconnexion
            </button>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="lg:pl-64 min-h-screen">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <Outlet />
        </div>
      </main>

      <style>{`@keyframes slideIn{from{transform:translateX(-100%)}to{transform:translateX(0)}}`}</style>
    </div>
  );
}