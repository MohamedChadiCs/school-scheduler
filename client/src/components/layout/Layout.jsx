import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import { useSidebarStore } from '../../store/sidebarStore.js';
import { Menu } from 'lucide-react';

export default function Layout() {
  const { open, toggle, setOpen } = useSidebarStore();

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setOpen(false);
      } else {
        setOpen(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [setOpen]);

  return (
    <div className="flex min-h-screen bg-transparent overflow-x-hidden">
      {/* Backdrop overlay for mobile screen drawer */}
      {open && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-all duration-300"
          onClick={() => setOpen(false)}
        />
      )}
      
      <Sidebar />
      
      <div className={`flex-1 flex flex-col min-h-screen overflow-x-hidden min-w-0 transition-all duration-300 ease-in-out ${
        open ? 'lg:pl-[272px]' : 'pl-0'
      }`}>
        {/* Glass Header */}
        <header className="flex items-center h-14 px-4 md:px-7 border-b border-brand-500/10 bg-surface-950/15 backdrop-blur-md sticky top-0 z-30 justify-between select-none">
          <div className="flex items-center gap-3">
            {/* The toggle button is now inside the floating sidebar */}
          </div>
          <div className="text-[10px] tracking-widest text-brand-400 font-bold font-display uppercase opacity-80 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse-slow"></span>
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
