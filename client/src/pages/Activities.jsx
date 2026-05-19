import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Clock, Users, Search, X, ChevronDown, ChevronUp } from 'lucide-react';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import ViewToggle from '../components/ui/ViewToggle.jsx';
import api from '../utils/api.js';

const COLORS = ['#3b82f6','#8b5cf6','#ef4444','#10b981','#f59e0b','#ec4899','#14b8a6','#f97316','#6366f1','#06b6d4','#84cc16','#a855f7'];

function ActivityForm({ activity, onSave, onClose }) {
  const [form, setForm] = useState({
    id: activity?.id || null,
    name: activity?.name || '',
    color: activity?.color || '#6366f1',
    durationMinutes: activity?.durationMinutes || 60,
    description: activity?.description || '',
    courseId: activity?.courseId || '',
  });
  const [courses, setCourses] = useState([]);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    api.get('/courses').then(res => setCourses(res.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (activity?.id) await api.put(`/activities/${activity.id}`, form);
      else await api.post('/activities', form);
      onSave();
    } finally { setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Activity Name</label>
        <input className="input" value={form.name} onChange={e => set('name', e.target.value)} required placeholder="e.g. Robotics" />
      </div>
      <div>
        <label className="label">Color</label>
        <div className="flex gap-2 flex-wrap items-center">
          {COLORS.map(c => (
            <button key={c} type="button" onClick={() => set('color', c)}
              className="w-8 h-8 rounded-lg transition-all"
              style={{ background: c, transform: form.color === c ? 'scale(1.2)' : 'scale(1)', outline: form.color === c ? '3px solid #fff' : 'none', outlineOffset: 2 }} />
          ))}
          <label
            className="relative w-8 h-8 rounded-lg cursor-pointer transition-all hover:scale-110 flex items-center justify-center"
            title="Custom color"
            style={{
              background: form.color,
              transform: !COLORS.includes(form.color) ? 'scale(1.2)' : 'scale(1)',
              outline: !COLORS.includes(form.color) ? '3px solid #fff' : 'none',
              outlineOffset: 2
            }}>
            <span className="text-white/70 text-xs font-bold leading-none select-none">+</span>
            <input
              type="color"
              className="sr-only"
              value={form.color || '#6366f1'}
              onChange={e => set('color', e.target.value)}
            />
          </label>
        </div>
      </div>
      <div>
        <label className="label">Course (Optional)</label>
        <select className="select" value={form.courseId} onChange={e => set('courseId', e.target.value)}>
          <option value="">None (Standalone)</option>
          {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Duration (minutes)</label>
        <input type="number" min={30} max={180} step={15} className="input" value={form.durationMinutes} onChange={e => set('durationMinutes', +e.target.value)} />
      </div>
      <div>
        <label className="label">Description (optional)</label>
        <textarea className="input resize-none" rows={2} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Brief description..." />
      </div>
      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
        <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
          {saving ? <Spinner size="sm" /> : (activity?.id ? 'Update' : 'Create')}
        </button>
      </div>
    </form>
  );
}

export default function Activities() {
  const [activities, setActivities] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState(localStorage.getItem('defaultViewMode') || 'grid');
  const [expandedListIds, setExpandedListIds] = useState([]);
  const [filterCourse, setFilterCourse] = useState('all');
  const [filterTeacher, setFilterTeacher] = useState('');
  const [modal, setModal] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const load = async () => {
    const [a, t, c] = await Promise.all([api.get('/activities'), api.get('/teachers'), api.get('/courses')]);
    setActivities(a.data); setTeachers(t.data); setCourses(c.data); setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const del = async (id) => { await api.delete(`/activities/${id}`); load(); };

  const hasFilters = filterCourse !== 'all' || filterTeacher !== '';
  const clearFilters = () => { setFilterCourse('all'); setFilterTeacher(''); setSearch(''); };
  const toggleExpand = (id) => setExpandedListIds(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);

  const filtered = activities.filter(a => {
    const q = search.toLowerCase();
    if (q && !a.name.toLowerCase().includes(q) && !(a.description||'').toLowerCase().includes(q)) return false;
    if (filterCourse !== 'all' && a.courseId !== filterCourse) return false;
    if (filterTeacher.trim()) {
      const tq = filterTeacher.trim().toLowerCase();
      const teaches = teachers.some(t =>
        t.activityIds?.includes(a.id) && t.name.toLowerCase().includes(tq)
      );
      if (!teaches) return false;
    }
    return true;
  });

  return (
    <div className="animate-slide-up px-4 py-5 md:px-7 md:py-7">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="page-title">Activities</h1>
          <p className="text-white/40 text-sm mt-1">{filtered.length} of {activities.length} activities</p>
        </div>
        <div className="flex items-center gap-3">
          <ViewToggle viewMode={viewMode} setViewMode={setViewMode} />
          <button onClick={() => setModal({})} className="btn-primary"><Plus size={16} />Add Activity</button>
        </div>
      </div>

      {/* Search + Filters — compact single line */}
      <div className="min-w-0 flex flex-wrap items-center gap-2 mb-5 p-1.5 rounded-2xl bg-surface-900/60 border border-surface-700/50">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
          <input
            className="w-full bg-transparent text-sm text-white placeholder-white/30 pl-8 pr-3 py-1.5 outline-none"
            placeholder="Search activities…"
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
        <div className="relative" style={{ minWidth: 160 }}>
          <input
            className="w-full bg-transparent text-sm text-white placeholder-white/30 pl-3 pr-3 py-1.5 outline-none"
            placeholder="Teacher name…"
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
        <div className="card p-12 text-center text-white/25 text-sm">No activities match the current filters.</div>
      ) : (
        <div className={
          viewMode === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5" :
          viewMode === 'compact' ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2 md:gap-3" :
          "flex flex-col gap-2 min-w-0"
        }>
          {filtered.map(a => {
            const tc = teachers.filter(t => t.activities?.some(ta => ta.activityId === a.id)).length;
            return (
              <div key={a.id} className="card group hover:border-black/20 dark:border-brand-500/35 transition-all duration-200">
                <div className={`flex ${viewMode === 'list' ? 'items-center' : 'items-start justify-between mb-3'}`}>
                  <div className={`flex-1 flex ${viewMode === 'list' ? 'items-center gap-4' : 'flex-col'}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: a.color+'22', border: `2px solid ${a.color}40` }}>
                        <div className="w-3 h-3 rounded-full" style={{ background: a.color }} />
                      </div>
                      <div className={`font-display font-semibold text-surface-900 dark:text-white ${viewMode === 'list' ? 'text-lg' : 'mb-1'}`}>{a.name}</div>
                    </div>
                    {viewMode === 'list' && (
                      <div className="flex items-center gap-3 text-sm text-white/50">
                        <span className="flex items-center gap-1"><Clock size={14}/>{a.durationMinutes}min</span>
                        <span className="w-1 h-1 rounded-full bg-white/20"></span>
                        <span className="flex items-center gap-1"><Users size={14}/>{tc} teacher{tc!==1?'s':''}</span>
                      </div>
                    )}
                  </div>
                  <div className={`flex items-center gap-1 ${viewMode === 'list' ? 'shrink-0 ml-4' : ''}`}>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setModal(a)} className="p-1.5 rounded-lg hover:bg-black/8 dark:bg-white/8 text-surface-900/40 dark:text-white/40 hover:text-surface-900 dark:text-white transition-all"><Edit2 size={13}/></button>
                      <button onClick={() => setConfirmDel(a)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-900/40 dark:text-white/40 hover:text-red-400 transition-all"><Trash2 size={13}/></button>
                    </div>
                    {viewMode === 'list' && (
                      <button onClick={() => toggleExpand(a.id)} className="p-1.5 ml-2 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all">
                        {expandedListIds.includes(a.id) ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    )}
                  </div>
                </div>
                
                {(viewMode !== 'list' || expandedListIds.includes(a.id)) && (
                  <div className={viewMode === 'list' ? 'pt-2 mt-2 border-t border-brand-500/15' : ''}>
                    {a.description && <div className="text-xs text-surface-900/40 dark:text-white/40 mb-2 line-clamp-2">{a.description}</div>}
                    <div className="flex items-center gap-3 text-xs text-surface-900/40 dark:text-white/40">
                      <span className="flex items-center gap-1"><Clock size={10}/>{a.durationMinutes}min</span>
                      <span className="flex items-center gap-1"><Users size={10}/>{tc} teacher{tc!==1?'s':''}</span>
                    </div>
                    <div className="mt-2.5 h-1 rounded-full" style={{ background: a.color+'30' }}>
                      <div className="h-full rounded-full transition-all" style={{ background: a.color, width:`${Math.min(100,tc*20)}%` }} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? 'Edit Activity' : 'New Activity'}>
        <ActivityForm activity={modal?.id ? modal : null} onSave={() => { setModal(null); load(); }} onClose={() => setModal(null)} />
      </Modal>

      {confirmDel && (
        <Modal open onClose={() => setConfirmDel(null)} title="Delete Activity" size="sm">
          <p className="text-surface-900/60 dark:text-white/60 text-sm mb-5">Delete "{confirmDel.name}"? Group requirements and sessions using this activity will also be removed.</p>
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
