import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, children, size = 'md' }) {
  useEffect(() => {
    const handler = (e) => e.key === 'Escape' && onClose();
    if (open) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  const sizeClass = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-surface-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full ${sizeClass} bg-surface-950/80 backdrop-blur-3xl border border-brand-500/20 rounded-2xl shadow-[0_0_40px_rgba(245,158,11,0.05)] animate-scale-in`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-brand-500/10">
          <h2 className="font-display font-semibold text-surface-900 dark:text-white text-lg">{title}</h2>
          <button onClick={onClose} className="text-surface-900/40 dark:text-white/40 hover:text-surface-900 dark:text-white p-1.5 rounded-lg hover:bg-black/8 dark:bg-white/8 transition-all">
            <X size={18} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
