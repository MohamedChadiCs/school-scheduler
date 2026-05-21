import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import { useSidebarStore } from '../../store/sidebarStore.js';
import { Menu } from 'lucide-react';
import logo from '../../logo.jpg';

export default function Layout() {
  const { mode, open, setOpen } = useSidebarStore();

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setOpen(false);
      } else {
        const savedMode = localStorage.getItem('sidebarMode') || 'full';
        if (savedMode === 'hidden') {
          setOpen(false);
        } else {
          setOpen(true);
        }
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [setOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, setOpen]);

  const getPaddingClass = () => {
    // If not open, no padding
    if (!open) return 'pl-0';
    // If in icons only mode: 70px sidebar + 16px left margin + 16px content gap = 102px
    if (mode === 'icons') return 'lg:pl-[102px]';
    // If in full mode: 210px sidebar + 16px left margin + 16px content gap = 242px
    return 'lg:pl-[242px]';
  };

  return (
    <div className="flex min-h-screen bg-transparent overflow-x-hidden">
      {/* Backdrop overlay for mobile screen drawer */}
      {open && (
        <div 
          className="fixed inset-0 bg-black/60 sidebar-backdrop z-40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      
      <Sidebar />
      
      <div className={`flex-1 flex flex-col min-h-screen overflow-x-hidden min-w-0 content-push ${getPaddingClass()}`}>
        {/* Glass Header */}
        <header className="flex items-center h-14 px-4 md:px-7 border-b border-brand-500/10 bg-surface-950/15 backdrop-blur-md sticky top-0 z-30 justify-between select-none">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setOpen(!open)}
              className="p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all flex items-center justify-center gap-2 active:scale-95 shadow-sm"
              title={open ? "Hide Sidebar (Ctrl+B)" : "Show Sidebar (Ctrl+B)"}
            >
              <Menu size={15} />
              <span className="text-[9px] uppercase font-bold tracking-wider opacity-80">Sidebar</span>
            </button>
          </div>
          <div className="text-[10px] tracking-widest text-brand-400 font-bold font-display uppercase opacity-90 flex items-center gap-2">
            <img src={logo} alt="Logo" className="w-5 h-5 rounded-md border border-white/10 object-cover shrink-0" />
            Elite Academia
          </div>
        </header>

        <main className="flex-1 min-h-screen overflow-x-hidden min-w-0">
          <div className="animate-fade-in min-w-0">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
