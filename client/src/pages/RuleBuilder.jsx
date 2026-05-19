import { useEffect, useState, useRef, useCallback } from 'react';
import { Plus, Trash2, Save, ToggleLeft, ToggleRight, Info, ChevronDown, Puzzle } from 'lucide-react';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import api from '../utils/api.js';

const ALL_DAYS = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];

const PALETTE = {
  Conditions: [
    { kind:'if_teacher',    label:'If Teacher',      icon:'👤', color:'#6366f1', needsValue:'teacher' },
    { kind:'if_group',      label:'If Group',         icon:'👥', color:'#6366f1', needsValue:'group' },
    { kind:'if_activity',   label:'If Activity',      icon:'⚡', color:'#6366f1', needsValue:'activity' },
    { kind:'if_classroom',  label:'If Classroom',     icon:'🏛️', color:'#6366f1', needsValue:'classroom' },
    { kind:'if_day',        label:'If Day',           icon:'📅', color:'#6366f1', needsValue:'day' },
    { kind:'if_time_range', label:'If Time Range',    icon:'🕐', color:'#6366f1', needsValue:'timerange' },
    { kind:'if_session_count', label:'Session Count', icon:'🔢', color:'#6366f1', needsValue:'count' },
  ],
  Actions: [
    { kind:'cannot_schedule', label:'Cannot Schedule', icon:'🚫', color:'#ef4444' },
    { kind:'prefer',           label:'Prefer',          icon:'✅', color:'#10b981' },
    { kind:'avoid',            label:'Avoid',           icon:'⚠️', color:'#f59e0b' },
    { kind:'require',          label:'Require',         icon:'📌', color:'#3b82f6' },
    { kind:'limit',            label:'Limit Sessions',  icon:'🔢', color:'#8b5cf6', needsValue:'limit' },
    { kind:'force_teacher',    label:'Force Teacher',   icon:'👨‍🏫', color:'#a855f7', needsValue:'teacher' },
    { kind:'force_classroom',  label:'Force Room',      icon:'🔒', color:'#06b6d4', needsValue:'classroom' },
    { kind:'no_consecutive',   label:'No Consecutive',  icon:'🔗', color:'#ec4899' },
    { kind:'require_break',    label:'Require Break',   icon:'☕', color:'#84cc16' },
    { kind:'block_activity',   label:'Block Activity',  icon:'⛔', color:'#ef4444', needsValue:'activity' },
  ],
  Values: [
    { kind:'morning_sessions', label:'Morning Sessions',    icon:'🌅', color:'#10b981' },
    { kind:'afternoon_sessions',label:'Afternoon Sessions', icon:'☀️',  color:'#f59e0b' },
    { kind:'last_slot',        label:'Last Time Slot',      icon:'🌆', color:'#f59e0b' },
    { kind:'first_slot',       label:'First Time Slot',     icon:'🌄', color:'#06b6d4' },
    { kind:'free_afternoon',   label:'Free Afternoon',      icon:'🏖️', color:'#14b8a6' },
  ],
  Logic: [
    { kind:'and', label:'AND', icon:'&&', color:'#64748b' },
    { kind:'or',  label:'OR',  icon:'||', color:'#64748b' },
    { kind:'not', label:'NOT', icon:'!',  color:'#94a3b8' },
  ],
};

