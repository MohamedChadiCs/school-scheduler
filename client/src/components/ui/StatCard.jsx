export default function StatCard({ label, value, icon: Icon, color = 'brand', trend }) {
  const colors = {
    brand: { bg: 'bg-brand-500/15', text: 'text-brand-400', border: 'border-brand-500/20' },
    green: { bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/20' },
    purple: { bg: 'bg-purple-500/15', text: 'text-purple-400', border: 'border-purple-500/20' },
    amber: { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/20' },
    red: { bg: 'bg-red-500/15', text: 'text-red-400', border: 'border-red-500/20' },
    cyan: { bg: 'bg-cyan-500/15', text: 'text-cyan-400', border: 'border-cyan-500/20' },
  };
  const c = colors[color] || colors.brand;

  return (
    <div className="card p-5 hover:border-black/20 dark:border-white/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl ${c.bg} border ${c.border} flex items-center justify-center`}>
          <Icon size={18} className={c.text} />
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-medium ${trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <div className="font-display font-bold text-3xl text-surface-900 dark:text-white">{value}</div>
      <div className="text-surface-900/40 dark:text-white/40 text-sm mt-1">{label}</div>
    </div>
  );
}
