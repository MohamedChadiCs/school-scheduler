import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';
import { useSidebarStore } from '../../store/sidebarStore.js';
import {
  LayoutDashboard, Users, GraduationCap, Activity, Shapes, DoorOpen,
  CalendarDays, Sliders, Wand2, ShieldAlert, History, Send, FileBarChart, Settings2, LogOut, X,
  ChevronLeft, ChevronRight
} from 'lucide-react';
import logo from '../../logo.jpg';

const NAV = [
  { to: '/dashboard',         label: 'Dashboard',          icon: LayoutDashboard },
  { to: '/courses',           label: 'Courses',             icon: GraduationCap },
  { to: '/activities',        label: 'Activities',          icon: Activity },
  { to: '/teachers',          label: 'Teachers',            icon: Users },
  { to: '/groups',            label: 'Groups',              icon: Shapes },
  { to: '/classrooms',        label: 'Classrooms',          icon: DoorOpen },
  { to: '/timetable',         label: 'Timetable',           icon: CalendarDays },
  null,
  { to: '/rules',             label: 'Rule Builder',        icon: Sliders, badge: 'LIVE' },
  { to: '/schedule',          label: 'Schedule Generator',  icon: Wand2 },
  { to: '/conflicts',         label: 'Conflicts',           icon: ShieldAlert },
  null,
  { to: '/saved-timetables',  label: 'Saved Timetables',    icon: History },
  { to: '/email-forwarding',  label: 'Email Forwarding',    icon: Send },
  { to: '/reports',           label: 'Teacher Reports',      icon: FileBarChart },
  { to: '/settings',          label: 'Settings',             icon: Settings2 },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const { mode, setMode, open, setOpen } = useSidebarStore();
  const navigate = useNavigate();
  const handleLogout = () => { logout(); navigate('/login'); };

  const widthClass = mode === 'icons' ? 'w-[70px]' : 'w-[210px]';
  const translateClass = open ? 'translate-x-0' : '-translate-x-[calc(100%+24px)]';

  return (
    <aside className={`fixed left-4 top-4 bottom-4 ${widthClass} bg-surface-950/70 border border-brand-500/15 flex flex-col z-50 backdrop-blur-2xl sidebar-transition shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] rounded-2xl ${translateClass} ${!open ? 'sidebar-closed' : ''}`}>

      {/* Header */}
      <div className={`border-b border-brand-500/10 flex items-center shrink-0 transition-all duration-300 overflow-hidden ${
        mode === 'icons' ? 'p-3 justify-center' : 'p-4 justify-between'
      }`}>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => mode === 'icons' && setMode('full')}
            className={`flex items-center justify-center shrink-0 transition-all overflow-hidden ${
              mode === 'icons' 
                ? 'w-12 h-12 rounded-xl hover:scale-105 active:scale-95 cursor-pointer shadow-[0_0_12px_rgba(245,158,11,0.25)]' 
                : 'w-9 h-9 rounded-lg cursor-default'
            }`}
            title={mode === 'icons' ? "Expand Sidebar" : ""}
          >
            <img 
              src={logo} 
              alt="Logo" 
              className="w-full h-full object-cover transition-all" 
            />
          </button>
          
          <div className={`nav-label ${mode === 'icons' ? 'nav-label-hidden' : 'nav-label-visible'}`}>
            <div className="flex flex-col justify-center">
              <div className="font-display font-bold text-white text-[13px] leading-tight whitespace-nowrap">Elite Academia</div>
              <div className="text-white/40 text-[10px] whitespace-nowrap">Admin Panel</div>
            </div>
          </div>
        </div>

        <div className={`flex items-center gap-1 shrink-0 nav-label ${mode === 'icons' ? 'nav-label-hidden' : 'nav-label-visible'}`}>
          <button 
            onClick={() => setMode('icons')}
            className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition-all border border-transparent hover:border-white/5"
            title="Collapse to Icons"
          >
            <ChevronLeft size={14} />
          </button>
          <button 
            onClick={() => setOpen(false)}
            className="lg:hidden p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition-all border border-transparent hover:border-white/5"
            title="Close Sidebar"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Nav list */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5 select-none">
        {NAV.map((item, i) => {
          if (!item) return <div key={i} className="my-2 border-t border-brand-500/10" />;
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              onClick={() => {
                if (window.innerWidth < 1024) setOpen(false);
              }}
              className={({ isActive }) =>
                `flex items-center rounded-xl text-xs font-semibold sidebar-nav-item group relative nav-stagger ${
                  mode === 'icons' 
                    ? 'justify-center w-10 h-10 p-0 mx-auto' 
                    : 'gap-3 px-3 py-2'
                } ${
                  isActive
                    ? 'bg-brand-600/20 text-brand-400 border border-brand-500/25 nav-active-glow'
                    : 'text-white/50 hover:text-white hover:bg-white/5 border border-transparent'
                }`
              }
              style={{ animationDelay: `${i * 30}ms` }}
            >
              {({ isActive }) => (
                <>
                  <Icon size={15} className={isActive ? 'text-brand-400' : 'text-white/40 group-hover:text-white/70'} />
                  <span className={`nav-label ${mode === 'icons' ? 'nav-label-hidden' : 'nav-label-visible flex-1 truncate'}`}>
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className={`px-1.5 py-0.5 rounded-md bg-brand-600/30 text-brand-300 text-[9px] font-bold shrink-0 nav-label ${mode === 'icons' ? 'nav-label-hidden' : 'nav-label-visible'}`}>
                      {item.badge}
                    </span>
                  )}
                  {mode === 'icons' && item.badge && (
                    <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-brand-500 ring-1 ring-surface-950 shrink-0" />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer / Profile */}
      <div className={`border-t border-brand-500/10 shrink-0 sidebar-footer transition-all duration-300 flex ${
        mode === 'icons' ? 'py-3 flex-col items-center gap-2' : 'px-2 py-3 items-center gap-2 bg-white/[0.01]'
      }`}>
        <div className={`rounded-lg bg-gradient-to-br from-brand-400 to-brand-700 flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-inner shadow-white/20 transition-all ${
          mode === 'icons' ? 'w-8 h-8 cursor-default' : 'w-7 h-7 ml-2'
        }`}
        title={`${user?.name || 'Admin'} (${user?.email || ''})`}
        >
          {user?.name?.[0] || 'A'}
        </div>

        <div className={`nav-label flex-1 ${mode === 'icons' ? 'nav-label-hidden' : 'nav-label-visible'}`}>
          <div className="flex flex-col min-w-0">
            <div className="text-xs font-semibold text-white truncate">{user?.name || 'Admin'}</div>
            <div className="text-[9px] text-white/40 truncate">{user?.email}</div>
          </div>
        </div>

        <button 
          onClick={handleLogout} 
          className={`text-white/30 hover:text-red-400 transition-all rounded-xl hover:bg-red-500/10 btn-press shrink-0 flex items-center justify-center ${
            mode === 'icons' ? 'p-2 w-8 h-8' : 'p-1.5 w-7 h-7 mr-2'
          }`}
          title="Logout"
        >
          <LogOut size={14} />
        </button>
      </div>
    </aside>
  );
}
