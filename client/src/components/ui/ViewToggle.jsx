import { LayoutGrid, LayoutList, List } from 'lucide-react';

export default function ViewToggle({ viewMode, setViewMode }) {
  return (
    <div className="flex gap-1 bg-white/[0.03] p-1 rounded-xl border border-brand-500/15 backdrop-blur-sm shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]">
      <button 
        onClick={() => setViewMode('grid')} 
        title="Big Box (Large)"
        className={`p-1.5 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white/15 text-white shadow-sm' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
      >
        <LayoutGrid size={15} />
      </button>
      <button 
        onClick={() => setViewMode('compact')} 
        title="Medium Box"
        className={`p-1.5 rounded-lg transition-all ${viewMode === 'compact' ? 'bg-white/15 text-white shadow-sm' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
      >
        <LayoutList size={15} />
      </button>
      <button 
        onClick={() => setViewMode('list')} 
        title="Lined (List)"
        className={`p-1.5 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white/15 text-white shadow-sm' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
      >
        <List size={15} />
      </button>
    </div>
  );
}
