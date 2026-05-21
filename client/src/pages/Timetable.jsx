import { useEffect, useState, useRef, useCallback } from 'react';
import { Plus, Filter, RefreshCw, Printer, FileDown } from 'lucide-react';
import Spinner from '../components/ui/Spinner.jsx';
import Modal from '../components/ui/Modal.jsx';
import api from '../utils/api.js';

const ALL_DAYS = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
const TIME_SLOTS = ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00'];

function timeToMinutes(t) { const [h,m] = t.split(':').map(Number); return h*60+(m||0); }
function minutesToTime(m) { return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`; }

/* ── Print/PDF helper ─────────────────────────────────────────────────────── */
function buildPrintHTML({ title, entries, activities, teachers, groups, classrooms, filtered }) {
  const usedDays  = [...new Set(filtered.map(e => e.dayOfWeek))].sort((a,b)=>a-b);
  const displayDays = usedDays.length ? usedDays : [2,3,4,5,6];
  const usedTimes = [...new Set(filtered.map(e => e.startTime))].sort();
  const displayTimes = usedTimes.length ? usedTimes : TIME_SLOTS.slice(0,9);

  const dayHeaders = displayDays.map(d => `<th>${ALL_DAYS[d]}</th>`).join('');
  const rows = displayTimes.map(time => {
    const cells = displayDays.map(day => {
      const evs = filtered.filter(e => e.dayOfWeek === day && e.startTime === time);
      const cards = evs.map(e => {
        const act  = activities.find(x=>x.id===e.activityId);
        const tch  = teachers.find(x=>x.id===e.teacherId);
        const grp  = groups.find(x=>x.id===e.groupId);
        const room = classrooms.find(x=>x.id===e.classroomId);
        return `<div class="ev" style="border-left:3px solid ${act?.color||'#6366f1'}">
          <b>${act?.name||''}</b>
          <div class="sub">${grp?.name||''} &middot; ${tch?.name||''}</div>
          <div class="sub">${e.startTime}&ndash;${e.endTime} &middot; ${room?.name||''}</div>
        </div>`;
      }).join('');
      return `<td>${cards}</td>`;
    }).join('');
    return `<tr><td class="time">${time}</td>${cells}</tr>`;
  }).join('');

  const dateStr = new Date().toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric' });

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${title}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #111; background: #fff; }
  h1 { font-size: 13pt; margin-bottom: 2pt; }
  .meta { font-size: 8pt; color: #666; margin-bottom: 8pt; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th { background: #f0f0f0; border: 1px solid #ccc; padding: 5pt 4pt; font-size: 8pt; font-weight: 700; text-align: center; }
  td { border: 1px solid #ddd; padding: 3pt 4pt; vertical-align: top; }
  td.time { width: 44pt; font-size: 7.5pt; color: #888; text-align: right; font-family: monospace; white-space: nowrap; }
  .ev { border-radius: 3pt; padding: 2pt 4pt; margin-bottom: 2pt; background: #f7f7ff; page-break-inside: avoid; }
  .ev b { font-size: 8pt; display: block; }
  .sub { font-size: 7pt; color: #555; }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
<h1>&#128197; ${title}</h1>
<div class="meta">Printed ${dateStr} &nbsp;&bull;&nbsp; ${filtered.length} sessions</div>
<table>
  <thead><tr><th style="width:44pt">Time</th>${dayHeaders}</tr></thead>
  <tbody>${rows}</tbody>
</table>
</body>
</html>`;
}

function openPrintWindow(html, autoPrint = false) {
  const win = window.open('', '_blank', 'width=900,height=650');
  if (!win) { alert('Please allow pop-ups for this site to enable printing.'); return; }
  win.document.open();
  win.document.write(html);
  if (autoPrint) {
    win.document.write('<script>window.onload=function(){window.focus();window.print();}<\/script>');
  }
  win.document.close();
  win.focus();
  if (autoPrint) setTimeout(() => { try { win.print(); } catch(e){} }, 600);
}

