import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Users } from 'lucide-react';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import api from '../utils/api.js';

function ClassroomForm({ classroom, onSave, onClose }) {
  const [form, setForm] = useState({
    id: classroom?.id || null,
    name: classroom?.name || '',
    capacity: classroom?.capacity || 30,
    building: classroom?.building || '',
    floor: classroom?.floor || 0,
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (classroom?.id) await api.put(`/classrooms/${classroom.id}`, form);
      else await api.post('/classrooms', form);
      onSave();
    } finally { setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Room Name</label>
        <input className="input" value={form.name} onChange={e => set('name', e.target.value)} required placeholder="e.g. Computer Lab 1" />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="label">Capacity</label>
          <input type="number" min={1} className="input" value={form.capacity} onChange={e => set('capacity', +e.target.value)} />
        </div>
        <div>
          <label className="label">Building</label>
          <input className="input" value={form.building} onChange={e => set('building', e.target.value)} placeholder="A" />
        </div>
        <div>
          <label className="label">Floor</label>
          <input type="number" min={0} className="input" value={form.floor} onChange={e => set('floor', +e.target.value)} />
        </div>
      </div>
      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
        <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
          {saving ? <Spinner size="sm" /> : (classroom?.id ? 'Update' : 'Add Room')}
        </button>
      </div>
    </form>
  );
}

export default function Classrooms() {
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const load = () => api.get('/classrooms').then(r => { setClassrooms(r.data); setLoading(false); });
  useEffect(() => { load(); }, []);
  const del = async (id) => { await api.delete(`/classrooms/${id}`); load(); };

  return (
    <div style={{ padding: 28 }} className="animate-slide-up">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Classrooms</h1>
          <p className="text-surface-900/40 dark:text-white/40 text-sm mt-1">{classrooms.length} rooms available</p>
        </div>
        <button onClick={() => setModal({})} className="btn-primary"><Plus size={16} />Add Room</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {classrooms.map(c => (
            <div key={c.id} className="card group hover:border-black/20 dark:border-white/20 transition-all duration-200">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/20 flex items-center justify-center text-xl">🏛️</div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setModal(c)} className="p-1.5 rounded-lg hover:bg-black/8 dark:bg-white/8 text-surface-900/40 dark:text-white/40 hover:text-surface-900 dark:text-white transition-all"><Edit2 size={13}/></button>
                  <button onClick={() => setConfirmDel(c)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-900/40 dark:text-white/40 hover:text-red-400 transition-all"><Trash2 size={13}/></button>
                </div>
              </div>
              <div className="font-display font-semibold text-surface-900 dark:text-white mb-1">{c.name}</div>
              <div className="flex items-center gap-1.5 text-xs text-surface-900/45 dark:text-white/45 mb-1">
                <Users size={11}/>{c.capacity} seats
              </div>
              {(c.building || c.floor !== null) && (
                <div className="text-xs text-surface-900/25 dark:text-white/25">Building {c.building}, Floor {c.floor}</div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? 'Edit Classroom' : 'Add Classroom'}>
        <ClassroomForm classroom={modal?.id ? modal : null} onSave={() => { setModal(null); load(); }} onClose={() => setModal(null)} />
      </Modal>

      {confirmDel && (
        <Modal open onClose={() => setConfirmDel(null)} title="Delete Classroom" size="sm">
          <p className="text-surface-900/60 dark:text-white/60 text-sm mb-5">Delete "{confirmDel.name}"? Sessions using this room will also be removed.</p>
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
