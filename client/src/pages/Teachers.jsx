import { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Mail, Phone, Clock } from 'lucide-react';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import api from '../utils/api.js';

const ALL_DAYS = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
const DAY_SHORT = ['Sat','Sun','Mon','Tue','Wed','Thu','Fri'];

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
    maxHoursPerDay: teacher?.maxHoursPerDay || 6,
    maxHoursPerWeek: teacher?.maxHoursPerWeek || 24,
    activityIds: teacher?.activities?.map(a => a.activityId) || [],
    availableDays: getAvailableDays(teacher),
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleAct = id => set('activityIds', form.activityIds.includes(id) ? form.activityIds.filter(x => x !== id) : [...form.activityIds, id]);
  const toggleDay = i => set('availableDays', form.availableDays.includes(i) ? form.availableDays.filter(x => x !== i) : [...form.availableDays, i].sort((a,b)=>a-b));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (teacher?.id) await api.put(`/teachers/${teacher.id}`, form);
      else await api.post('/teachers', form);
      onSave();
    } finally { setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Full Name</label>
          <input className="input" value={form.name} onChange={e => set('name', e.target.value)} required />
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" className="input" value={form.email} onChange={e => set('email', e.target.value)} required />
        </div>
        <div>
          <label className="label">Phone</label>
          <input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label">Max H/Day</label>
            <input type="number" min={1} max={12} className="input" value={form.maxHoursPerDay} onChange={e => set('maxHoursPerDay', +e.target.value)} />
          </div>
          <div>
            <label className="label">Max H/Week</label>
            <input type="number" min={1} max={50} className="input" value={form.maxHoursPerWeek} onChange={e => set('maxHoursPerWeek', +e.target.value)} />
          </div>
        </div>
      </div>

      <div>
        <label className="label">Activities</label>
        <div className="flex flex-wrap gap-2">
          {activities.map(a => {
            const sel = form.activityIds.includes(a.id);
            return (
              <button key={a.id} type="button" onClick={() => toggleAct(a.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all"
                style={{ background: sel ? a.color+'25' : 'rgba(255,255,255,0.05)', borderColor: sel ? a.color+'60' : 'rgba(255,255,255,0.1)', color: sel ? a.color : 'rgba(255,255,255,0.5)' }}>
                {a.name}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="label">Available Days (full week)</label>
        <div className="flex gap-1.5">
          {ALL_DAYS.map((d, i) => {
            const ok = form.availableDays.includes(i);
            return (
              <button key={i} type="button" onClick={() => toggleDay(i)}
                className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-all ${ok ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-black/5 dark:bg-white/5 text-surface-900/30 dark:text-white/30 border-black/10 dark:border-white/10 hover:border-black/20 dark:border-white/20'}`}>
                {DAY_SHORT[i]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
        <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
          {saving ? <Spinner size="sm" /> : (teacher?.id ? 'Update Teacher' : 'Add Teacher')}
        </button>
      </div>
    </form>
  );
}

export default function Teachers() {
  const [teachers, setTeachers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const load = async () => {
    const [t, a] = await Promise.all([api.get('/teachers'), api.get('/activities')]);
    setTeachers(t.data); setActivities(a.data); setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const del = async (id) => { await api.delete(`/teachers/${id}`); load(); };
  const filtered = teachers.filter(t => t.name.toLowerCase().includes(search.toLowerCase()) || t.email.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ padding: 28 }} className="animate-slide-up">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="page-title">Teachers</h1>
          <p className="text-surface-900/40 dark:text-white/40 text-sm mt-1">{teachers.length} teachers registered</p>
        </div>
        <button onClick={() => setModal({})} className="btn-primary"><Plus size={16} />Add Teacher</button>
      </div>

      <div className="relative mb-4">
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-900/30 dark:text-white/30" />
        <input className="input pl-10" placeholder="Search teachers..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(t => {
            const availDays = t.availability?.filter(a => a.available).map(a => a.dayOfWeek) || [];
            return (
              <div key={t.id} className="card group hover:border-black/20 dark:border-white/20 transition-all duration-200">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-500/15 border border-brand-500/20 flex items-center justify-center font-bold text-brand-400 font-display">
                      {t.name[0]}
                    </div>
                    <div>
                      <div className="font-semibold text-surface-900 dark:text-white text-sm">{t.name}</div>
                      <div className="text-xs text-surface-900/35 dark:text-white/35 flex items-center gap-1"><Mail size={10}/>{t.email}</div>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setModal(t)} className="p-1.5 rounded-lg hover:bg-black/8 dark:bg-white/8 text-surface-900/40 dark:text-white/40 hover:text-surface-900 dark:text-white transition-all"><Edit2 size={13}/></button>
                    <button onClick={() => setConfirmDel(t)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-900/40 dark:text-white/40 hover:text-red-400 transition-all"><Trash2 size={13}/></button>
                  </div>
                </div>

                {t.phone && <div className="text-xs text-surface-900/35 dark:text-white/35 flex items-center gap-1 mb-2"><Phone size={10}/>{t.phone}</div>}
                <div className="flex items-center gap-1 text-xs text-surface-900/35 dark:text-white/35 mb-3"><Clock size={10}/>Max {t.maxHoursPerDay}h/day · {t.maxHoursPerWeek}h/week</div>

                {/* 7-day availability */}
                <div className="flex gap-1 mb-3">
                  {ALL_DAYS.map((d, i) => {
                    const ok = availDays.includes(i);
                    return (
                      <div key={i} style={{
                        flex: 1, textAlign: 'center', padding: '3px 0', borderRadius: 5, fontSize: 8, fontWeight: 700,
                        background: ok ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.04)',
                        color: ok ? '#4ade80' : 'rgba(255,255,255,0.15)',
                      }}>{DAY_SHORT[i]}</div>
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
