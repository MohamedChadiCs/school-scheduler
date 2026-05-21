import { useEffect, useState, useCallback } from 'react';
import { FileText, Printer, FileDown, Clock, Calendar, Users, BookOpen, Building2, ChevronDown, ChevronUp, Search } from 'lucide-react';
import Spinner from '../components/ui/Spinner.jsx';
import api from '../utils/api.js';

const ALL_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

function minutesToHM(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

function buildPrintHTML(selectedTTs, teachers, reportData, activities, groups, classrooms) {
  const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const teacherRows = reportData.map(({ teacher, sessions, totalMinutes }) => {
    const sessionRows = sessions
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))
      .map(s => {
        const act  = activities.find(x => x.id === s.activityId) || (s.activityId?.startsWith('main-') ? { name: 'Main Session', color: '#10b981' } : null);
        const grp  = groups.find(x => x.id === s.groupId);
        const room = classrooms.find(x => x.id === s.classroomId);
        const ttName = s.timetableName || '—';
        return `<tr>
          <td>${ALL_DAYS[s.dayOfWeek] || ''}</td>
          <td>${s.startTime} – ${s.endTime}</td>
          <td>${act?.name || '—'}</td>
          <td>${grp?.name || '—'}</td>
          <td>${room?.name || '—'}</td>
          <td>${ttName}</td>
        </tr>`;
      }).join('');

    return `
      <div class="teacher-block">
        <div class="teacher-header">
          <span class="teacher-name">${teacher.name}</span>
          <span class="teacher-stats">${sessions.length} session${sessions.length !== 1 ? 's' : ''} &bull; ${minutesToHM(totalMinutes)} total</span>
        </div>
        ${sessions.length > 0 ? `
        <table>
          <thead>
            <tr>
              <th>Day</th>
              <th>Time</th>
              <th>Activity</th>
              <th>Group</th>
              <th>Room</th>
              <th>Timetable</th>
            </tr>
          </thead>
          <tbody>${sessionRows}</tbody>
        </table>` : '<p class="no-sessions">No sessions scheduled.</p>'}
      </div>`;
  }).join('');

  const ttNames = selectedTTs.map(t => t.name).join(', ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Combined Teacher Report</title>
<style>
  @page { size: A4 portrait; margin: 15mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #111; background: #fff; }
  .report-title { font-size: 16pt; font-weight: 700; margin-bottom: 4pt; }
  .report-meta { font-size: 8pt; color: #666; margin-bottom: 18pt; border-bottom: 2px solid #ccc; padding-bottom: 8pt; }
  .teacher-block { margin-bottom: 18pt; page-break-inside: avoid; }
  .teacher-header { display: flex; justify-content: space-between; align-items: center; background: #f5f5f5; border-left: 4px solid #b8860b; padding: 6pt 10pt; border-radius: 3pt; margin-bottom: 5pt; }
  .teacher-name { font-size: 11pt; font-weight: 700; }
  .teacher-stats { font-size: 8pt; color: #555; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th { background: #eee; border: 1px solid #ccc; padding: 4pt 6pt; font-size: 8pt; font-weight: 700; text-align: left; }
  td { border: 1px solid #ddd; padding: 3.5pt 6pt; font-size: 8pt; }
  tr:nth-child(even) td { background: #fafafa; }
  .no-sessions { font-size: 8pt; color: #999; padding: 4pt 6pt; font-style: italic; }
  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
<div class="report-title">📋 Combined Teacher Report</div>
<div class="report-meta">Timetable(s): <strong>${ttNames}</strong> &bull; Generated: ${dateStr} &bull; ${reportData.length} teachers</div>
${teacherRows}
</body>
</html>`;
}

function openPrintWindow(html, autoPrint = false) {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) { alert('Please allow pop-ups for this site to enable printing.'); return; }
  win.document.open();
  win.document.write(html);
  if (autoPrint) win.document.write('<script>window.onload=function(){window.focus();window.print();}<\/script>');
  win.document.close();
  win.focus();
  if (autoPrint) setTimeout(() => { try { win.print(); } catch (e) {} }, 600);
}

export default function Reports() {
  const [timetables,  setTimetables]  = useState([]);
  const [selectedTTIds, setSelectedTTIds] = useState([]);
  const [teachers,    setTeachers]    = useState([]);
  const [activities,  setActivities]  = useState([]);
  const [groups,      setGroups]      = useState([]);
  const [classrooms,  setClassrooms]  = useState([]);
  const [entries,     setEntries]     = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [search,      setSearch]      = useState('');
  const [expanded,    setExpanded]    = useState({});

  useEffect(() => {
    (async () => {
      const [tt, t, a, g, r] = await Promise.all([
        api.get('/timetables'),
        api.get('/teachers'),
        api.get('/activities'),
        api.get('/groups'),
        api.get('/classrooms'),
      ]);
      const ttList = tt.data || [];
      setTimetables(ttList);
      setTeachers(t.data || []);
      setActivities(a.data || []);
      setGroups(g.data || []);
      setClassrooms(r.data || []);
      
      if (ttList.length) {
        const active = ttList.find(x => x.isActive);
        setSelectedTTIds(active ? [active.id] : [ttList[0].id]);
      }
    })();
  }, []);

  const loadEntries = useCallback(async (ttIds) => {
    if (!ttIds || ttIds.length === 0) {
      setEntries([]);
      return;
    }
    setLoading(true);
    try {
      const results = await Promise.all(
        ttIds.map(id => api.get(`/schedule?timetableId=${id}`))
      );
      const allEntries = [];
      results.forEach((res, index) => {
        const ttId = ttIds[index];
        const tt = timetables.find(t => t.id === ttId);
        const ttName = tt ? tt.name : 'Unknown';
        const entriesWithTTName = (res.data || []).map(entry => ({
          ...entry,
          timetableName: ttName
        }));
        allEntries.push(...entriesWithTTName);
      });
      setEntries(allEntries);
    } catch (e) {
      console.error('Failed to load entries', e);
    } finally { setLoading(false); }
  }, [timetables]);

  useEffect(() => {
    if (timetables.length > 0) {
      loadEntries(selectedTTIds);
    }
  }, [selectedTTIds, timetables.length, loadEntries]);

  // Build per-teacher report data
  const reportData = teachers
    .filter(t => !search || t.name.toLowerCase().includes(search.toLowerCase()))
    .map(teacher => {
      const sessions = entries.filter(e => e.teacherId === teacher.id);
      const totalMinutes = sessions.reduce((sum, s) => {
        if (!s.startTime || !s.endTime) return sum;
        const [sh, sm] = s.startTime.split(':').map(Number);
        const [eh, em] = s.endTime.split(':').map(Number);
        return sum + (eh * 60 + em) - (sh * 60 + sm);
      }, 0);
      return { teacher, sessions, totalMinutes };
    })
    .sort((a, b) => b.sessions.length - a.sessions.length);

  const selectedTTs = timetables.filter(t => selectedTTIds.includes(t.id));

  const totalSessions = reportData.reduce((s, r) => s + r.sessions.length, 0);
  const totalHours = reportData.reduce((s, r) => s + r.totalMinutes, 0);

  const toggleExpand = (id) => setExpanded(p => ({ ...p, [id]: !p[id] }));
  const expandAll = () => {
    const next = {};
    reportData.forEach(r => { next[r.teacher.id] = true; });
    setExpanded(next);
  };
  const collapseAll = () => setExpanded({});

  const handlePrint = (autoPrint) => {
    if (selectedTTs.length === 0) {
      alert('Please select at least one timetable.');
      return;
    }
    const html = buildPrintHTML(selectedTTs, teachers, reportData, activities, groups, classrooms);
    openPrintWindow(html, autoPrint);
  };

  return (
    <div className="animate-slide-up px-4 py-5 md:px-7 md:py-7">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between mb-6 gap-y-3">
        <div>
          <h1 className="page-title flex items-center gap-3">
            <FileText size={24} className="text-brand-400" />
            Teacher Reports
          </h1>
          <p className="text-white/40 text-sm mt-1">Session count and working hours per teacher</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => handlePrint(false)} className="btn-secondary gap-2" disabled={selectedTTIds.length === 0}>
            <FileDown size={15} /> Preview PDF
          </button>
          <button onClick={() => handlePrint(true)} className="btn-primary gap-2" disabled={selectedTTIds.length === 0}>
            <Printer size={15} /> Print Report
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="glass-panel p-5 mb-6 space-y-4">
        <div>
          <label className="label mb-2 block text-slate-300 font-medium">Select Timetable(s) to Include</label>
          {timetables.length === 0 ? (
            <p className="text-xs text-white/30 italic">No saved timetables found.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {timetables.map(tt => {
                const isSelected = selectedTTIds.includes(tt.id);
                return (
                  <button
                    key={tt.id}
                    type="button"
                    onClick={() => {
                      setSelectedTTIds(prev => 
                        prev.includes(tt.id)
                          ? prev.filter(id => id !== tt.id)
                          : [...prev, tt.id]
                      );
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                      isSelected
                        ? 'bg-amber-500/20 text-brand-400 border-amber-500/40 shadow-inner'
                        : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {tt.name} {tt.isActive && '• Active'}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="max-w-xs pt-2">
          <label className="label mb-1">Search Teacher</label>
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
            <input
              className="input pl-9"
              placeholder="Filter by name…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      {!loading && selectedTTs.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <div className="card p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-brand-500/15 border border-brand-500/20 flex items-center justify-center">
              <Users size={18} className="text-brand-400" />
            </div>
            <div>
              <div className="text-2xl font-bold font-display text-white">{reportData.length}</div>
              <div className="text-xs text-white/40">Teachers</div>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-brand-500/15 border border-brand-500/20 flex items-center justify-center">
              <Calendar size={18} className="text-brand-400" />
            </div>
            <div>
              <div className="text-2xl font-bold font-display text-white">{totalSessions}</div>
              <div className="text-xs text-white/40">Total Sessions</div>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-brand-500/15 border border-brand-500/20 flex items-center justify-center">
              <Clock size={18} className="text-brand-400" />
            </div>
            <div>
              <div className="text-2xl font-bold font-display text-white">{minutesToHM(totalHours)}</div>
              <div className="text-xs text-white/40">Total Working Time</div>
            </div>
          </div>
        </div>
      )}

      {/* Expand / Collapse controls */}
      {!loading && reportData.length > 0 && (
        <div className="flex items-center gap-3 mb-3">
          <button onClick={expandAll} className="text-xs text-white/40 hover:text-white/70 transition-colors">Expand all</button>
          <span className="text-white/15">·</span>
          <button onClick={collapseAll} className="text-xs text-white/40 hover:text-white/70 transition-colors">Collapse all</button>
        </div>
      )}

      {/* Report List */}
      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : selectedTTIds.length === 0 ? (
        <div className="card p-12 text-center text-white/25 text-sm">Select at least one timetable above to view the report.</div>
      ) : reportData.length === 0 ? (
        <div className="card p-12 text-center text-white/25 text-sm">No teachers found.</div>
      ) : (
        <div className="flex flex-col gap-2 min-w-0">
          {reportData.map(({ teacher, sessions, totalMinutes }) => {
            const isOpen = !!expanded[teacher.id];
            const sortedSessions = [...sessions].sort((a, b) =>
              a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)
            );
            return (
              <div key={teacher.id} className="card overflow-hidden transition-all duration-200">
                {/* Teacher header row */}
                <button
                  onClick={() => toggleExpand(teacher.id)}
                  className="w-full flex items-center gap-4 p-4 hover:bg-white/4 transition-colors text-left"
                >
                  {/* Avatar */}
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white font-display text-sm shrink-0"
                    style={{ background: teacher.color || '#b8860b' }}
                  >
                    {teacher.name[0]}
                  </div>

                  {/* Name & meta */}
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-white text-sm">{teacher.name}</div>
                    {teacher.email && <div className="text-xs text-white/35">{teacher.email}</div>}
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-6 shrink-0">
                    <div className="text-center">
                      <div className="text-lg font-bold font-display text-brand-400">{sessions.length}</div>
                      <div className="text-[10px] text-white/35">sessions</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold font-display text-white">{minutesToHM(totalMinutes)}</div>
                      <div className="text-[10px] text-white/35">working time</div>
                    </div>
                    <div className="w-px h-8 bg-white/8" />
                    {isOpen ? <ChevronUp size={16} className="text-white/40" /> : <ChevronDown size={16} className="text-white/40" />}
                  </div>
                </button>

                {/* Session breakdown */}
                {isOpen && (
                  <div className="border-t border-brand-500/20 px-4 pb-4">
                    {sortedSessions.length === 0 ? (
                      <p className="text-xs text-white/30 pt-4 italic">No sessions scheduled for this teacher.</p>
                    ) : (
                      <table className="w-full mt-3 text-xs">
                        <thead>
                          <tr className="text-white/40 border-b border-brand-500/20">
                            <th className="pb-2 text-left font-semibold pr-4">Day</th>
                            <th className="pb-2 text-left font-semibold pr-4">Time</th>
                            <th className="pb-2 text-left font-semibold pr-4">Activity</th>
                            <th className="pb-2 text-left font-semibold pr-4">Group</th>
                            <th className="pb-2 text-left font-semibold pr-4">Room</th>
                            <th className="pb-2 text-left font-semibold">Timetable</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sortedSessions.map((s, i) => {
                            const act  = activities.find(x => x.id === s.activityId) || (s.activityId?.startsWith('main-') ? { name: 'Main Session', color: '#10b981' } : null);
                            const grp  = groups.find(x => x.id === s.groupId);
                            const room = classrooms.find(x => x.id === s.classroomId);
                            const [sh, sm] = (s.startTime || '00:00').split(':').map(Number);
                            const [eh, em] = (s.endTime   || '00:00').split(':').map(Number);
                            const dur = (eh * 60 + em) - (sh * 60 + sm);
                            return (
                              <tr key={i} className="border-b border-white/4 last:border-0 hover:bg-white/3 transition-colors">
                                <td className="py-2 pr-4 text-white/60 font-medium">{ALL_DAYS[s.dayOfWeek] || '—'}</td>
                                <td className="py-2 pr-4 text-white/60 font-mono">
                                  {s.startTime}–{s.endTime}
                                  <span className="ml-1.5 text-white/30">({minutesToHM(dur)})</span>
                                </td>
                                <td className="py-2 pr-4">
                                  <span className="flex items-center gap-1.5">
                                    {act && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: act.color }} />}
                                    <span className="text-white/80">{act?.name || '—'}</span>
                                  </span>
                                </td>
                                <td className="py-2 pr-4 text-white/60">{grp?.name || '—'}</td>
                                <td className="py-2 pr-4 text-white/50">{room?.name || '—'}</td>
                                <td className="py-2 text-brand-400 font-medium">{s.timetableName || '—'}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
