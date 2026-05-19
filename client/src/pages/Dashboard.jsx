import { useEffect, useState } from 'react';
import { Users, Zap, BookOpen, Building2, Puzzle, Calendar, BookMarked, AlertTriangle, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import StatCard from '../components/ui/StatCard.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import api from '../utils/api.js';

const ALL_DAYS = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
const DAY_SHORT = ['Sat','Sun','Mon','Tue','Wed','Thu','Fri'];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>
  );

  const { stats, recentEntries = [], entriesByDay = [], topActivities = [] } = data || {};

  return (
    <div className="space-y-7 animate-slide-up px-4 py-5 md:px-7 md:py-7">
      <div>
        <h1 className="page-title">Dashboard</h1>
        <p className="text-surface-900/40 dark:text-white/40 mt-1 text-sm">Platform overview — everything at a glance.</p>
      </div>

      {/* Row 1 stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Teachers"   value={stats?.teachers   || 0} icon={Users}      color="brand"  />
        <StatCard label="Activities" value={stats?.activities || 0} icon={Zap}        color="purple" />
        <StatCard label="Groups"     value={stats?.groups     || 0} icon={BookOpen}   color="green"  />
        <StatCard label="Classrooms" value={stats?.classrooms || 0} icon={Building2}  color="amber"  />
      </div>

      {/* Row 2 stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active Rules"      value={stats?.activeRules      || 0} icon={Puzzle}      color="cyan"   />
        <StatCard label="Saved Timetables"  value={stats?.timetables       || 0} icon={BookMarked}  color="brand"  />
        <StatCard label="Total Sessions"    value={stats?.scheduleEntries  || 0} icon={Calendar}    color="green"  />
        <StatCard label="Conflicts"         value={stats?.conflicts        || 0} icon={AlertTriangle} color={stats?.conflicts > 0 ? 'red' : 'green'} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="section-title mb-5 flex items-center gap-2">
            <TrendingUp size={15} className="text-brand-400" /> Sessions Per Day
          </h2>
          {entriesByDay.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={entriesByDay} margin={{ top: 0, right: 0, bottom: 0, left: -25 }}>
                <XAxis dataKey="day" tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#fff', fontSize: 12 }} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                <Bar dataKey="count" fill="#4c6ef5" radius={[6,6,0,0]} name="Sessions" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[180px] text-surface-900/20 dark:text-white/20 text-xs">
              No schedule data — generate a schedule first
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="section-title mb-5 flex items-center gap-2">
            <Zap size={15} className="text-purple-400" /> Activity Distribution
          </h2>
          {topActivities.filter(a => a.name && a.count > 0).length > 0 ? (
            <div className="flex items-center gap-5">
              <ResponsiveContainer width="50%" height={160}>
                <PieChart>
                  <Pie data={topActivities.filter(a => a.name)} cx="50%" cy="50%" innerRadius={44} outerRadius={68} dataKey="count" paddingAngle={3}>
                    {topActivities.filter(a => a.name).map((a, i) => (
                      <Cell key={i} fill={a.color || '#6366f1'} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {topActivities.filter(a => a.name && a.count > 0).map((a, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ background: a.color }} />
                    <span className="text-surface-900/55 dark:text-white/55 flex-1 truncate">{a.name}</span>
                    <span className="text-surface-900 dark:text-white font-semibold font-mono">{a.count}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[160px] text-surface-900/20 dark:text-white/20 text-xs">
              Generate a schedule to see distribution
            </div>
          )}
        </div>
      </div>

      {/* Recent entries */}
      {recentEntries.length > 0 && (
        <div className="card p-5">
          <h2 className="section-title mb-4 flex items-center gap-2">
            <Calendar size={15} className="text-brand-400" /> Recent Sessions
          </h2>
          <div className="space-y-1.5">
            {recentEntries.map(e => (
              <div key={e.id} className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-black/4 dark:bg-white/4 transition-colors">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: (e.activity?.color||'#6366f1')+'22', border:`1px solid ${e.activity?.color||'#6366f1'}35` }}>
                  <div className="w-2 h-2 rounded-full" style={{ background: e.activity?.color||'#6366f1' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-surface-900 dark:text-white truncate">{e.activity?.name} — {e.group?.name}</div>
                  <div className="text-xs text-surface-900/35 dark:text-white/35 truncate">{e.teacher?.name} · {e.classroom?.name}</div>
                </div>
                <div className="text-xs text-surface-900/25 dark:text-white/25 font-mono shrink-0">{ALL_DAYS[e.dayOfWeek]?.slice(0,3)} {e.startTime}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
