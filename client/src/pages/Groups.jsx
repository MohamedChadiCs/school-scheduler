import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Users, Clock } from 'lucide-react';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import api from '../utils/api.js';

const ALL_DAYS = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
const DAY_SHORT = ['Sat','Sun','Mon','Tue','Wed','Thu','Fri'];

function GroupForm({ group, activities, onSave, onClose }) {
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
  });
  const [saving, setSaving] = useState(false);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (group?.id) await api.put(`/groups/${group.id}`, form);
      else await api.post('/groups', form);
      onSave();
    } finally { setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="label">Group Name</label>
          <input className="input" value={form.name} onChange={e => set('name', e.target.value)} required placeholder="e.g. 1AS" />
        </div>
        <div>
          <label className="label">Level</label>
          <input className="input" value={form.level} onChange={e => set('level', e.target.value)} placeholder="Year 1" />
        </div>
        <div>
          <label className="label">Students</label>
          <input type="number" min={1} className="input" value={form.studentCount} onChange={e => set('studentCount', +e.target.value)} />
        </div>
      </div>

      <div>
        <label className="label">Allowed Study Days</label>
        <div className="flex gap-2">
          {ALL_DAYS.map((d, i) => {
            const ok = form.allowedDays.includes(i);
            return (
              <button key={i} type="button" onClick={() => toggleDay(i)}
                className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-all ${
                  ok ? 'bg-brand-500/15 text-brand-400 border-brand-500/30' : 'bg-black/5 dark:bg-white/5 text-surface-900/30 dark:text-white/30 border-black/10 dark:border-white/10 hover:border-black/20 dark:border-white/20'
                }`}
              >
                {DAY_SHORT[i]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="label">Allowed Start Time</label>
          <input type="time" className="input" value={form.allowedStart} onChange={e => set('allowedStart', e.target.value)} />
        </div>
        <div>
          <label className="label">Allowed End Time</label>
          <input type="time" className="input" value={form.allowedEnd} onChange={e => set('allowedEnd', e.target.value)} />
        </div>
        <div>
          <label className="label">Weekly Hours Limit</label>
          <input type="number" min={1} max={60} className="input" value={form.weeklyHoursLimit} onChange={e => set('weeklyHoursLimit', +e.target.value)} />
        </div>
      </div>

      <div>
        <label className="label">Weekly Activity Requirements</label>
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {activities.map(a => {
            const n = getReq(a.id);
            return (
              <div key={a.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-black/4 dark:bg-white/4 border border-black/8 dark:border-white/8">
                <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: a.color }} />
                <span className="flex-1 text-sm text-surface-900/65 dark:text-white/65">{a.name}</span>
                <button type="button" onClick={() => setReq(a.id, Math.max(0, n-1))}
                  className="w-7 h-7 rounded-lg bg-black/8 dark:bg-white/8 hover:bg-black/15 dark:bg-white/15 text-surface-900/60 dark:text-white/60 hover:text-surface-900 dark:text-white flex items-center justify-center transition-all">−</button>
                <span className={`w-6 text-center text-sm font-bold font-mono ${n > 0 ? 'text-surface-900 dark:text-white' : 'text-surface-900/20 dark:text-white/20'}`}>{n}</span>
                <button type="button" onClick={() => setReq(a.id, n+1)}
                  className="w-7 h-7 rounded-lg bg-black/8 dark:bg-white/8 hover:bg-black/15 dark:bg-white/15 text-surface-900/60 dark:text-white/60 hover:text-surface-900 dark:text-white flex items-center justify-center transition-all">+</button>
                <span className="text-xs text-surface-900/30 dark:text-white/30 w-16 text-right">{n > 0 ? `${n}×/week` : ''}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
        <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
          {saving ? <Spinner size="sm" /> : (group?.id ? 'Update Group' : 'Create Group')}
        </button>
      </div>
    </form>
  );
}

export default function Groups() {
  const [groups, setGroups] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const load = async () => {
    const [g, a] = await Promise.all([api.get('/groups'), api.get('/activities')]);
    setGroups(g.data); setActivities(a.data); setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const del = async (id) => { await api.delete(`/groups/${id}`); load(); };

  const parseAllowedDays = (str) => {
    if (Array.isArray(str)) return str;
    try { return JSON.parse(str); } catch { return [2,3,4,5,6]; }
  };

  return (
    <div style={{ padding: 28 }} className="animate-slide-up">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Groups / Classes</h1>
          <p className="text-surface-900/40 dark:text-white/40 text-sm mt-1">{groups.length} groups registered</p>
        </div>
        <button onClick={() => setModal({})} className="btn-primary"><Plus size={16} />Add Group</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {groups.map(g => {
            const allowedDays = parseAllowedDays(g.allowedDays);
            return (
              <div key={g.id} className="card group hover:border-black/20 dark:border-white/20 transition-all duration-200">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="font-display font-bold text-3xl text-surface-900 dark:text-white">{g.name}</div>
                    <div className="text-xs text-surface-900/40 dark:text-white/40">{g.level}</div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setModal(g)} className="p-1.5 rounded-lg hover:bg-black/8 dark:bg-white/8 text-surface-900/40 dark:text-white/40 hover:text-surface-900 dark:text-white transition-all"><Edit2 size={13} /></button>
                    <button onClick={() => setConfirmDel(g)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-900/40 dark:text-white/40 hover:text-red-400 transition-all"><Trash2 size={13} /></button>
                  </div>
                </div>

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
                        background: ok ? 'rgba(76,110,245,0.15)' : 'rgba(255,255,255,0.03)',
                        color: ok ? '#818cf8' : 'rgba(255,255,255,0.15)',
                      }}>
                        {DAY_SHORT[i]}
                      </div>
                    );
                  })}
                </div>

                {g.weeklyRequirements?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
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
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? 'Edit Group' : 'New Group'} size="lg">
        <GroupForm group={modal?.id ? modal : null} activities={activities}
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
