import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';
import {
  LayoutDashboard, Users, Zap, BookOpen, Building2,
  Calendar, BookMarked, Settings, AlertTriangle, Play, LogOut, School, Puzzle, FileText
} from 'lucide-react';

const NAV = [
  { to: '/dashboard',         label: 'Dashboard',          icon: LayoutDashboard },
  { to: '/courses',           label: 'Courses',             icon: BookOpen },
  { to: '/activities',        label: 'Activities',          icon: Zap },
  { to: '/teachers',          label: 'Teachers',            icon: Users },
  { to: '/groups',            label: 'Groups',              icon: BookOpen },
  { to: '/classrooms',        label: 'Classrooms',          icon: Building2 },
  { to: '/timetable',         label: 'Timetable',           icon: Calendar },
  null,
  { to: '/rules',             label: 'Rule Builder',        icon: Puzzle, badge: 'LIVE' },
  { to: '/schedule',          label: 'Schedule Generator',  icon: Play },
  { to: '/conflicts',         label: 'Conflicts',           icon: AlertTriangle },
  null,
  { to: '/saved-timetables',  label: 'Saved Timetables',    icon: BookMarked },
  { to: '/reports',           label: 'Teacher Reports',      icon: FileText },
  { to: '/settings',          label: 'Settings',             icon: Settings },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside className="fixed left-0 top-0 h-screen w-[240px] bg-surface-950/40 border-r border-brand-500/20 flex flex-col z-50 backdrop-blur-2xl">
      <div className="px-5 py-4 border-b border-brand-500/20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center shrink-0">
            <School size={18} className="text-white" />
          </div>
          <div>
            <div className="font-display font-bold text-white text-base leading-tight">SchoolSync</div>
            <div className="text-white/40 text-xs">Admin Panel</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {NAV.map((item, i) => {
          if (!item) return <div key={i} className="my-2 border-t border-brand-500/20" />;
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group ${
                  isActive
                    ? 'bg-brand-600/20 text-brand-400 border border-brand-500/30'
                    : 'text-white/50 hover:text-white hover:bg-white/6 border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={15} className={isActive ? 'text-brand-400' : 'text-white/40 group-hover:text-white/70'} />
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

      <div className="px-3 py-3 border-t border-brand-500/20">
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/4">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-400 to-brand-700 flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-inner shadow-white/20">
            {user?.name?.[0] || 'A'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-white truncate">{user?.name || 'Admin'}</div>
            <div className="text-[10px] text-white/40 truncate">{user?.email}</div>
          </div>
          <button onClick={handleLogout} className="text-white/30 hover:text-red-400 transition-colors p-1 rounded-lg hover:bg-red-500/10">
            <LogOut size={13} />
          </button>
        </div>
      </div>
    </aside>
  );
}
