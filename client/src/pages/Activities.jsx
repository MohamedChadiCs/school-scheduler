import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Clock, Users } from 'lucide-react';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import api from '../utils/api.js';

const COLORS = ['#3b82f6','#8b5cf6','#ef4444','#10b981','#f59e0b','#ec4899','#14b8a6','#f97316','#6366f1','#06b6d4','#84cc16','#a855f7'];

function ActivityForm({ activity, onSave, onClose }) {
  const [form, setForm] = useState({
    id: activity?.id || null,
    name: activity?.name || '',
    color: activity?.color || '#6366f1',
    durationMinutes: activity?.durationMinutes || 60,
    description: activity?.description || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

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
        <div className="flex gap-2 flex-wrap">
          {COLORS.map(c => (
            <button key={c} type="button" onClick={() => set('color', c)}
              className="w-8 h-8 rounded-lg transition-all"
              style={{ background: c, transform: form.color === c ? 'scale(1.2)' : 'scale(1)', outline: form.color === c ? '3px solid #fff' : 'none', outlineOffset: 2 }} />
          ))}
        </div>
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
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const load = async () => {
    const [a, t] = await Promise.all([api.get('/activities'), api.get('/teachers')]);
    setActivities(a.data); setTeachers(t.data); setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const del = async (id) => { await api.delete(`/activities/${id}`); load(); };

  return (
    <div style={{ padding: 28 }} className="animate-slide-up">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Activities</h1>
          <p className="text-surface-900/40 dark:text-white/40 text-sm mt-1">{activities.length} activities defined</p>
        </div>
        <button onClick={() => setModal({})} className="btn-primary"><Plus size={16} />Add Activity</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {activities.map(a => {
            const tc = teachers.filter(t => t.activities?.some(ta => ta.activityId === a.id)).length;
            return (
              <div key={a.id} className="card group hover:border-black/20 dark:border-white/20 transition-all duration-200 hover:-translate-y-0.5">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: a.color+'22', border: `2px solid ${a.color}40` }}>
                    <div className="w-3 h-3 rounded-full" style={{ background: a.color }} />
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setModal(a)} className="p-1.5 rounded-lg hover:bg-black/8 dark:bg-white/8 text-surface-900/40 dark:text-white/40 hover:text-surface-900 dark:text-white transition-all"><Edit2 size={13}/></button>
                    <button onClick={() => setConfirmDel(a)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-900/40 dark:text-white/40 hover:text-red-400 transition-all"><Trash2 size={13}/></button>
                  </div>
                </div>
                <div className="font-display font-semibold text-surface-900 dark:text-white mb-1">{a.name}</div>
                {a.description && <div className="text-xs text-surface-900/40 dark:text-white/40 mb-2 line-clamp-2">{a.description}</div>}
                <div className="flex items-center gap-3 text-xs text-surface-900/40 dark:text-white/40">
                  <span className="flex items-center gap-1"><Clock size={10}/>{a.durationMinutes}min</span>
                  <span className="flex items-center gap-1"><Users size={10}/>{tc} teacher{tc!==1?'s':''}</span>
                </div>
                <div className="mt-2.5 h-1 rounded-full" style={{ background: a.color+'30' }}>
                  <div className="h-full rounded-full transition-all" style={{ background: a.color, width:`${Math.min(100,tc*20)}%` }} />
                </div>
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
