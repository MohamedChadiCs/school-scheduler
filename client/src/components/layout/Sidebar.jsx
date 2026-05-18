import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';
import {
  LayoutDashboard, Users, Zap, BookOpen, Building2,
  Calendar, BookMarked, Settings, AlertTriangle, Play, LogOut, School, Puzzle, Sun, Moon
} from 'lucide-react';
import { useState, useEffect } from 'react';

const NAV = [
  { to: '/dashboard',         label: 'Dashboard',          icon: LayoutDashboard },
  { to: '/teachers',          label: 'Teachers',            icon: Users },
  { to: '/activities',        label: 'Activities',          icon: Zap },
  { to: '/groups',            label: 'Groups',              icon: BookOpen },
  { to: '/classrooms',        label: 'Classrooms',          icon: Building2 },
  null,
  { to: '/timetable',         label: 'Timetable',           icon: Calendar },
  { to: '/saved-timetables',  label: 'Saved Timetables',    icon: BookMarked },
  { to: '/schedule',          label: 'Schedule Generator',  icon: Play },
  { to: '/conflicts',         label: 'Conflicts',           icon: AlertTriangle },
  null,
  { to: '/rules',             label: 'Rule Builder',        icon: Puzzle, badge: 'LIVE' },
  { to: '/settings',          label: 'Settings',            icon: Settings },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const handleLogout = () => { logout(); navigate('/login'); };

  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('theme') !== 'light';
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  return (
    <aside className="fixed left-0 top-0 h-screen w-[240px] bg-surface-50/90 dark:bg-surface-950/90 border-r border-black/8 dark:border-white/8 flex flex-col z-50 backdrop-blur-xl">
      <div className="px-5 py-4 border-b border-black/8 dark:border-white/8">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center shrink-0">
            <School size={18} className="text-surface-900 dark:text-white" />
          </div>
          <div>
            <div className="font-display font-bold text-surface-900 dark:text-white text-base leading-tight">SchoolSync</div>
            <div className="text-surface-900/40 dark:text-white/40 text-xs">Admin Panel</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {NAV.map((item, i) => {
          if (!item) return <div key={i} className="my-2 border-t border-black/8 dark:border-white/8" />;
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group ${
                  isActive
                    ? 'bg-brand-600/20 text-brand-400 border border-brand-500/30'
                    : 'text-surface-900/50 dark:text-white/50 hover:text-surface-900 dark:text-white hover:bg-black/6 dark:bg-white/6 border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={15} className={isActive ? 'text-brand-400' : 'text-surface-900/40 dark:text-white/40 group-hover:text-surface-900/70 dark:text-white/70'} />
                  <span className="flex-1">{item.label}</span>
                  {item.badge && (
                    <span className="px-1.5 py-0.5 rounded-md bg-brand-600/30 text-brand-300 text-[9px] font-bold">{item.badge}</span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="px-3 py-3 border-t border-black/8 dark:border-white/8">
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-black/4 dark:bg-white/4">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-purple-500 flex items-center justify-center text-surface-900 dark:text-white text-xs font-bold shrink-0">
            {user?.name?.[0] || 'A'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-surface-900 dark:text-white truncate">{user?.name || 'Admin'}</div>
            <div className="text-[10px] text-surface-900/40 dark:text-white/40 truncate">{user?.email}</div>
          </div>
          <button onClick={() => setIsDark(!isDark)} className="text-surface-900/30 hover:text-surface-900 dark:text-white/30 dark:hover:text-white transition-colors p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 mr-0.5">
            {isDark ? <Sun size={13} /> : <Moon size={13} />}
          </button>
          <button onClick={handleLogout} className="text-surface-900/30 hover:text-red-400 dark:text-white/30 dark:hover:text-red-400 transition-colors p-1 rounded-lg hover:bg-red-500/10 dark:hover:bg-red-500/10">
            <LogOut size={13} />
          </button>
        </div>
      </div>
    </aside>
  );
}
