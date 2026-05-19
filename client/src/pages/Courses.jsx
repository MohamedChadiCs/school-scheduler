import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import ViewToggle from '../components/ui/ViewToggle.jsx';
import api from '../utils/api.js';

const COLORS = ['#3b82f6','#8b5cf6','#ef4444','#10b981','#f59e0b','#ec4899','#14b8a6','#f97316','#6366f1','#06b6d4','#84cc16','#a855f7'];

function CourseForm({ course, onSave, onClose }) {
  const [form, setForm] = useState({
    id: course?.id || null,
    name: course?.name || '',
    color: course?.color || '#3b82f6',
    description: course?.description || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (course?.id) await api.put(`/courses/${course.id}`, form);
      else await api.post('/courses', form);
      onSave();
    } finally { setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Course Name</label>
        <input className="input" value={form.name} onChange={e => set('name', e.target.value)} required placeholder="e.g. English, Français" />
      </div>
      <div>
        <label className="label">Color</label>
        <div className="flex gap-2 flex-wrap">
          {COLORS.map(c => (
            <button key={c} type="button" onClick={() => set('color', c)}
              className="w-8 h-8 rounded-lg transition-all"
              style={{ background: c, transform: form.color === c ? 'scale(1.2)' : 'scale(1)', outline: form.color === c ? '3px solid #fff' : 'none', outlineOffset: 2 }} />
          ))}
        </div>
      </div>
      <div>
        <label className="label">Description (optional)</label>
        <textarea className="input resize-none" rows={2} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Brief description..." />
      </div>
      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
        <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
          {saving ? <Spinner size="sm" /> : (course?.id ? 'Update' : 'Create')}
        </button>
      </div>
    </form>
  );
}

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState(localStorage.getItem('defaultViewMode') || 'grid');
  const [expandedListIds, setExpandedListIds] = useState([]);
  const [modal, setModal] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const load = async () => {
    const res = await api.get('/courses');
    setCourses(res.data); setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const del = async (id) => { await api.delete(`/courses/${id}`); load(); };
  const toggleExpand = (id) => setExpandedListIds(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);

  return (
    <div className="animate-slide-up px-4 py-5 md:px-7 md:py-7">
      <div className="flex flex-wrap items-center justify-between mb-6 gap-y-3">
        <div>
          <h1 className="page-title">Courses</h1>
          <p className="text-surface-900/40 dark:text-white/40 text-sm mt-1">{courses.length} courses defined</p>
        </div>
        <div className="flex items-center gap-3">
          <ViewToggle viewMode={viewMode} setViewMode={setViewMode} />
          <button onClick={() => setModal({})} className="btn-primary"><Plus size={16} />Add Course</button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : (
        <div className={
          viewMode === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5" :
          viewMode === 'compact' ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2 md:gap-3" :
          "flex flex-col gap-2 min-w-0"
        }>
          {courses.map(c => (
              <div key={c.id} className="card group hover:border-black/20 dark:border-brand-500/35 transition-all duration-200">
                <div className={`flex ${viewMode === 'list' ? 'items-center' : 'items-start justify-between mb-3'}`}>
                  <div className={`flex-1 flex ${viewMode === 'list' ? 'items-center gap-4' : 'flex-col'}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: c.color+'22', border: `2px solid ${c.color}40`, color: c.color }}>
                        <BookOpen size={20} />
                      </div>
                      <div className={`font-display font-semibold text-surface-900 dark:text-white ${viewMode === 'list' ? 'text-lg' : 'mb-1'}`}>{c.name}</div>
                    </div>
                  </div>
                  <div className={`flex items-center gap-1 ${viewMode === 'list' ? 'shrink-0 ml-4' : ''}`}>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setModal(c)} className="p-1.5 rounded-lg hover:bg-black/8 dark:bg-white/8 text-surface-900/40 dark:text-white/40 hover:text-surface-900 dark:text-white transition-all"><Edit2 size={13}/></button>
                      <button onClick={() => setConfirmDel(c)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-900/40 dark:text-white/40 hover:text-red-400 transition-all"><Trash2 size={13}/></button>
                    </div>
                    {viewMode === 'list' && (
                      <button onClick={() => toggleExpand(c.id)} className="p-1.5 ml-2 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all">
                        {expandedListIds.includes(c.id) ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    )}
                  </div>
                </div>
              
              {(viewMode !== 'list' || expandedListIds.includes(c.id)) && (
                <div className={viewMode === 'list' ? 'pt-2 mt-2 border-t border-brand-500/15' : ''}>
                  {c.description && <div className="text-xs text-surface-900/40 dark:text-white/40 mb-2 line-clamp-2">{c.description}</div>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? 'Edit Course' : 'New Course'}>
        <CourseForm course={modal?.id ? modal : null} onSave={() => { setModal(null); load(); }} onClose={() => setModal(null)} />
      </Modal>

      {confirmDel && (
        <Modal open onClose={() => setConfirmDel(null)} title="Delete Course" size="sm">
          <p className="text-surface-900/60 dark:text-white/60 text-sm mb-5">Delete "{confirmDel.name}"? This course will be unassigned from all associated teachers, groups, and activities.</p>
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
