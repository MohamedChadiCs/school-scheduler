import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle, RefreshCw, Users, Building2, BookOpen, Zap } from 'lucide-react';
import Spinner from '../components/ui/Spinner.jsx';
import api from '../utils/api.js';

const TYPE_CONFIG = {
  teacher_conflict:   { label: 'Teacher Conflict',    color: '#ef4444', icon: Users },
  group_conflict:     { label: 'Group Conflict',       color: '#f97316', icon: BookOpen },
  classroom_conflict: { label: 'Classroom Conflict',   color: '#f59e0b', icon: Building2 },
  capacity_exceeded:  { label: 'Capacity Exceeded',    color: '#ec4899', icon: Users },
  unmet_requirement:  { label: 'Unmet Requirement',    color: '#eab308', icon: Zap },
  no_teacher:         { label: 'No Teacher Available', color: '#ef4444', icon: Users },
};

export default function Conflicts() {
  const [timetables, setTimetables] = useState([]);
  const [activeTimetableId, setActiveTimetableId] = useState('');
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    api.get('/timetables').then(({ data }) => {
      setTimetables(data);
      if (data.length > 0) setActiveTimetableId(data[0].id);
    });
  }, []);

  const scan = async () => {
    if (!activeTimetableId) return;
    setLoading(true);
    const { data } = await api.get(`/schedule/conflicts?timetableId=${activeTimetableId}`);
    setConflicts(data);
    setScanned(true);
    setLoading(false);
  };

  useEffect(() => { if (activeTimetableId) scan(); }, [activeTimetableId]);

  const grouped = Object.entries(TYPE_CONFIG).map(([type, conf]) => ({
    type, conf, items: conflicts.filter(c => c.type === type),
  })).filter(g => g.items.length > 0);

  return (
    <div className="space-y-6 animate-slide-up px-4 py-5 md:px-7 md:py-7">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <AlertTriangle size={20} className="text-amber-400" /> Conflict Detection
          </h1>
          <p className="text-surface-900/40 dark:text-white/40 text-sm mt-1">
            {scanned ? `${conflicts.length} issue${conflicts.length !== 1 ? 's' : ''} detected` : 'Select a timetable to scan'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {timetables.length > 0 && (
            <select className="select" style={{ minWidth: 200 }} value={activeTimetableId} onChange={e => setActiveTimetableId(e.target.value)}>
              {timetables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          )}
          <button onClick={scan} className="btn-secondary">
            <RefreshCw size={14} /> Re-scan
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
        {Object.entries(TYPE_CONFIG).map(([type, { label, color }]) => {
          const n = conflicts.filter(c => c.type === type).length;
          return (
            <div key={type} className="card p-3" style={{ borderColor: n > 0 ? color + '40' : undefined, background: n > 0 ? color + '08' : undefined }}>
              <div className="text-xs mb-1" style={{ color: n > 0 ? color : 'rgba(255,255,255,0.3)' }}>{label}</div>
              <div className="text-2xl font-bold font-display" style={{ color: n > 0 ? color : 'rgba(255,255,255,0.15)' }}>{n}</div>
            </div>
          );
        })}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : !scanned ? (
        <div className="card p-12 text-center text-surface-900/25 dark:text-white/25 text-sm">Select a timetable above to scan for conflicts</div>
      ) : conflicts.length === 0 ? (
        <div className="card p-12 text-center border-brand-500/20 bg-brand-500/5">
          <CheckCircle size={40} className="mx-auto text-brand-400 mb-3 opacity-80" />
          <div className="text-base font-display font-bold text-brand-400 mb-1">No Conflicts!</div>
          <div className="text-xs text-surface-900/35 dark:text-white/35">All scheduling constraints satisfied for this timetable.</div>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(({ type, conf, items }) => {
            const Icon = conf.icon;
            return (
              <div key={type} className="card overflow-hidden p-0" style={{ borderColor: conf.color + '25' }}>
                <div className="px-4 py-3 border-b flex items-center gap-2" style={{ background: conf.color + '10', borderColor: conf.color + '20' }}>
                  <Icon size={14} style={{ color: conf.color }} />
                  <span className="text-sm font-bold" style={{ color: conf.color }}>{conf.label}</span>
                  <span className="ml-auto text-xs px-2 py-0.5 rounded-full font-bold" style={{ background: conf.color + '20', color: conf.color }}>
                    {items.length}
                  </span>
                </div>
                <div className="divide-y divide-white/5">
                  {items.map((c, i) => (
                    <div key={i} className="px-4 py-3 flex items-start gap-3 hover:bg-black/3 dark:bg-white/3 transition-colors">
                      <AlertTriangle size={13} style={{ color: conf.color, flexShrink: 0, marginTop: 2 }} />
                      <div className="flex-1">
                        <div className="text-sm text-surface-900/75 dark:text-white/75 font-medium">{c.message}</div>
                        {c.reason && (
                          <div className="text-xs text-amber-500/90 dark:text-amber-400/90 mt-1 flex gap-1">
                            <span className="font-bold shrink-0">Problem:</span>
                            <span>{c.reason}</span>
                          </div>
                        )}
                        {c.scheduled !== undefined && (
                          <div className="text-[10px] text-surface-900/40 dark:text-white/40 mt-1 font-mono uppercase tracking-wider">
                            Scheduled: {c.scheduled}h / Required: {c.needed}h
                          </div>
                        )}
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-lg shrink-0 font-medium" style={{ background: conf.color + '18', color: conf.color }}>
                        {['unmet_requirement','no_teacher'].includes(type) ? 'Warning' : 'Conflict'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
