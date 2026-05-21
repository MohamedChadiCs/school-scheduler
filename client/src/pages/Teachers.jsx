import { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Mail, Phone, Clock, Filter, X, ChevronDown, ChevronUp } from 'lucide-react';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import ViewToggle from '../components/ui/ViewToggle.jsx';
import api from '../utils/api.js';
import Stepper, { Step } from '../components/ui/Stepper.jsx';

const ALL_DAYS = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
const DAY_SHORT = ['Sat','Sun','Mon','Tue','Wed','Thu','Fri'];

const TEACHER_COLORS = [
  '#10b981','#3b82f6','#f59e0b','#ef4444','#8b5cf6',
  '#ec4899','#06b6d4','#84cc16','#f97316','#6366f1',
  '#14b8a6','#a855f7','#f43f5e','#0ea5e9','#d97706',
];

function TeacherForm({ teacher, activities, onSave, onClose }) {
  const getAvailableDays = (t) => {
    if (!t || !t.availability) return [2,3,4,5,6];
    return t.availability.filter(a => a.available).map(a => a.dayOfWeek);
  };

  const [form, setForm] = useState({
    id: teacher?.id || null,
    name: teacher?.name || '',
    email: teacher?.email || '',
    phone: teacher?.phone || '',
    color: teacher?.color || TEACHER_COLORS[0],
    maxHoursPerDay: teacher?.maxHoursPerDay || 6,
    maxHoursPerWeek: teacher?.maxHoursPerWeek || 24,
    activityIds: teacher?.activities?.map(a => a.activityId) || [],
    availableDays: getAvailableDays(teacher),
    courseId: teacher?.courseId || '',
  });
  const [courses, setCourses] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    api.get('/courses').then(res => setCourses(res.data));
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleAct = id => set('activityIds', form.activityIds.includes(id) ? form.activityIds.filter(x => x !== id) : [...form.activityIds, id]);
  const toggleDay = i => set('availableDays', form.availableDays.includes(i) ? form.availableDays.filter(x => x !== i) : [...form.availableDays, i].sort((a,b)=>a-b));

  const canNavigateNext = (step) => {
    if (step === 1) {
      if (!form.name.trim()) {
        setErrorMsg('Please enter a full name.');
        return false;
      }
    }
    setErrorMsg('');
    return true;
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setErrorMsg('Please enter a full name.');
      return;
    }
    setSaving(true);
    try {
      if (teacher?.id) await api.put(`/teachers/${teacher.id}`, form);
      else await api.post('/teachers', form);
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
        {/* Step 1: Basic Info */}
        <Step>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Full Name</label>
                <input className="input" value={form.name} onChange={e => { set('name', e.target.value); setErrorMsg(''); }} required placeholder="e.g. John Doe" />
              </div>
              <div>
                <label className="label">Email <span className="text-white/30 font-normal text-xs">(optional)</span></label>
                <input className="input" value={form.email} onChange={e => set('email', e.target.value)} placeholder="teacher@school.com" />
              </div>
              <div>
                <label className="label">Phone</label>
                <input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+123456789" />
              </div>
              <div>
                <label className="label">Course (Optional)</label>
                <select className="select" value={form.courseId} onChange={e => set('courseId', e.target.value)}>
                  <option value="">None (Standalone)</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Teacher Color</label>
              <div className="flex flex-wrap gap-2 items-center">
                {TEACHER_COLORS.map(c => (
                  <button key={c} type="button" onClick={() => set('color', c)}
                    className="w-7 h-7 rounded-full border-2 transition-all hover:scale-110"
                    style={{ background: c, borderColor: form.color === c ? 'white' : 'transparent', boxShadow: form.color === c ? `0 0 0 3px ${c}55` : 'none' }}
                  />
                ))}
                <label
                  className="relative w-7 h-7 rounded-full border-2 cursor-pointer transition-all hover:scale-110 flex items-center justify-center"
                  title="Custom color"
                  style={{
                    background: form.color,
                    borderColor: !TEACHER_COLORS.includes(form.color) ? 'white' : 'transparent',
                    boxShadow: !TEACHER_COLORS.includes(form.color) ? `0 0 0 3px ${form.color}55` : 'none'
                  }}>
                  <span className="text-white/70 text-xs font-bold leading-none select-none">+</span>
                  <input
                    type="color"
                    className="sr-only"
                    value={form.color || '#10b981'}
                    onChange={e => set('color', e.target.value)}
                  />
                </label>
              </div>
            </div>
          </div>
        </Step>

        {/* Step 2: Subject competence */}
        <Step>
          <div className="space-y-4">
            <p className="text-xs text-white/40">Select the activities this teacher is qualified to teach:</p>
            {activities.length === 0 ? (
              <div className="text-center text-xs text-white/30 py-4">No activities created yet.</div>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1">
                {activities.map(a => {
                  const sel = form.activityIds.includes(a.id);
                  return (
                    <button type="button" key={a.id} onClick={() => toggleAct(a.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${sel ? 'bg-brand-500/20 text-brand-400 border-brand-500/40 shadow-sm' : 'bg-surface-800/50 text-surface-400 border-surface-700/50 hover:bg-surface-700/50 hover:text-white'}`}>
                      {a.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </Step>

        {/* Step 3: Work Constraints */}
        <Step>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Max Hours / Day</label>
                <input type="number" min={1} max={12} className="input" value={form.maxHoursPerDay} onChange={e => set('maxHoursPerDay', +e.target.value)} />
              </div>
              <div>
                <label className="label">Max Hours / Week</label>
                <input type="number" min={1} max={50} className="input" value={form.maxHoursPerWeek} onChange={e => set('maxHoursPerWeek', +e.target.value)} />
              </div>
            </div>

            <div>
              <label className="label">Available Days</label>
              <div className="flex gap-1">
                {ALL_DAYS.map((d, i) => {
                  const ok = form.availableDays.includes(i);
                  return (
                    <button key={i} type="button" onClick={() => toggleDay(i)}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-all ${ok ? 'bg-brand-500 text-white border-brand-600 shadow-sm shadow-brand-500/20' : 'bg-surface-50 dark:bg-surface-800/50 text-surface-600 dark:text-surface-400 border-surface-200 dark:border-surface-700/50 hover:bg-surface-100 dark:hover:bg-surface-700/50 hover:text-surface-900 dark:hover:text-white'}`}>
                      {DAY_SHORT[i]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Step>
      </Stepper>
    </div>
  );
}

export default function Teachers() {
  const [teachers, setTeachers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState(localStorage.getItem('defaultViewMode') || 'grid');
  const [expandedListIds, setExpandedListIds] = useState([]);
  const [filterCourse, setFilterCourse] = useState('all');
  const [filterActivity, setFilterActivity] = useState('all');
  const [modal, setModal] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const load = async () => {
    const [t, a, c] = await Promise.all([api.get('/teachers'), api.get('/activities'), api.get('/courses')]);
    setTeachers(t.data); setActivities(a.data); setCourses(c.data); setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const del = async (id) => { await api.delete(`/teachers/${id}`); load(); };

  const hasFilters = filterCourse !== 'all' || filterActivity !== 'all';
  const clearFilters = () => { setFilterCourse('all'); setFilterActivity('all'); setSearch(''); };
  const toggleExpand = (id) => setExpandedListIds(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);

  const filtered = teachers.filter(t => {
    const q = search.toLowerCase();
    if (q && !t.name.toLowerCase().includes(q) && !(t.email||'').toLowerCase().includes(q)) return false;
    if (filterCourse !== 'all' && t.courseId !== filterCourse) return false;
    if (filterActivity !== 'all' && !t.activityIds?.includes(filterActivity)) return false;
    return true;
  });

  return (
    <div className="animate-slide-up px-4 py-5 md:px-7 md:py-7">
      {/* Header + Filter bar — one line */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="page-title">Teachers</h1>
          <p className="text-white/40 text-sm mt-0.5">{filtered.length} of {teachers.length} teachers</p>
        </div>
        <div className="flex items-center gap-3">
          <ViewToggle viewMode={viewMode} setViewMode={setViewMode} />
          <button onClick={() => setModal({})} className="btn-primary"><Plus size={16} />Add Teacher</button>
        </div>
      </div>

      <div className="min-w-0 flex flex-wrap items-center gap-2 mb-5 p-1.5 rounded-2xl bg-surface-900/60 border border-surface-700/50">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
          <input
            className="w-full bg-transparent text-sm text-white placeholder-white/30 pl-8 pr-3 py-1.5 outline-none"
            placeholder="Search teachers…"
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
          <option value="all" className="bg-surface-900">All Activities</option>
          {activities.map(a => <option key={a.id} value={a.id} className="bg-surface-900">{a.name}</option>)}
        </select>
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
        <div className="card p-12 text-center text-white/25 text-sm">
          No teachers match the current filters.
        </div>
      ) : (
        <div className={
          viewMode === 'grid' ? "grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-5" :
          viewMode === 'compact' ? "grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3" :
          "flex flex-col gap-2 min-w-0"
        }>
          {filtered.map(t => {
            const availDays = t.availability?.filter(a => a.available).map(a => a.dayOfWeek) || [];
            return (
              <div key={t.id} className="card group hover:border-black/20 dark:border-brand-500/35 transition-all duration-200">
                <div className={`flex ${viewMode === 'list' ? 'items-center' : 'items-start justify-between mb-3'}`}>
                  <div className={`flex-1 flex ${viewMode === 'list' ? 'items-center gap-4' : 'items-center gap-3'}`}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white font-display text-sm shrink-0"
                      style={{ background: t.color || '#10b981' }}>
                      {t.name[0]}
                    </div>
                    <div className={viewMode === 'list' ? 'flex items-center flex-1 gap-4' : ''}>
                      <div className={`font-semibold text-surface-900 dark:text-white ${viewMode === 'list' ? 'text-lg' : 'text-sm'}`}>
                        {t.name}
                        {t.course && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-md font-bold" style={{ background: t.course.color+'30', color: t.course.color }}>{t.course.name}</span>}
                      </div>
                      {viewMode === 'list' ? (
                        <div className="flex items-center gap-3 text-sm text-white/50">
                          <span className="flex items-center gap-1.5"><Mail size={14}/>{t.email || <span className="italic opacity-50">no email</span>}</span>
                          {t.phone && <><span className="w-1 h-1 rounded-full bg-white/20"></span><span className="flex items-center gap-1.5"><Phone size={14}/>{t.phone}</span></>}
                          <span className="w-1 h-1 rounded-full bg-white/20"></span>
                          <span className="flex items-center gap-1.5"><Clock size={14}/>Max {t.maxHoursPerWeek}h/wk</span>
                        </div>
                      ) : (
                        <div className="text-xs text-white/35 flex items-center gap-1"><Mail size={10}/>{t.email || <span className="italic opacity-50">no email</span>}</div>
                      )}
                    </div>
                  </div>
                  <div className={`flex items-center gap-1 ${viewMode === 'list' ? 'shrink-0 ml-4' : ''}`}>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setModal(t)} className="p-1.5 rounded-lg hover:bg-black/8 dark:bg-white/8 text-surface-900/40 dark:text-white/40 hover:text-surface-900 dark:text-white transition-all"><Edit2 size={13}/></button>
                      <button onClick={() => setConfirmDel(t)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-900/40 dark:text-white/40 hover:text-red-400 transition-all"><Trash2 size={13}/></button>
                    </div>
                    {viewMode === 'list' && (
                      <button onClick={() => toggleExpand(t.id)} className="p-1.5 ml-2 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all">
                        {expandedListIds.includes(t.id) ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    )}
                  </div>
                </div>

                {(viewMode !== 'list' || expandedListIds.includes(t.id)) && (
                  <div className={viewMode === 'list' ? 'pt-2 border-t border-brand-500/15' : ''}>
                    {t.phone && <div className="text-xs text-surface-900/35 dark:text-white/35 flex items-center gap-1 mb-2"><Phone size={10}/>{t.phone}</div>}
                    <div className="flex items-center gap-1 text-xs text-surface-900/35 dark:text-white/35 mb-3"><Clock size={10}/>Max {t.maxHoursPerDay}h/day · {t.maxHoursPerWeek}h/week</div>

                    {/* 7-day availability */}
                    <div className="flex gap-1 mb-3">
                      {ALL_DAYS.map((d, i) => {
                        const ok = availDays.includes(i);
                        return (
                          <div key={i} style={{
                            flex: 1, textAlign: 'center', padding: '3px 0', borderRadius: 5, fontSize: 8, fontWeight: 700,
                            background: ok ? 'rgba(245,158,11,0.15)' : 'rgba(255,255,255,0.03)',
                            color: ok ? '#fbbf24' : 'rgba(255,255,255,0.15)',
                          }}>
                            {DAY_SHORT[i]}</div>
                        );
                      })}
                    </div>

                    {t.activities?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {t.activities.map(ta => (
                          <span key={ta.id} className="px-2 py-0.5 rounded-lg text-xs font-semibold"
                            style={{ background: (ta.activity?.color||'#6366f1')+'20', color: ta.activity?.color||'#6366f1' }}>
                            {ta.activity?.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? 'Edit Teacher' : 'Add Teacher'} size="lg">
        <TeacherForm teacher={modal?.id ? modal : null} activities={activities}
          onSave={() => { setModal(null); load(); }} onClose={() => setModal(null)} />
      </Modal>

      {confirmDel && (
        <Modal open onClose={() => setConfirmDel(null)} title="Delete Teacher" size="sm">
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
