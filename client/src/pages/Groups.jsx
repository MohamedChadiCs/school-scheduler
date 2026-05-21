import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Users, Clock, Search, X, ChevronDown, ChevronUp } from 'lucide-react';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import ViewToggle from '../components/ui/ViewToggle.jsx';
import api from '../utils/api.js';
import Stepper, { Step } from '../components/ui/Stepper.jsx';

const ALL_DAYS = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
const DAY_SHORT = ['Sat','Sun','Mon','Tue','Wed','Thu','Fri'];

function GroupForm({ group, activities, teachers, onSave, onClose }) {
  const parseAllowedDays = (str) => {
    if (Array.isArray(str)) return str;
    try { return JSON.parse(str); } catch { return [2,3,4,5,6]; }
  };

  const [form, setForm] = useState({
    id: group?.id || null,
    name: group?.name || '',
    level: group?.level || '',
    studentCount: group?.studentCount || 30,
    allowedDays: parseAllowedDays(group?.allowedDays) || [2,3,4,5,6],
    allowedStart: group?.allowedStart || '08:00',
    allowedEnd: group?.allowedEnd || '17:00',
    weeklyHoursLimit: group?.weeklyHoursLimit || 40,
    weeklyRequirements: group?.weeklyRequirements?.map(r => ({
      activityId: r.activityId, sessionsPerWeek: r.sessionsPerWeek
    })) || [],
    mainTeacherId: group?.mainTeacherId || '',
    mainSessionHours: group?.mainSessionHours || 0,
    courseId: group?.courseId || '',
    category: group?.category || 'kids',
  });
  const [courses, setCourses] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    api.get('/courses').then(res => setCourses(res.data));
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleDay = (i) => set('allowedDays', form.allowedDays.includes(i)
    ? form.allowedDays.filter(x => x !== i)
    : [...form.allowedDays, i].sort((a,b) => a-b)
  );
  const getReq = (aid) => form.weeklyRequirements.find(r => r.activityId === aid)?.sessionsPerWeek || 0;
  const setReq = (aid, n) => set('weeklyRequirements',
    n === 0
      ? form.weeklyRequirements.filter(r => r.activityId !== aid)
      : form.weeklyRequirements.find(r => r.activityId === aid)
        ? form.weeklyRequirements.map(r => r.activityId === aid ? { ...r, sessionsPerWeek: n } : r)
        : [...form.weeklyRequirements, { activityId: aid, sessionsPerWeek: n }]
  );

  const canNavigateNext = (step) => {
    if (step === 1) {
      if (!form.name.trim()) {
        setErrorMsg('Please enter a group name.');
        return false;
      }
    }
    setErrorMsg('');
    return true;
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setErrorMsg('Please enter a group name.');
      return;
    }
    setSaving(true);
    try {
      if (group?.id) await api.put(`/groups/${group.id}`, form);
      else await api.post('/groups', form);
      onSave();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'An error occurred while saving.');
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold animate-shake">
          {errorMsg}
        </div>
      )}

      <Stepper
        initialStep={1}
        saving={saving}
        onClose={onClose}
        canNavigateNext={canNavigateNext}
        onFinalStepCompleted={handleSubmit}
        nextButtonText="Next"
        backButtonText="Back"
      >
        {/* Step 1: Basic details */}
        <Step>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Group Name</label>
                <input className="input" value={form.name} onChange={e => { set('name', e.target.value); setErrorMsg(''); }} required placeholder="e.g. 1AS" />
              </div>
              <div>
                <label className="label">Level / Year</label>
                <input className="input" value={form.level} onChange={e => set('level', e.target.value)} placeholder="e.g. Year 1" />
              </div>
              <div>
                <label className="label">Category</label>
                <select className="select" value={form.category} onChange={e => set('category', e.target.value)}>
                  <option value="kids">Kids</option>
                  <option value="juniors">Juniors</option>
                  <option value="teen">Teen</option>
                  <option value="seniors">Seniors</option>
                  <option value="adults">Adults</option>
                </select>
              </div>
              <div>
                <label className="label">Course (Optional)</label>
                <select className="select" value={form.courseId} onChange={e => set('courseId', e.target.value)}>
                  <option value="">None (Standalone)</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Students count</label>
                <input type="number" min={1} className="input" value={form.studentCount} onChange={e => set('studentCount', +e.target.value)} />
              </div>
            </div>
          </div>
        </Step>

        {/* Step 2: Allowed Timings & Days */}
        <Step>
          <div className="space-y-4">
            <div>
              <label className="label">Allowed Study Days</label>
              <div className="flex gap-1.5">
                {ALL_DAYS.map((d, i) => {
                  const ok = form.allowedDays.includes(i);
                  return (
                    <button key={i} type="button" onClick={() => toggleDay(i)}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-all ${
                        ok ? 'bg-brand-500 text-white border-brand-600 shadow-sm shadow-brand-500/20' : 'bg-surface-50 dark:bg-surface-800/50 text-surface-600 dark:text-surface-400 border-surface-200 dark:border-surface-700/50 hover:bg-surface-100 dark:hover:bg-surface-700/50 hover:text-surface-900 dark:hover:text-white'
                      }`}
                    >
                      {DAY_SHORT[i]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="label">Start Time</label>
                <input type="time" className="input" value={form.allowedStart} onChange={e => set('allowedStart', e.target.value)} />
              </div>
              <div>
                <label className="label">End Time</label>
                <input type="time" className="input" value={form.allowedEnd} onChange={e => set('allowedEnd', e.target.value)} />
              </div>
              <div>
                <label className="label">Hours/Wk Limit</label>
                <input type="number" min={1} max={60} className="input" value={form.weeklyHoursLimit} onChange={e => set('weeklyHoursLimit', +e.target.value)} />
              </div>
            </div>
          </div>
        </Step>

        {/* Step 3: Requirements & main teacher */}
        <Step>
          <div className="space-y-4">
            {/* Main Teacher Box */}
            <div className="p-3.5 rounded-xl border border-brand-500/20 bg-brand-500/5 space-y-3">
              <h3 className="font-bold text-xs text-brand-500 dark:text-brand-400 uppercase tracking-wider">Main Teacher (Auto-Scheduled)</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label text-[10px]">Select Teacher</label>
                  <div className="relative">
                    {form.mainTeacherId && (() => {
                      const sel = teachers.find(t => t.id === form.mainTeacherId);
                      return sel ? (
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full z-10 pointer-events-none"
                          style={{ background: sel.color || '#10b981' }} />
                      ) : null;
                    })()}
                    <select
                      className="bg-surface-900 text-sm text-white/70 border-none outline-none cursor-pointer px-2 py-1.5 rounded-lg hover:bg-white/6 transition-colors"
                      style={{ paddingLeft: form.mainTeacherId ? '1.75rem' : '0.75rem' }}
                      value={form.mainTeacherId}
                      onChange={e => set('mainTeacherId', e.target.value)}
                    >
                      <option value="">— None —</option>
                      {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label text-[10px]">Weekly Hours</label>
                  <input type="number" min={0} max={40} className="input" value={form.mainSessionHours} onChange={e => set('mainSessionHours', +e.target.value)} disabled={!form.mainTeacherId} />
                </div>
              </div>
            </div>

            <div>
              <label className="label">Weekly Activity Requirements</label>
              {activities.length === 0 ? (
                <div className="text-center text-xs text-white/30 py-4">No activities created yet.</div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {activities.map(a => {
                    const n = getReq(a.id);
                    return (
                      <div key={a.id} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/4 dark:bg-white/4 border border-black/8 dark:border-brand-500/20">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: a.color }} />
                        <span className="flex-1 text-xs text-surface-900/65 dark:text-white/65 truncate">{a.name}</span>
                        <button type="button" onClick={() => setReq(a.id, Math.max(0, n-1))}
                          className="w-6 h-6 rounded bg-black/8 dark:bg-white/8 hover:bg-black/15 dark:bg-white/15 text-surface-900/60 dark:text-white/60 hover:text-surface-900 dark:text-white flex items-center justify-center transition-all text-xs font-bold">−</button>
                        <span className={`w-5 text-center text-xs font-bold font-mono ${n > 0 ? 'text-surface-900 dark:text-white' : 'text-surface-900/20 dark:text-white/20'}`}>{n}</span>
                        <button type="button" onClick={() => setReq(a.id, n+1)}
                          className="w-6 h-6 rounded bg-black/8 dark:bg-white/8 hover:bg-black/15 dark:bg-white/15 text-surface-900/60 dark:text-white/60 hover:text-surface-900 dark:text-white flex items-center justify-center transition-all text-xs font-bold">+</button>
                        <span className="text-[10px] text-surface-900/30 dark:text-white/30 w-12 text-right">{n > 0 ? `${n}×/wk` : ''}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </Step>
      </Stepper>
    </div>
  );
}

export default function Groups() {
  const [groups, setGroups] = useState([]);
  const [activities, setActivities] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState(localStorage.getItem('defaultViewMode') || 'grid');
  const [expandedListIds, setExpandedListIds] = useState([]);
  const [filterCourse, setFilterCourse] = useState('all');
  const [filterActivity, setFilterActivity] = useState('all');
  const [filterTeacher, setFilterTeacher] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [modal, setModal] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const load = async () => {
    const [g, a, t, c] = await Promise.all([api.get('/groups'), api.get('/activities'), api.get('/teachers'), api.get('/courses')]);
    setGroups(g.data); setActivities(a.data); setTeachers(t.data); setCourses(c.data); setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const del = async (id) => { await api.delete(`/groups/${id}`); load(); };

  const hasFilters = filterCourse !== 'all' || filterActivity !== 'all' || filterTeacher !== '' || filterCategory !== 'all';
  const clearFilters = () => { setFilterCourse('all'); setFilterActivity('all'); setFilterTeacher(''); setFilterCategory('all'); setSearch(''); };
  const toggleExpand = (id) => setExpandedListIds(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);

  const filtered = groups.filter(g => {
    const q = search.toLowerCase();
    if (q && !g.name.toLowerCase().includes(q) && !(g.level||'').toLowerCase().includes(q)) return false;
    if (filterCourse !== 'all' && g.courseId !== filterCourse) return false;
    if (filterActivity !== 'all' && !g.weeklyRequirements?.some(r => r.activityId === filterActivity && r.sessionsPerWeek > 0)) return false;
    if (filterCategory !== 'all' && g.category !== filterCategory) return false;
    if (filterTeacher.trim()) {
      const tq = filterTeacher.trim().toLowerCase();
      const mainTeacher = teachers.find(t => t.id === g.mainTeacherId);
      if (!mainTeacher?.name.toLowerCase().includes(tq)) return false;
    }
    return true;
  });

  const parseAllowedDays = (str) => {
    if (Array.isArray(str)) return str;
    try { return JSON.parse(str); } catch { return [2,3,4,5,6]; }
  };

  return (
    <div className="animate-slide-up px-4 py-5 md:px-7 md:py-7">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="page-title">Groups / Classes</h1>
          <p className="text-white/40 text-sm mt-1">{filtered.length} of {groups.length} groups</p>
        </div>
        <div className="flex items-center gap-3">
          <ViewToggle viewMode={viewMode} setViewMode={setViewMode} />
          <button onClick={() => setModal({})} className="btn-primary"><Plus size={16} />Add Group</button>
        </div>
      </div>

      {/* Search + Filters — compact single line */}
      <div className="min-w-0 flex flex-wrap items-center gap-2 mb-5 p-1.5 rounded-2xl bg-surface-900/60 border border-surface-700/50">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
          <input
            className="w-full bg-transparent text-sm text-white placeholder-white/30 pl-8 pr-3 py-1.5 outline-none"
            placeholder="Search groups…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="w-px h-5 bg-white/10" />
        <select
          className="bg-transparent text-sm text-white/70 border-none outline-none cursor-pointer px-2 py-1.5 rounded-lg hover:bg-white/6 transition-colors"
          value={filterCourse} onChange={e => setFilterCourse(e.target.value)}
        >
          <option value="all" className="bg-surface-900">All Courses</option>
          {courses.map(c => <option key={c.id} value={c.id} className="bg-surface-900">{c.name}</option>)}
        </select>
        <div className="w-px h-5 bg-white/10" />
        <select
          className="bg-transparent text-sm text-white/70 border-none outline-none cursor-pointer px-2 py-1.5 rounded-lg hover:bg-white/6 transition-colors"
          value={filterActivity} onChange={e => setFilterActivity(e.target.value)}
        >
          <option value="all" className="bg-surface-900">Any required activity</option>
          {activities.map(a => <option key={a.id} value={a.id} className="bg-surface-900">{a.name}</option>)}
        </select>
        <select
          className="bg-surface-900 text-sm text-white/70 border-none outline-none cursor-pointer px-2 py-1.5 rounded-lg hover:bg-white/6 transition-colors"
          value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
        >
          <option value="all">All Categories</option>
          <option value="kids">Kids</option>
          <option value="juniors">Juniors</option>
          <option value="teen">Teen</option>
          <option value="seniors">Seniors</option>
          <option value="adults">Adults</option>
        </select>
        <div className="w-px h-5 bg-white/10" />
        <div className="relative" style={{ minWidth: 160 }}>
          <input
            className="w-full bg-transparent text-sm text-white placeholder-white/30 pl-3 pr-3 py-1.5 outline-none"
            placeholder="Main teacher name…"
            value={filterTeacher}
            onChange={e => setFilterTeacher(e.target.value)}
          />
        </div>
        {(hasFilters || search) && (
          <>
            <div className="w-px h-5 bg-white/10" />
            <button
              onClick={clearFilters}
              className="flex items-center gap-1 text-xs text-white/40 hover:text-white/80 px-2 py-1.5 rounded-lg hover:bg-white/6 transition-all"
            >
              <X size={11} /> Clear
            </button>
          </>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center text-white/25 text-sm">No groups match the current filters.</div>
      ) : (
        <div className={
          viewMode === 'grid' ? "grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-5" :
          viewMode === 'compact' ? "grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3" :
          "flex flex-col gap-2 min-w-0"
        }>
          {filtered.map(g => {
            const allowedDays = parseAllowedDays(g.allowedDays);
            return (
              <div key={g.id} className="card group hover:border-black/20 dark:border-brand-500/35 transition-all duration-200">
                <div className={`flex ${viewMode === 'list' ? 'items-center' : 'items-start justify-between mb-3'}`}>
                  <div className={`flex-1 flex ${viewMode === 'list' ? 'items-center gap-4' : 'flex-col'}`}>
                    <div className={`font-display font-bold text-surface-900 dark:text-white ${viewMode === 'list' ? 'text-lg' : 'text-3xl'}`}>
                      {g.name}
                      {g.course && <span className="ml-3 align-middle text-[10px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider" style={{ background: g.course.color+'25', color: g.course.color }}>{g.course.name}</span>}
                    </div>
                    {viewMode === 'list' ? (
                      <div className="flex items-center gap-3 text-sm text-white/50">
                        <span>{g.level}</span>
                        <span className="w-1 h-1 rounded-full bg-white/20"></span>
                        <span className="flex items-center gap-1.5"><Users size={14}/> {g.studentCount}</span>
                        <span className="w-1 h-1 rounded-full bg-white/20"></span>
                        <span className="flex items-center gap-1.5"><Clock size={14}/> {g.allowedStart}–{g.allowedEnd}</span>
                      </div>
                    ) : (
                      <div className="text-xs text-surface-900/40 dark:text-white/40 mt-1">{g.level}</div>
                    )}
                  </div>
                  <div className={`flex items-center gap-1 ${viewMode === 'list' ? 'shrink-0 ml-4' : ''}`}>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setModal(g)} className="p-1.5 rounded-lg hover:bg-black/8 dark:bg-white/8 text-surface-900/40 dark:text-white/40 hover:text-surface-900 dark:text-white transition-all"><Edit2 size={13} /></button>
                      <button onClick={() => setConfirmDel(g)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-900/40 dark:text-white/40 hover:text-red-400 transition-all"><Trash2 size={13} /></button>
                    </div>
                    {viewMode === 'list' && (
                      <button onClick={() => toggleExpand(g.id)} className="p-1.5 ml-2 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all">
                        {expandedListIds.includes(g.id) ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    )}
                  </div>
                </div>

                {(viewMode !== 'list' || expandedListIds.includes(g.id)) && (
                  <div className={viewMode === 'list' ? 'pt-2 border-t border-brand-500/15' : ''}>
                    <div className="flex items-center gap-3 text-xs text-surface-900/50 dark:text-white/50 mb-3">
                      <span className="flex items-center gap-1"><Users size={11} />{g.studentCount}</span>
                      <span className="flex items-center gap-1"><Clock size={11} />{g.allowedStart}–{g.allowedEnd}</span>
                    </div>

                    {/* Day pills */}
                    <div className="flex gap-1.5 mb-3">
                      {ALL_DAYS.map((d, i) => {
                        const ok = allowedDays.includes(i);
                        return (
                          <div key={i} style={{
                            flex: 1, textAlign: 'center', padding: '3px 0', borderRadius: 6,
                            fontSize: 8, fontWeight: 700,
                            background: ok ? 'rgba(245,158,11,0.15)' : 'rgba(255,255,255,0.03)',
                            color: ok ? '#fbbf24' : 'rgba(255,255,255,0.15)',
                          }}>
                            {DAY_SHORT[i]}
                          </div>
                        );
                      })}
                    </div>

                    {g.weeklyRequirements?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {g.weeklyRequirements.map(r => {
                          const a = activities.find(x => x.id === r.activityId);
                          return a ? (
                            <span key={r.activityId} style={{
                              background: a.color + '18', color: a.color,
                              border: `1px solid ${a.color}30`,
                              padding: '2px 8px', borderRadius: 7, fontSize: 10, fontWeight: 600
                            }}>
                              <b>{r.sessionsPerWeek}×</b> {a.name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}

                    {g.mainTeacherId && g.mainSessionHours > 0 && (
                      <div className="mt-2 pt-2 border-t border-black/5 dark:border-brand-500/15">
                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-brand-500/10 text-brand-500 text-[10px] font-bold">
                          ★ Main Teacher: {teachers.find(t => t.id === g.mainTeacherId)?.name} ({g.mainSessionHours}h)
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? 'Edit Group' : 'New Group'} size="lg">
        <GroupForm group={modal?.id ? modal : null} activities={activities} teachers={teachers}
          onSave={() => { setModal(null); load(); }} onClose={() => setModal(null)} />
      </Modal>

      {confirmDel && (
        <Modal open onClose={() => setConfirmDel(null)} title="Delete Group" size="sm">
          <p className="text-surface-900/60 dark:text-white/60 text-sm mb-5">Delete "{confirmDel.name}"? Their scheduled sessions will also be removed.</p>
          <div className="flex gap-3">
            <button onClick={() => setConfirmDel(null)} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button onClick={() => { del(confirmDel.id); setConfirmDel(null); }} className="btn-danger flex-1 justify-center">
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
