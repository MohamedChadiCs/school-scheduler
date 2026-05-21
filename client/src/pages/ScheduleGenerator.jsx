import { useEffect, useState } from 'react';
import { Play, Trash2, CheckCircle, AlertTriangle, Plus } from 'lucide-react';
import Spinner from '../components/ui/Spinner.jsx';
import api from '../utils/api.js';

const ALL_DAYS = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
const DAY_SHORT = ['Sat','Sun','Mon','Tue','Wed','Thu','Fri'];
const TIME_SLOTS = ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00'];

export default function ScheduleGenerator() {
  const [timetables, setTimetables] = useState([]);
  const [activeTimetableId, setActiveTimetableId] = useState('');
  const [entries, setEntries] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activities, setActivities] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [maximizeVariance, setMaximizeVariance] = useState(false);
  const [variateTeacher, setVariateTeacher] = useState(false);

  const loadStatic = async () => {
    const [tt, g, a] = await Promise.all([
      api.get('/timetables'), api.get('/groups'), api.get('/activities'),
    ]);
    setTimetables(tt.data); setGroups(g.data); setActivities(a.data);
    if (tt.data.length > 0) setActiveTimetableId(tt.data[0].id);
  };

  const loadEntries = async (ttId) => {
    if (!ttId) return;
    setLoading(true);
    const { data } = await api.get(`/schedule?timetableId=${ttId}`);
    setEntries(data);
    setLoading(false);
  };

  useEffect(() => { loadStatic(); }, []);
  useEffect(() => { loadEntries(activeTimetableId); }, [activeTimetableId]);

  const createAndSelect = async () => {
    const name = prompt('New timetable name:');
    if (!name) return;
    const { data } = await api.post('/timetables', { name });
    setTimetables(prev => [data, ...prev]);
    setActiveTimetableId(data.id);
  };

  const generate = async () => {
    if (!activeTimetableId) { alert('Select or create a timetable first'); return; }
    setGenerating(true); setResult(null);
    try {
      const { data } = await api.post('/schedule/generate', {
        timetableId: activeTimetableId,
        maximizeVariance,
        variateTeacher,
      });
      setResult(data);
      await loadEntries(activeTimetableId);
    } catch (e) {
      setResult({ error: e.response?.data?.error || 'Generation failed' });
    } finally { setGenerating(false); }
  };

  const clear = async () => {
    if (!confirm('Clear all sessions for this timetable?')) return;
    await api.delete(`/schedule/timetable/${activeTimetableId}`);
    setEntries([]); setResult(null);
  };

  const handleIgnoreConflict = (index) => {
    setResult(prev => {
      if (!prev) return prev;
      const newConflicts = [...prev.conflicts];
      newConflicts.splice(index, 1);
      return { ...prev, conflicts: newConflicts, stats: { ...prev.stats, conflicts: Math.max(0, prev.stats.conflicts - 1) } };
    });
  };

  const byGroup = groups.map(g => {
    const ge = entries.filter(e => e.groupId === g.id);
    const parseAllowedDays = val => {
      if (Array.isArray(val)) return val;
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val);
          if (Array.isArray(parsed)) return parsed;
        } catch {
          if (val.includes(',')) {
            return val.split(',').map(Number);
          }
        }
      }
      return [2,3,4,5,6];
    };
    const reqs = (g.weeklyRequirements || []).map(r => {
      const a = activities.find(x => x.id === r.activityId);
      const scheduledMins = ge.filter(e => e.activityId === r.activityId).reduce((sum, e) => {
        const [sh, sm] = e.startTime.split(':').map(Number);
        const [eh, em] = e.endTime.split(':').map(Number);
        return sum + ((eh * 60 + em) - (sh * 60 + sm));
      }, 0);
      const neededMins = r.sessionsPerWeek * (a?.durationMinutes || 60);
      return { ...r, actName: a?.name, color: a?.color, scheduledMins, neededMins, ok: scheduledMins >= neededMins };
    });

    if (g.mainTeacherId && g.mainSessionHours > 0) {
      const scheduledMins = ge.filter(e => e.activityId === 'main-' + g.id).reduce((sum, e) => {
        const [sh, sm] = e.startTime.split(':').map(Number);
        const [eh, em] = e.endTime.split(':').map(Number);
        return sum + ((eh * 60 + em) - (sh * 60 + sm));
      }, 0);
      const neededMins = g.mainSessionHours * 60;
      reqs.unshift({
        activityId: 'main-' + g.id,
        actName: 'Main Session',
        color: '#10b981',
        scheduledMins,
        neededMins,
        ok: scheduledMins >= neededMins
      });
    }

    const allowedDays = parseAllowedDays(g.allowedDays);
    return { group: g, reqs, met: reqs.filter(r => r.ok).length, total: reqs.length, allowedDays };
  });

  return (
    <div className="space-y-6 animate-slide-up px-4 py-5 md:px-7 md:py-7">
      <div>
        <h1 className="page-title flex items-center gap-2">
          <Play size={20} className="text-brand-400" /> Schedule Generator
        </h1>
        <p className="text-surface-900/40 dark:text-white/40 text-sm mt-1">
          Automatically generates schedules respecting group allowed days/hours, teacher availability, room capacity and all active rules
        </p>
      </div>

      {/* Controls */}
      <div className="card p-5">
        <div className="flex items-end gap-4 flex-wrap">
          <div className="flex-1" style={{ minWidth: 220 }}>
            <label className="label">Timetable to Generate Into</label>
            {timetables.length === 0 ? (
              <button onClick={createAndSelect} className="btn-primary">
                <Plus size={14} /> Create Timetable First
              </button>
            ) : (
              <select
                className="select"
                value={activeTimetableId}
                onChange={e => setActiveTimetableId(e.target.value)}
              >
                {timetables.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            )}
          </div>
          <div className="flex gap-3">
            <button onClick={generate} disabled={generating || !activeTimetableId} className="btn-primary py-2.5 px-6">
              {generating ? <><Spinner size="sm" /> Generating...</> : <><Play size={15} /> Generate</>}
            </button>
            {entries.length > 0 && (
              <button onClick={clear} className="btn-danger py-2.5">
                <Trash2 size={14} /> Clear
              </button>
            )}
            <button onClick={createAndSelect} className="btn-secondary py-2.5">
              <Plus size={14} /> New Timetable
            </button>
          </div>
        </div>

        {/* Variance toggle */}
        <div className="mt-5 pt-4 border-t border-brand-500/20">
          <div
            onClick={() => setMaximizeVariance(v => !v)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer select-none transition-all duration-200 ${
              maximizeVariance
                ? 'bg-brand-500/10 border-brand-500/40 hover:bg-brand-500/15'
                : 'bg-white/4 border-brand-500/20 hover:border-white/15'
            }`}
          >
            {/* Toggle pill */}
            <div className={`relative w-9 h-5 rounded-full transition-colors duration-200 flex-shrink-0 ${
              maximizeVariance ? 'bg-brand-500' : 'bg-white/15'
            }`}>
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-200 ${
                maximizeVariance ? 'left-[18px]' : 'left-0.5'
              }`} />
            </div>
            <div className="flex-1 min-w-0">
              <div className={`text-sm font-semibold ${
                maximizeVariance ? 'text-brand-400' : 'text-white/60'
              }`}>
                Different from other timetables
              </div>
              <div className="text-xs text-white/35 mt-0.5">
                {maximizeVariance
                  ? '✓ Engine will scan all existing timetables and prefer unused time slots'
                  : 'Off — engine generates normally without checking other timetables'}
              </div>
            </div>
          </div>
        </div>

        {/* Variate Teacher toggle */}
        <div className="mt-3 pt-3 border-t border-brand-500/10">
          <div
            onClick={() => setVariateTeacher(v => !v)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer select-none transition-all duration-200 ${
              variateTeacher
                ? 'bg-brand-500/10 border-brand-500/40 hover:bg-brand-500/15'
                : 'bg-white/4 border-brand-500/20 hover:border-white/15'
            }`}
          >
            {/* Toggle pill */}
            <div className={`relative w-9 h-5 rounded-full transition-colors duration-200 flex-shrink-0 ${
              variateTeacher ? 'bg-brand-500' : 'bg-white/15'
            }`}>
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-200 ${
                variateTeacher ? 'left-[18px]' : 'left-0.5'
              }`} />
            </div>
            <div className="flex-1 min-w-0">
              <div className={`text-sm font-semibold ${
                variateTeacher ? 'text-brand-400' : 'text-white/60'
              }`}>
                Variate Teacher (Additional Activities)
              </div>
              <div className="text-xs text-white/35 mt-0.5">
                {variateTeacher
                  ? '✓ Engine will try its best to use teachers different from the main session teacher'
                  : 'Off — engine assigns any capable teacher normally'}
              </div>
            </div>
          </div>
        </div>

        {generating && (
          <div className="mt-4 p-3 rounded-xl bg-brand-500/8 border border-brand-500/20 text-xs text-brand-300 flex items-center gap-2">
            <Spinner size="sm" />
            {maximizeVariance
              ? 'Scanning existing timetables to find least-used slots…'
              : 'Running engine — matching teachers to activities, respecting constraints…'}
          </div>
        )}
      </div>

      {/* Result */}
      {result && (
        <div className={`card p-5 ${result.error ? 'border-red-500/30 bg-red-500/5' : result.conflicts?.length ? 'border-amber-500/30 bg-amber-500/5' : 'border-brand-500/30 bg-brand-500/5'}`}>
          {result.error ? (
            <div className="flex items-center gap-2 text-red-400 font-semibold">{result.error}</div>
          ) : (
            <>
              <div className="flex items-center gap-2 font-semibold mb-3" style={{ color: result.conflicts?.length ? '#fbbf24' : '#4ade80' }}>
                {result.conflicts?.length ? <AlertTriangle size={16}/> : <CheckCircle size={16}/>}
                {result.stats?.total} sessions scheduled · {result.stats?.conflicts} warnings
              </div>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[['Sessions', result.stats?.total, '#fff'], ['Warnings', result.stats?.conflicts, result.stats?.conflicts ? '#f59e0b' : '#4ade80'], ['Rules Applied', 'live', '#818cf8']].map(([l, v, c]) => (
                  <div key={l} className="bg-black/4 dark:bg-white/4 rounded-xl p-3 text-center">
                    <div className="text-2xl font-bold font-display" style={{ color: c }}>{v}</div>
                    <div className="text-xs text-surface-900/35 dark:text-white/35 mt-0.5">{l}</div>
                  </div>
                ))}
              </div>
              {result.conflicts?.map((c, i) => (
                <div key={i} className="flex items-center justify-between text-xs p-2.5 rounded-xl mb-1.5 border" style={{ background: 'rgba(245,158,11,0.08)', borderColor: 'rgba(245,158,11,0.15)', color: 'rgba(255,255,255,0.6)' }}>
                  <div className="flex gap-2 items-center">
                    <AlertTriangle size={12} className="text-amber-400 shrink-0" />
                    <span>{c.message}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 ml-2">
                    <button onClick={() => handleIgnoreConflict(i)} className="text-[10px] uppercase font-bold text-surface-900/40 hover:text-surface-900 dark:text-white/40 dark:hover:text-white transition-colors">
                      Ignore
                    </button>
                    <button onClick={generate} disabled={generating} className="text-[10px] uppercase font-bold text-amber-500 hover:text-amber-400 transition-colors">
                      Fix (Regenerate)
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* Group coverage */}
      {entries.length > 0 && (
        <div className="card p-5">
          <h2 className="section-title mb-4">Weekly Requirements Coverage</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {byGroup.map(({ group, reqs, met, total, allowedDays }) => (
              <div key={group.id} className="rounded-xl p-4 border border-black/8 dark:border-brand-500/20 bg-black/3 dark:bg-white/3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="font-display font-bold text-lg text-surface-900 dark:text-white">{group.name}</div>
                    <div className="text-xs text-surface-900/35 dark:text-white/35">{group.level}</div>
                  </div>
                  <span className={`text-xs font-bold px-2 py-1 rounded-lg ${met === total ? 'bg-brand-500/15 text-brand-400' : 'bg-amber-500/15 text-amber-400'}`}>
                    {met}/{total}
                  </span>
                </div>

                {/* Allowed days */}
                <div className="flex gap-1 mb-2">
                  {['Sat','Sun','Mon','Tue','Wed','Thu','Fri'].map((d, i) => (
                    <div key={i} className={`flex-1 text-center py-0.5 rounded-[4px] text-[7px] font-extrabold ${allowedDays.includes(i) ? 'bg-brand-500/15 text-brand-500 dark:text-brand-400' : 'bg-black/5 dark:bg-white/5 text-surface-900/30 dark:text-white/20'}`}>
                      {d}
                    </div>
                  ))}
                </div>
                <div className="text-xs text-surface-900/30 dark:text-white/30 mb-2">🕐 {group.allowedStart}–{group.allowedEnd}</div>

                <div className="h-1.5 bg-black/8 dark:bg-white/8 rounded-full mb-3 overflow-hidden">
                  <div className={`h-full rounded-full ${met === total ? 'bg-brand-500' : 'bg-amber-500'}`}
                    style={{ width: total > 0 ? `${Math.round(met/total*100)}%` : '0%' }} />
                </div>
                {reqs.map(r => (
                  <div key={r.activityId} className="flex items-center gap-2 text-xs py-1.5 border-b border-black/5 dark:border-brand-500/15">
                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${r.ok ? 'bg-brand-400' : 'bg-amber-400'}`} />
                    <span className="flex-1 text-surface-900/55 dark:text-white/55 truncate">{r.actName}</span>
                    <span className={`font-mono font-bold ${r.ok ? 'text-brand-400' : 'text-amber-400'}`}>{(r.scheduledMins / 60).toFixed(1)}h/{(r.neededMins / 60).toFixed(1)}h</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Table */}
      {loading ? <div className="flex justify-center py-12"><Spinner size="lg"/></div>
      : entries.length > 0 && (
        <div className="card overflow-hidden p-0">
          <div className="px-5 py-3 border-b border-black/8 dark:border-brand-500/20">
            <div className="section-title">{entries.length} Scheduled Sessions</div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-black/8 dark:border-brand-500/20">
                  {['Day','Time','Activity','Group','Teacher','Classroom'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-bold text-surface-900/35 dark:text-white/35 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {entries.map(e => {
                  const a = activities.find(x => x.id === e.activityId) || (e.activityId.startsWith('main-') ? { name: 'Main Session', color: '#10b981' } : null);
                  const t = e.teacher; const g = e.group; const r = e.classroom;
                  return (
                    <tr key={e.id} className="hover:bg-black/3 dark:bg-white/3 transition-colors">
                      <td className="px-4 py-2.5 text-surface-900/65 dark:text-white/65">{ALL_DAYS[e.dayOfWeek]}</td>
                      <td className="px-4 py-2.5 font-mono text-surface-900/50 dark:text-white/50 text-xs">{e.startTime}</td>
                      <td className="px-4 py-2.5">
                        <span className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full shrink-0" style={{ background: a?.color }}/>
                          <span className="text-surface-900 dark:text-white font-medium">{a?.name}</span>
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-surface-900/65 dark:text-white/65">{g?.name}</td>
                      <td className="px-4 py-2.5 text-surface-900/55 dark:text-white/55">{t?.name}</td>
                      <td className="px-4 py-2.5 text-surface-900/45 dark:text-white/45">{r?.name}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && entries.length === 0 && activeTimetableId && (
        <div className="text-center py-16 text-surface-900/25 dark:text-white/25 text-sm">
          <Play size={40} className="mx-auto mb-3 opacity-20" />
          No sessions yet — click Generate to auto-schedule
        </div>
      )}
    </div>
  );
}