function BlockValueEditor({ blk, onChange, teachers, groups, activities, classrooms }) {
  const allDefs = Object.values(PALETTE).flat();
  const def = allDefs.find(d => d.kind === blk.blockKind);
  if (!def?.needsValue) return null;
  const val = blk.value ? JSON.parse(blk.value) : {};
  const iS = { fontSize: 10, marginTop: 5 };

  if (def.needsValue === 'teacher') return (
    <select value={val.teacherId||''} onChange={e => { const t=teachers.find(x=>x.id===e.target.value); onChange(JSON.stringify({teacherId:e.target.value,label:t?.name||''})); }} className="select" style={iS}>
      <option value="">Select teacher...</option>
      {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  );
  if (def.needsValue === 'group') return (
    <select value={val.groupId||''} onChange={e => { const g=groups.find(x=>x.id===e.target.value); onChange(JSON.stringify({groupId:e.target.value,label:g?.name||''})); }} className="select" style={iS}>
      <option value="">Select group...</option>
      {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
    </select>
  );
  if (def.needsValue === 'activity') return (
    <select value={val.activityId||''} onChange={e => { const a=activities.find(x=>x.id===e.target.value); onChange(JSON.stringify({activityId:e.target.value,label:a?.name||''})); }} className="select" style={iS}>
      <option value="">Select activity...</option>
      {activities.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
    </select>
  );
  if (def.needsValue === 'classroom') return (
    <select value={val.classroomId||''} onChange={e => { const r=classrooms.find(x=>x.id===e.target.value); onChange(JSON.stringify({classroomId:e.target.value,label:r?.name||''})); }} className="select" style={iS}>
      <option value="">Select classroom...</option>
      {classrooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
    </select>
  );
  if (def.needsValue === 'day') return (
    <select value={val.dayOfWeek??''} onChange={e => onChange(JSON.stringify({dayOfWeek:+e.target.value,label:ALL_DAYS[+e.target.value]}))} className="select" style={iS}>
      <option value="">Select day...</option>
      {ALL_DAYS.map((d,i) => <option key={i} value={i}>{d}</option>)}
    </select>
  );
  if (def.needsValue === 'limit') return (
    <input type="number" min={1} max={12} placeholder="Max per day" value={val.maxPerDay||''} onChange={e => onChange(JSON.stringify({maxPerDay:+e.target.value}))} className="input" style={iS} />
  );
  if (def.needsValue === 'count') return (
    <input type="number" min={1} max={20} placeholder="Session count" value={val.count||''} onChange={e => onChange(JSON.stringify({count:+e.target.value}))} className="input" style={iS} />
  );
  if (def.needsValue === 'timerange') return (
    <div style={{display:'flex',gap:4,marginTop:5}}>
      <input type="time" value={val.start||''} onChange={e => onChange(JSON.stringify({...val,start:e.target.value}))} className="input" style={{...iS,flex:1}} />
      <span style={{color:'rgba(255,255,255,0.3)',fontSize:10,alignSelf:'center'}}>–</span>
      <input type="time" value={val.end||''} onChange={e => onChange(JSON.stringify({...val,end:e.target.value}))} className="input" style={{...iS,flex:1}} />
    </div>
  );
  return null;
}

function RuleCanvas({ blocks, onBlockUpdate, onBlockRemove, teachers, groups, activities, classrooms, pan, setPan }) {
  const canvasRef = useRef(null);
  const dragState = useRef(null);
  const panRef = useRef(pan);
  useEffect(() => { panRef.current = pan; }, [pan]);
  const upd = useCallback((id, upd) => onBlockUpdate(id, upd), [onBlockUpdate]);

  useEffect(() => {
    const getEvt = e => e.touches ? e.touches[0] : e;
    const mv = e => {
      if (!dragState.current) return;
      const evt = getEvt(e);
      if (dragState.current.type === 'pan') {
        setPan({
          x: dragState.current.initPanX + (evt.clientX - dragState.current.startX),
          y: dragState.current.initPanY + (evt.clientY - dragState.current.startY)
        });
      } else if (dragState.current.type === 'block') {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const x = evt.clientX - rect.left - dragState.current.ox - panRef.current.x;
        const y = evt.clientY - rect.top  - dragState.current.oy - panRef.current.y;
        upd(dragState.current.id, { posX: x, posY: y });
      }
    };
    const up = () => { dragState.current = null; };
    window.addEventListener('mousemove', mv);
    window.addEventListener('mouseup', up);
    window.addEventListener('touchmove', mv, { passive: false });
    window.addEventListener('touchend', up);
    return () => { 
      window.removeEventListener('mousemove', mv); 
      window.removeEventListener('mouseup', up); 
      window.removeEventListener('touchmove', mv);
      window.removeEventListener('touchend', up);
    };
  }, [upd, setPan]);

  const handleCanvasDown = e => {
    if (e.target.closest('.rule-block')) return;
    const evt = e.touches ? e.touches[0] : e;
    dragState.current = {
      type: 'pan',
      startX: evt.clientX,
      startY: evt.clientY,
      initPanX: panRef.current.x,
      initPanY: panRef.current.y
    };
  };

  const handleBlockDown = (e, blk) => {
    if (e.target.closest('select,input,button')) return;
    e.preventDefault();
    e.stopPropagation();
    const evt = e.touches ? e.touches[0] : e;
    const rect = canvasRef.current.getBoundingClientRect();
    dragState.current = { 
      type: 'block', 
      id: blk.id, 
      ox: evt.clientX - rect.left - blk.posX - panRef.current.x, 
      oy: evt.clientY - rect.top - blk.posY - panRef.current.y 
    };
  };

  const getLabel = (blk) => {
    if (!blk.value) return null;
    try {
      const v = JSON.parse(blk.value);
      return v.label || (v.maxPerDay ? `Max ${v.maxPerDay}/day` : null) || (v.count ? `Count: ${v.count}` : null) || (v.start && v.end ? `${v.start}–${v.end}` : null);
    } catch { return null; }
  };

  const allDefs = Object.values(PALETTE).flat();

  return (
    <div
      ref={canvasRef}
      onMouseDown={handleCanvasDown}
      onTouchStart={handleCanvasDown}
      style={{
        flex: 1, position: 'relative', minHeight: 360,
        background: 'radial-gradient(rgba(255,255,255,0.025) 1px, transparent 1px)',
        backgroundSize: '22px 22px', 
        backgroundPosition: `${pan.x}px ${pan.y}px`,
        borderRadius: 14,
        border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden',
        cursor: 'grab'
      }}
    >
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${pan.x}px, ${pan.y}px)`, pointerEvents: 'none' }}>
        {blocks.length === 0 && (
          <div style={{ position: 'absolute', left: -pan.x, top: -pan.y, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.12)', fontSize: 13, gap: 8, pointerEvents: 'none' }}>
            <span style={{ fontSize: 32 }}>🧩</span>
            Drag blocks from the palette to build your rule
          </div>
        )}

        <svg style={{ position: 'absolute', overflow: 'visible', pointerEvents: 'none' }}>
          {blocks.map((blk, i) => {
            if (i === 0) return null;
            const prev = blocks[i - 1];
            const x1 = prev.posX + 92, y1 = prev.posY + 38;
            const x2 = blk.posX + 10, y2 = blk.posY + 38;
            const mx = (x1 + x2) / 2;
            return (
              <g key={blk.id}>
                <path d={`M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`}
                  stroke="rgba(255,255,255,0.18)" strokeWidth="2" fill="none" strokeDasharray="5 3" />
                <circle cx={x1} cy={y1} r="5" fill={prev.color} opacity="0.7" />
                <circle cx={x2} cy={y2} r="5" fill={blk.color} opacity="0.7" />
              </g>
            );
          })}
        </svg>

        {blocks.map(blk => {
          const def = allDefs.find(d => d.kind === blk.blockKind) || {};
          const valLabel = getLabel(blk);
          return (
            <div
              key={blk.id}
              className="rule-block"
              onMouseDown={e => handleBlockDown(e, blk)}
              onTouchStart={e => handleBlockDown(e, blk)}
              style={{
                position: 'absolute', left: blk.posX, top: blk.posY, width: 185,
                borderRadius: 14, padding: '10px 12px', userSelect: 'none', pointerEvents: 'auto', zIndex: 10,
                background: `linear-gradient(135deg, ${blk.color}30, ${blk.color}14)`,
                border: `2px solid ${blk.color}50`,
                boxShadow: `0 4px 16px ${blk.color}20`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 14 }}>{blk.icon || def.icon}</span>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#fff' }}>{blk.label}</span>
                </div>
                <button
                  onMouseDown={e => e.stopPropagation()}
                  onTouchStart={e => e.stopPropagation()}
                  onClick={() => onBlockRemove(blk.id)}
                  style={{ width: 16, height: 16, borderRadius: 5, background: 'rgba(0,0,0,0.4)', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >✕</button>
              </div>
              {valLabel && (
                <div style={{ fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: blk.color + '30', color: blk.color, marginBottom: 4 }}>
                  {valLabel}
                </div>
              )}
              <div onMouseDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}>
                <BlockValueEditor
                  blk={blk}
                  onChange={val => onBlockUpdate(blk.id, { value: val })}
                  teachers={teachers} groups={groups} activities={activities} classrooms={classrooms}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RuleFormModal({ rule, onSave, onClose, teachers, groups, activities, classrooms }) {
  const [form, setForm] = useState({
    name: rule?.name || '',
    description: rule?.description || '',
    ruleType: rule?.ruleType || 'soft',
    priority: rule?.priority || 5,
    blocks: rule?.blocks?.map(b => ({ ...b })) || [],
  });
  const [saving, setSaving] = useState(false);
  const [openCat, setOpenCat] = useState('Conditions');
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const addBlock = (def) => {
    const newBlock = {
      id: `b${Date.now()}`,
      blockType: 'condition',
      blockKind: def.kind,
      label: def.label,
      icon: def.icon,
      color: def.color,
      value: null,
      posX: -pan.x + 20 + (form.blocks.length % 4) * 200,
      posY: -pan.y + 20 + Math.floor(form.blocks.length / 4) * 160,
    };
    set('blocks', [...form.blocks, newBlock]);
  };

  const updateBlock = (id, updates) => set('blocks', form.blocks.map(b => b.id === id ? { ...b, ...updates } : b));
  const removeBlock = (id) => set('blocks', form.blocks.filter(b => b.id !== id));

  const handleSave = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const blocksPayload = form.blocks.map(({ id, ...b }) => ({
        blockType: b.blockType || 'condition',
        blockKind: b.blockKind, label: b.label,
        value: b.value, posX: b.posX, posY: b.posY, color: b.color,
      }));
      if (rule?.id) {
        await api.put(`/rules/${rule.id}`, { ...form, blocks: blocksPayload });
      } else {
        await api.post('/rules', { ...form, blocks: blocksPayload });
      }
      onSave();
    } finally { setSaving(false); }
  };

  return (
    <div>
      <div className="grid grid-cols-4 gap-3 mb-4">
        <div className="col-span-2">
          <label className="label">Rule Name</label>
          <input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Ahmed No Monday" required />
        </div>
        <div className="col-span-2">
          <label className="label">Description</label>
          <input className="input" value={form.description} onChange={e => set('description', e.target.value)} placeholder="What does this rule do?" />
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3 mb-4">
        <div className="col-span-2">
          <label className="label">Rule Type</label>
          <select className="select" value={form.ruleType} onChange={e => set('ruleType', e.target.value)}>
            <option value="hard">🔴 Hard Rule — strictly enforced</option>
            <option value="soft">🔵 Soft Rule — preference only</option>
          </select>
        </div>
        <div>
          <label className="label">Priority (1–10)</label>
          <input type="number" min={1} max={10} className="input" value={form.priority} onChange={e => set('priority', +e.target.value)} />
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 0 }}>
          <div className="text-xs text-surface-900/30 dark:text-white/30 pb-1">
            {form.blocks.length} block{form.blocks.length !== 1 ? 's' : ''} on canvas
          </div>
        </div>
      </div>

      {/* Workspace */}
      <div style={{ display: 'flex', gap: 12, height: 420 }}>
        {/* Palette */}
        <div style={{ width: 160, flexShrink: 0, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: 10, overflowY: 'auto' }}>
          <div style={{ fontSize: 9, fontWeight: 800, color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
            Block Palette
          </div>
          {Object.entries(PALETTE).map(([cat, items]) => (
            <div key={cat}>
              <button
                onClick={() => setOpenCat(openCat === cat ? null : cat)}
                style={{ width: '100%', background: 'none', border: 'none', color: 'rgba(255,255,255,0.55)', cursor: 'pointer', fontSize: 11, fontWeight: 700, textAlign: 'left', padding: '6px 3px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              >
                {cat} <ChevronDown size={12} style={{ transform: openCat === cat ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
              </button>
              {openCat === cat && items.map(item => (
                <button
                  key={item.kind}
                  onClick={() => addBlock(item)}
                  style={{
                    width: '100%', padding: '7px 9px', borderRadius: 9, fontSize: 10, fontWeight: 700,
                    cursor: 'pointer', border: `1px solid ${item.color}30`,
                    background: item.color + '18', color: item.color,
                    marginBottom: 4, textAlign: 'left', display: 'flex', alignItems: 'center', gap: 6,
                    transition: 'all 0.12s',
                  }}
                >
                  <span style={{ fontSize: 13 }}>{item.icon}</span>{item.label}
                </button>
              ))}
            </div>
          ))}
        </div>

        {/* Canvas */}
        <RuleCanvas
          blocks={form.blocks}
          pan={pan} setPan={setPan}
          onBlockUpdate={updateBlock}
          onBlockRemove={removeBlock}
          teachers={teachers} groups={groups} activities={activities} classrooms={classrooms}
        />
      </div>

      <div className="flex gap-3 mt-4">
        <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
        <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center">
          {saving ? <Spinner size="sm" /> : <><Save size={14} />{rule?.id ? 'Update Rule' : 'Save Rule'}</>}
        </button>
      </div>
    </div>
  );
}

export default function RuleBuilder() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activities, setActivities] = useState([]);
  const [classrooms, setClassrooms] = useState([]);

  const load = async () => {
    setLoading(true);
    const [r, t, g, a, c] = await Promise.all([
      api.get('/rules'), api.get('/teachers'), api.get('/groups'),
      api.get('/activities'), api.get('/classrooms'),
    ]);
    setRules(r.data); setTeachers(t.data); setGroups(g.data);
    setActivities(a.data); setClassrooms(c.data);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const toggle = async (id) => { await api.patch(`/rules/${id}/toggle`); load(); };
  const del = async (id) => { await api.delete(`/rules/${id}`); load(); };

  const getBlockLabel = (b) => {
    if (!b.value) return b.label;
    try {
      const v = JSON.parse(b.value);
      const sub = v.label || (v.maxPerDay ? `≤${v.maxPerDay}/day` : '') || (v.count ? `${v.count}` : '') || (v.start && v.end ? `${v.start}–${v.end}` : '');
      return sub ? `${b.label}: ${sub}` : b.label;
    } catch { return b.label; }
  };

  return (
    <div className="animate-slide-up px-4 py-5 md:px-7 md:py-7">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Puzzle size={20} className="text-brand-400" /> Rule Builder
          </h1>
          <p className="text-surface-900/40 dark:text-white/40 text-sm mt-1">Visual drag-and-drop scheduling constraints</p>
        </div>
        <button onClick={() => setModal({})} className="btn-primary"><Plus size={16} />New Rule</button>
      </div>

      <div className="card p-3 mb-5 border-brand-500/20 bg-brand-500/5 text-xs text-surface-900/50 dark:text-white/50">
        <Info size={13} className="inline text-brand-400 mr-1.5" />
        <b className="text-surface-900 dark:text-white">Hard rules</b> are strictly enforced — schedule generator will never violate them.
        &nbsp;<b className="text-surface-900 dark:text-white">Soft rules</b> are preferences applied when possible.
        Rules are evaluated live during schedule generation.
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : rules.length === 0 ? (
        <div className="card p-12 text-center text-surface-900/25 dark:text-white/25 text-sm">
          <Puzzle size={40} className="mx-auto mb-3 opacity-20" />
          No rules yet — create your first scheduling rule!
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map(rule => (
            <div key={rule.id} className={`card transition-all duration-200 hover:border-black/20 dark:border-brand-500/35 ${!rule.enabled ? 'opacity-50' : ''}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-md border ${rule.ruleType === 'hard' ? 'bg-red-500/15 text-red-400 border-red-500/25' : 'bg-brand-500/15 text-brand-400 border-brand-500/25'}`}>
                      {rule.ruleType === 'hard' ? '🔴 Hard' : '🟡 Soft'}
                    </span>
                    <span className="font-display font-bold text-surface-900 dark:text-white text-sm">{rule.name}</span>
                    <span className="text-xs text-surface-900/25 dark:text-white/25">Priority {rule.priority}</span>
                  </div>
                  {rule.description && <div className="text-xs text-surface-900/45 dark:text-white/45 mb-2">{rule.description}</div>}
                  <div className="flex flex-wrap gap-1.5">
                    {rule.blocks?.map(b => (
                      <span key={b.id} style={{ background: b.color + '18', color: b.color, border: `1px solid ${b.color}30` }}
                        className="px-2 py-0.5 rounded-lg text-xs font-medium flex items-center gap-1">
                        <span>{b.icon}</span>{getBlockLabel(b)}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => toggle(rule.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${rule.enabled ? 'text-brand-400 bg-brand-500/10 border-brand-500/20' : 'text-surface-900/30 dark:text-white/30 bg-black/5 dark:bg-white/5 border-black/10 dark:border-brand-500/25'}`}>
                    {rule.enabled ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                    {rule.enabled ? 'On' : 'Off'}
                  </button>
                  <button onClick={() => setModal(rule)} className="p-1.5 rounded-lg hover:bg-black/8 dark:bg-white/8 text-surface-900/40 dark:text-white/40 hover:text-surface-900 dark:text-white transition-all"><Info size={14} /></button>
                  <button onClick={() => setConfirmDel(rule)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-900/40 dark:text-white/40 hover:text-red-400 transition-all"><Trash2 size={14} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? 'Edit Rule' : 'Create New Rule'} size="xl">
        <RuleFormModal
          rule={modal?.id ? modal : null}
          onSave={() => { setModal(null); load(); }}
          onClose={() => setModal(null)}
          teachers={teachers} groups={groups} activities={activities} classrooms={classrooms}
        />
      </Modal>

      {confirmDel && (
        <Modal open onClose={() => setConfirmDel(null)} title="Delete Rule" size="sm">
          <p className="text-surface-900/60 dark:text-white/60 text-sm mb-5">Delete rule "{confirmDel.name}"? This cannot be undone.</p>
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