/* ── Session Modal ──────────────────────────────────────────────────────────── */
function SessionModal({ open, onClose, session, prefillDay, timetableId, teachers, activities, groups, classrooms, onSaved, onDeleted }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (session) setForm({ activityId:session.activityId, teacherId:session.teacherId, groupId:session.groupId, classroomId:session.classroomId, day:session.dayOfWeek, startTime:session.startTime });
    else setForm({ activityId:'', teacherId:'', groupId:'', classroomId:'', day:prefillDay??2, startTime:'08:00' });
  }, [open, session, prefillDay]);

  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  const act = activities.find(a => a.id === form.activityId);
  const endPreview = act ? minutesToTime(timeToMinutes(form.startTime||'08:00') + act.durationMinutes) : null;
  const filteredTeachers = form.activityId ? teachers.filter(t => t.activities?.some(a => a.activityId === form.activityId)) : teachers;
  const grp = groups.find(g => g.id === form.groupId);

  const handleSave = async () => {
    setSaving(true); setError('');
    try {
      const payload = { activityId:form.activityId, teacherId:form.teacherId, groupId:form.groupId, classroomId:form.classroomId, dayOfWeek:form.day, startTime:form.startTime, timetableId };
      if (session?.id) await api.put(`/schedule/entries/${session.id}`, payload);
      else await api.post('/schedule/entries', payload);
      onSaved(); onClose();
    } catch(err) {
      setError(err.response?.data?.error || err.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this session?')) return;
    await api.delete(`/schedule/entries/${session.id}`);
    onDeleted(); onClose();
  };



  return (
    <Modal open={open} onClose={onClose} title={session ? 'Edit Session' : 'Add Session'}>
      {act && <div style={{ height:3, borderRadius:2, background:act.color, marginBottom:16 }} />}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
        <div>
          <label className="label">Day</label>
          <select className="select" value={form.day??2} onChange={e=>set('day',+e.target.value)}>
            {ALL_DAYS.map((d,i)=><option key={i} value={i}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Start Time</label>
          <select className="select" value={form.startTime||'08:00'} onChange={e=>set('startTime',e.target.value)}>
            {TIME_SLOTS.map(t=><option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      {act && (
        <div style={{ marginTop:8, padding:'8px 12px', borderRadius:8, background:'rgba(99,102,241,0.1)', border:'1px solid rgba(99,102,241,0.25)', fontSize:12, color:'#a5b4fc' }}>
          ⏱ {act.name}: {act.durationMinutes}min → ends <b>{endPreview}</b>
        </div>
      )}
      <div style={{ marginTop:12 }}>
        <label className="label">Activity</label>
        <select className="select" value={form.activityId||''} onChange={e=>set('activityId',e.target.value)}>
          <option value="">Select activity…</option>
          {activities.map(a=><option key={a.id} value={a.id}>{a.name} ({a.durationMinutes}min)</option>)}
        </select>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginTop:12 }}>
        <div>
          <label className="label">Teacher {form.activityId && '(qualified only)'}</label>
          <select className="select" value={form.teacherId||''} onChange={e=>set('teacherId',e.target.value)}>
            <option value="">Select teacher…</option>
            {filteredTeachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Group</label>
          <select className="select" value={form.groupId||''} onChange={e=>set('groupId',e.target.value)}>
            <option value="">Select group…</option>
            {groups.map(g=><option key={g.id} value={g.id}>{g.name} ({g.studentCount})</option>)}
          </select>
        </div>
      </div>
      {grp && (
        <div style={{ fontSize:11, color:'rgba(255,255,255,0.3)', marginTop:4 }}>
          📅 {grp.allowedStart}–{grp.allowedEnd} · Days: {JSON.parse(typeof grp.allowedDays==='string'?grp.allowedDays:'[]').map(d=>ALL_DAYS[d]?.slice(0,3)).join(', ')} · Limit: {grp.weeklyHoursLimit}h/week
        </div>
      )}
      <div style={{ marginTop:12 }}>
        <label className="label">Classroom</label>
        <select className="select" value={form.classroomId||''} onChange={e=>set('classroomId',e.target.value)}>
          <option value="">Select classroom…</option>
          {classrooms.map(r=><option key={r.id} value={r.id}>{r.name} (cap {r.capacity})</option>)}
        </select>
      </div>
      {error && (
        <div style={{ marginTop:12, padding:'10px 14px', borderRadius:10, background:'rgba(239,68,68,0.12)', border:'1px solid rgba(239,68,68,0.3)', color:'#fca5a5', fontSize:12, whiteSpace:'pre-wrap', lineHeight:1.6 }}>
          ⛔ {error}
        </div>
      )}
      <div className="flex gap-3 mt-5">
        {session?.id && <button onClick={handleDelete} className="btn-danger">🗑 Delete</button>}
        <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
        <button onClick={handleSave} disabled={saving||!form.activityId||!form.teacherId||!form.groupId||!form.classroomId} className="btn-primary flex-1 justify-center">
          {saving ? <Spinner size="sm" /> : session ? 'Update' : 'Add Session'}
        </button>
      </div>
    </Modal>
  );
}

/* ── Main Page ──────────────────────────────────────────────────────────────── */
export default function Timetable() {
  const [entries,    setEntries]    = useState([]);
  const [teachers,   setTeachers]   = useState([]);
  const [activities, setActivities] = useState([]);
  const [groups,     setGroups]     = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [timetables, setTimetables] = useState([]);
  const [courses,    setCourses]    = useState([]);
  const [activeTTId, setActiveTTId] = useState('');
  const [loading,    setLoading]    = useState(false);
  const [sessionModal, setSessionModal] = useState(null);
  const [filterCourse, setFilterCourse] = useState('all');
  const [filterGroup,  setFilterGroup]  = useState('');
  const [filterTeacher,setFilterTeacher]= useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [dragId,     setDragId]     = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const [conflicts,  setConflicts]  = useState([]);
  const [toast,      setToast]      = useState(null);

  const showToast = (msg, type='success') => { setToast({msg,type}); setTimeout(()=>setToast(null),3500); };

  const loadStatic = async () => {
    const [t,a,g,r,tt,c] = await Promise.all([
      api.get('/teachers'), api.get('/activities'), api.get('/groups'),
      api.get('/classrooms'), api.get('/timetables'), api.get('/courses')
    ]);
    setTeachers(t.data); setActivities(a.data); setGroups(g.data);
    setClassrooms(r.data); setTimetables(tt.data); setCourses(c.data);
    if (tt.data.length && !activeTTId) setActiveTTId(tt.data[0].id);
  };

  const loadEntries = useCallback(async (ttId) => {
    if (!ttId) return;
    setLoading(true);
    try {
      const [e,c] = await Promise.all([
        api.get(`/schedule?timetableId=${ttId}`),
        api.get(`/schedule/conflicts?timetableId=${ttId}`),
      ]);
      setEntries(e.data); setConflicts(c.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadStatic(); }, []);
  useEffect(() => { if (activeTTId) loadEntries(activeTTId); }, [activeTTId, loadEntries]);

  const createTimetable = async () => {
    const name = prompt('New timetable name:');
    if (!name) return;
    const { data } = await api.post('/timetables', { name });
    setTimetables(prev => [data, ...prev]);
    setActiveTTId(data.id);
  };

  const activeTT     = timetables.find(t => t.id === activeTTId);
  const ttEntries    = entries.filter(e => e.timetableId === activeTTId);
  const filtered     = ttEntries
    .filter(e => {
      if (!filterGroup || filterGroup === 'all') return true;
      const g = groups.find(x => x.id === e.groupId);
      return g && g.name.toLowerCase().includes(filterGroup.toLowerCase());
    })
    .filter(e => {
      if (!filterTeacher || filterTeacher === 'all') return true;
      const t = teachers.find(x => x.id === e.teacherId);
      return t && t.name.toLowerCase().includes(filterTeacher.toLowerCase());
    })
    .filter(e => {
      if (filterCourse === 'all' && filterCategory === 'all') return true;
      const g = groups.find(x => x.id === e.groupId);
      const t = teachers.find(x => x.id === e.teacherId);
      const a = activities.find(x => x.id === e.activityId);
      const matchesCourse = (g?.courseId === filterCourse || t?.courseId === filterCourse || a?.courseId === filterCourse);
      const matchesCategory = filterCategory === 'all' || (g && g.category === filterCategory);
      return matchesCourse && matchesCategory;
    });

  const usedDays    = [...new Set(filtered.map(e => e.dayOfWeek))].sort((a,b)=>a-b);
  const displayDays = usedDays.length ? usedDays : [2,3,4,5,6];
  const usedTimes   = [...new Set(filtered.map(e => e.startTime))].sort();
  const displayTimes= usedTimes.length ? usedTimes : TIME_SLOTS.slice(0,9);

  const cell = (day,time) => filtered.filter(e => e.dayOfWeek===day && e.startTime===time);

  const handleDrop = async (day, startTime) => {
    const dragged = entries.find(e => e.id === dragId);
    if (!dragged) return;
    try {
      await api.put(`/schedule/entries/${dragged.id}`, { ...dragged, dayOfWeek:day, startTime, timetableId:activeTTId });
      loadEntries(activeTTId);
    } catch(err) {
      showToast(err.response?.data?.error || 'Move failed', 'error');
    } finally { setDragId(null); setDropTarget(null); }
  };

  /* ── Print ── */
  const handlePrint = () => {
    const title = activeTT?.name || 'Timetable';
    const html  = buildPrintHTML({ title, entries, activities, teachers, groups, classrooms, filtered });
    openPrintWindow(html, true);
  };

  /* ── Save as PDF ── */
  const handleSavePDF = () => {
    const activeTTName = activeTT?.name || 'schedule';
    const dateStr = new Date().toISOString().slice(0,10);
    const filename = `schedule_${activeTTName.replace(/[^a-z0-9]/gi,'_')}_${dateStr}.pdf`;
    const title = activeTT?.name || 'Timetable';
    const html  = buildPrintHTML({ title, entries, activities, teachers, groups, classrooms, filtered });

    // Inject auto-print + title so browser uses filename when saving as PDF
    const pdfHtml = html.replace(
      '</title>',
      `</title>\n<meta name="description" content="${filename}">`
    ).replace(
      '</body>',
      `<script>
        document.title = '${filename}';
        window.onload = function() {
          window.focus();
          setTimeout(function() { window.print(); }, 500);
        };
      <\/script></body>`
    );

    const win = window.open('', '_blank', 'width=900,height=650');
    if (!win) { alert('Please allow pop-ups for this site to enable PDF export.'); return; }
    win.document.open();
    win.document.write(pdfHtml);
    win.document.close();
    win.focus();
  };

  return (
    <div className="space-y-5 animate-slide-up" style={{ padding:28 }}>
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">📅 Timetable</h1>
          <p className="text-surface-900/40 dark:text-white/40 text-xs mt-1">
            Click empty cells to add · Click sessions to edit · Drag to move · Duration auto-calculated
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={handlePrint} className="btn-secondary text-xs px-3 py-1.5" title="Print A4 landscape">
            <Printer size={13} /> Print
          </button>
          <button onClick={handleSavePDF} className="btn-secondary text-xs px-3 py-1.5" title="Save as PDF">
            <FileDown size={13} /> Save PDF
          </button>
          <button onClick={createTimetable} className="btn-secondary text-xs px-3 py-1.5">
            <Plus size={13} /> New Timetable
          </button>
          <button onClick={() => loadEntries(activeTTId)} className="btn-secondary text-xs px-3 py-1.5">
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      {/* Timetable selector + filters */}
      <div className="flex gap-3 flex-wrap items-center">
        <div className="flex items-center gap-2">
          <span className="text-surface-900/40 dark:text-white/40 text-xs">Timetable:</span>
          {timetables.length === 0 ? (
            <button onClick={createTimetable} className="btn-primary text-xs px-3 py-1.5">
              <Plus size={12} /> Create First Timetable
            </button>
          ) : (
          <select value={activeTTId} onChange={e=>setActiveTTId(e.target.value)}
              className="select" style={{ minWidth:220 }}>
              {timetables.map(t => <option key={t.id} value={t.id}>{t.name} ({t._count?.entries??'?'} sessions)</option>)}
            </select>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Filter size={13} className="text-surface-900/30 dark:text-white/30" />
          <select className="select" style={{ minWidth:120 }}
            value={filterCourse} onChange={e=>setFilterCourse(e.target.value)}>
            <option value="all">All Courses</option>
            {courses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <select className="select" style={{ minWidth:120 }}
            value={filterCategory} onChange={e=>setFilterCategory(e.target.value)}>
            <option value="all">All Categories</option>
            <option value="kids">Kids</option>
            <option value="juniors">Juniors</option>
            <option value="teen">Teen</option>
            <option value="seniors">Seniors</option>
            <option value="adults">Adults</option>
          </select>

          <input 
            className="input" 
            style={{ minWidth:130 }}
            placeholder="Group..."
            list="tt-groups-list"
            value={filterGroup === 'all' ? '' : filterGroup} 
            onChange={e=>setFilterGroup(e.target.value)}
          />
          <datalist id="tt-groups-list">
            {groups.map(g=><option key={g.id} value={g.name} />)}
          </datalist>

          <input 
            className="input" 
            style={{ minWidth:150 }}
            placeholder="Teacher..."
            list="tt-teachers-list"
            value={filterTeacher === 'all' ? '' : filterTeacher} 
            onChange={e=>setFilterTeacher(e.target.value)}
          />
          <datalist id="tt-teachers-list">
            {teachers.map(t=><option key={t.id} value={t.name} />)}
          </datalist>
        </div>
      </div>

      {/* Conflict banner */}
      {conflicts.length > 0 && (
        <div className="rounded-xl border border-red-500/20 px-4 py-3" style={{ background:'rgba(239,68,68,0.08)' }}>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-red-400 text-sm font-semibold">⚠️ {conflicts.length} issue{conflicts.length!==1?'s':''} detected</span>
          </div>
          <div className="space-y-1">
            {conflicts.slice(0,4).map((c,i) => <div key={i} className="text-xs text-red-300/70">{c.message}</div>)}
            {conflicts.length > 4 && <div className="text-xs text-surface-900/30 dark:text-white/30">+{conflicts.length-4} more</div>}
          </div>
        </div>
      )}

      {/* Timetable grid */}
      {!activeTTId ? (
        <div className="card p-16 text-center text-surface-900/25 dark:text-white/25 text-sm">Create or select a timetable to get started</div>
      ) : loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : (
        <div className="card p-2 overflow-x-auto">
          <div style={{ display:'grid', gridTemplateColumns:`68px repeat(${displayDays.length},1fr)`, gap:2, minWidth:500 }}>
            {/* Day headers */}
            <div />
            {displayDays.map(d => (
              <div key={d} className="bg-black/5 dark:bg-white/5 text-surface-900/50 dark:text-white/50" style={{ borderRadius:8, padding:'8px 0', textAlign:'center', fontSize:11, fontWeight:800, textTransform:'uppercase', letterSpacing:'0.05em' }}>
                {ALL_DAYS[d]}
              </div>
            ))}

            {/* Time rows */}
            {displayTimes.map(time => (
              <>
                <div key={`t${time}`} className="text-surface-900/40 dark:text-white/30" style={{ fontSize:10, fontFamily:'monospace', display:'flex', alignItems:'flex-start', justifyContent:'flex-end', paddingRight:6, paddingTop:7 }}>
                  {time}
                </div>
                {displayDays.map(day => {
                  const evs = cell(day, time);
                  const isDrop = dropTarget?.day===day && dropTarget?.time===time;
                  return (
                    <div key={`${day}-${time}`}
                      className={`transition-all ${isDrop?'bg-brand-500/15 border-brand-500/40':'bg-black/5 dark:bg-white/5 border-transparent hover:border-black/10 dark:hover:border-brand-500/25'}`}
                      style={{ minHeight:64, borderRadius:8, borderWidth:1, padding:evs.length?3:4, cursor:'pointer' }}
                      onClick={() => { if (!dragId && !evs.length) setSessionModal({ type:'new', day }); }}
                      onDragOver={e => { e.preventDefault(); setDropTarget({ day, time }); }}
                      onDragLeave={() => setDropTarget(null)}
                      onDrop={() => handleDrop(day, time)}
                    >
                      {evs.map(e => {
                        const a = activities.find(x=>x.id===e.activityId) || (e.activityId.startsWith('main-') ? { name: 'Main Session', color: '#10b981' } : null);
                        const t = teachers.find(x=>x.id===e.teacherId);
                        const g = groups.find(x=>x.id===e.groupId);
                        const r = classrooms.find(x=>x.id===e.classroomId);
                        const dur = a?.durationMinutes || (timeToMinutes(e.endTime)-timeToMinutes(e.startTime));
                        const eventColor = t?.color || a?.color || '#10b981';
                        return (
                          <div key={e.id} draggable
                            onDragStart={ev=>{ ev.stopPropagation(); setDragId(e.id); }}
                            onDragEnd={()=>{ setDragId(null); setDropTarget(null); }}
                            onClick={ev=>{ ev.stopPropagation(); setSessionModal({ type:'edit', session:e }); }}
                            style={{ borderRadius:7, padding:'5px 7px', marginBottom:2, background:eventColor+'22', border:`1.5px solid ${eventColor}55`, cursor:'grab', userSelect:'none', opacity:dragId===e.id?0.4:1, transition:'opacity 0.1s' }}>
                            <div style={{ fontSize:10, fontWeight:800, color:eventColor, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{a?.name}</div>
                            <div className="text-surface-900/70 dark:text-white/70" style={{ fontSize:9, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{g?.name} · {t?.name?.split(' ')[0]}</div>
                            <div className="text-surface-900/50 dark:text-white/40" style={{ fontSize:9, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>🏛 {r?.name} · {e.startTime}–{e.endTime}</div>
                            <div className="text-surface-900/40 dark:text-white/30" style={{ fontSize:8, marginTop:2 }}>⏱ {dur}min</div>
                          </div>
                        );
                      })}
                      {!evs.length && (
                        <div className="text-surface-900/10 dark:text-white/10" style={{ height:'100%', minHeight:44, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, fontWeight:200 }}>+</div>
                      )}
                    </div>
                  );
                })}
              </>
            ))}
          </div>
        </div>
      )}

      <SessionModal
        open={!!sessionModal}
        onClose={() => setSessionModal(null)}
        session={sessionModal?.type==='edit' ? sessionModal.session : null}
        prefillDay={sessionModal?.day}
        timetableId={activeTTId}
        teachers={teachers} activities={activities} groups={groups} classrooms={classrooms}
        onSaved={() => { loadEntries(activeTTId); showToast('Session saved ✅'); }}
        onDeleted={() => { loadEntries(activeTTId); showToast('Session deleted'); }}
      />

      {toast && (
        <div style={{ position:'fixed', bottom:24, right:24, background:toast.type==='error'?'#2d1b1b':'#1e2d3d', border:`1px solid ${toast.type==='error'?'rgba(239,68,68,0.4)':'rgba(76,110,245,0.3)'}`, borderRadius:12, padding:'10px 18px', fontSize:12, color:toast.type==='error'?'#fca5a5':'#fff', zIndex:3000, boxShadow:'0 8px 24px rgba(0,0,0,0.5)', maxWidth:360, lineHeight:1.5 }}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}
