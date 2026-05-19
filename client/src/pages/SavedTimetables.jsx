import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Copy, FolderOpen, Edit2, Calendar, Clock, Users, BookOpen, Check, X, Printer, FileDown, Mail, Send, AlertCircle, CheckCircle2 } from 'lucide-react';
import Spinner from '../components/ui/Spinner.jsx';
import Modal from '../components/ui/Modal.jsx';
import api from '../utils/api.js';

const ALL_DAYS = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];

export default function SavedTimetables() {
  const [timetables, setTimetables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [confirmDel, setConfirmDel] = useState(null);
  const [viewTT, setViewTT] = useState(null);
  const [viewEntries, setViewEntries] = useState([]);
  const [viewMeta, setViewMeta] = useState({ teachers: [], activities: [], groups: [], classrooms: [] });
  const [viewLoading, setViewLoading] = useState(false);
  const [printingId, setPrintingId] = useState(null);
  const [conflicts, setConflicts] = useState([]);
  const [emailTT, setEmailTT] = useState(null);      // timetable being emailed
  const [emailMsg, setEmailMsg] = useState('');       // custom message
  const [emailSending, setEmailSending] = useState(false);
  const [emailResult, setEmailResult] = useState(null); // { sent, skipped }

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/timetables');
      setTimetables(data);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(''), 3000); };

  const create = async () => {
    if (!formName.trim()) return;
    setSaving(true);
    try {
      const { data } = await api.post('/timetables', { name: formName.trim(), description: formDesc.trim() });
      setTimetables(prev => [data, ...prev]);
      setFormName(''); setFormDesc(''); setCreating(false);
      showToast(`Timetable "${data.name}" created ✅`);
    } finally { setSaving(false); }
  };

  const saveEdit = async () => {
    if (!formName.trim()) return;
    setSaving(true);
    try {
      const { data } = await api.put(`/timetables/${editingId}`, { name: formName.trim(), description: formDesc.trim() });
      setTimetables(prev => prev.map(t => t.id === editingId ? data : t));
      setEditingId(null); setFormName(''); setFormDesc('');
      showToast('Updated ✅');
    } finally { setSaving(false); }
  };

  const duplicate = async (tt) => {
    try {
      const { data } = await api.post(`/timetables/${tt.id}/duplicate`);
      setTimetables(prev => [data, ...prev]);
      showToast(`Duplicated as "${data.name}" ✅`);
    } catch { showToast('Duplicate failed', 'error'); }
  };

  const deleteTT = async (id) => {
    try {
      await api.delete(`/timetables/${id}`);
      setTimetables(prev => prev.filter(t => t.id !== id));
      setConfirmDel(null);
      if (viewTT?.id === id) setViewTT(null);
      showToast('Deleted');
    } catch { showToast('Delete failed', 'error'); }
  };

  const openView = async (tt) => {
    setViewTT(tt);
    setViewLoading(true);
    try {
      const [detail, teachersRes, actsRes, groupsRes, roomsRes, conflictsRes] = await Promise.all([
        api.get(`/timetables/${tt.id}`),
        api.get('/teachers'),
        api.get('/activities'),
        api.get('/groups'),
        api.get('/classrooms'),
        api.get(`/schedule/conflicts?timetableId=${tt.id}`),
      ]);
      setViewEntries(detail.data.entries || []);
      setViewMeta({ teachers: teachersRes.data, activities: actsRes.data, groups: groupsRes.data, classrooms: roomsRes.data });
      setConflicts(conflictsRes.data || []);
    } finally { setViewLoading(false); }
  };

  const buildPrintHTML = (tt, entries, meta, confs = []) => {
    const { teachers, activities, groups, classrooms } = meta;
    const usedDays  = [...new Set(entries.map(e => e.dayOfWeek))].sort((a,b)=>a-b);
    const days      = usedDays.length > 0 ? usedDays : [2,3,4,5,6];
    const usedTimes = [...new Set(entries.map(e => e.startTime))].sort();
    const times     = usedTimes.length > 0 ? usedTimes : [];

    const dayHeaders = days.map(d => `<th>${ALL_DAYS[d]}</th>`).join('');
    const rows = times.map(t => {
      const cells = days.map(d => {
        const evs = entries.filter(e => e.dayOfWeek === d && e.startTime === t);
        const cards = evs.map(e => {
          const act  = activities.find(x => x.id === e.activityId);
          const tch  = teachers.find(x => x.id === e.teacherId);
          const grp  = groups.find(x => x.id === e.groupId);
          const room = classrooms.find(x => x.id === e.classroomId);
          return `<div class="ev" style="border-left:3px solid ${act?.color||'#6366f1'}">
            <b>${act?.name||''}</b>
            <div class="sub">${grp?.name||''} &middot; ${tch?.name||''}</div>
            <div class="sub">${e.startTime}&ndash;${e.endTime} &middot; ${room?.name||''}</div>
          </div>`;
        }).join('');
        return `<td>${cards}</td>`;
      }).join('');
      return `<tr><td class="time">${t}</td>${cells}</tr>`;
    }).join('');

    const dateStr  = new Date().toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric' });
    return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<title>${tt?.name || 'Timetable'}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #111; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  h1 { font-size: 13pt; margin-bottom: 2pt; }
  .meta { font-size: 8pt; color: #666; margin-bottom: 8pt; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th { background: #f0f0f0; border: 1px solid #ccc; padding: 5pt 4pt; font-size: 8pt; font-weight: 700; text-align: center; }
  td { border: 1px solid #ddd; padding: 3pt 4pt; vertical-align: top; }
  td.time { width: 44pt; font-size: 7.5pt; color: #888; text-align: right; font-family: monospace; white-space: nowrap; }
  .ev { border-radius: 3pt; padding: 2pt 4pt; margin-bottom: 2pt; background: #f7f7ff; page-break-inside: avoid; }
  .ev b { font-size: 8pt; display: block; }
  .sub { font-size: 7pt; color: #555; }
</style>
</head><body>
<h1>&#128197; ${tt?.name || 'Timetable'}</h1>
<div class="meta">Printed ${dateStr} &bull; ${entries.length} sessions${confs.length > 0 ? ` &bull; &#9888; ${confs.length} issue(s)` : ''}</div>
<table>
  <thead><tr><th style="width:44pt">Time</th>${dayHeaders}</tr></thead>
  <tbody>${rows}</tbody>
</table>
</body></html>`;
  };

  const handlePrint = (html) => {
    const win  = window.open('', '_blank', 'width=900,height=650');
    if (!win) { alert('Please allow pop-ups for printing.'); return; }
    win.document.open();
    win.document.write(html);
    win.document.write('<script>window.onload=function(){window.focus();window.print();}<\/script>');
    win.document.close();
    win.focus();
  };

  const handleSavePDF = (html, ttName) => {
    const dateStr  = new Date().toISOString().slice(0,10);
    const safeName = (ttName||'schedule').replace(/[^a-z0-9]/gi,'_');
    const filename = `schedule_${safeName}_${dateStr}.pdf`;
    const pdfHtml = html.replace(
      '</body>',
      `<script>
        document.title = '${filename}';
        window.onload = function() { window.focus(); setTimeout(function(){ window.print(); }, 500); };
      <\/script></body>`
    );
    const win = window.open('', '_blank', 'width=900,height=650');
    if (!win) { alert('Please allow pop-ups for PDF export.'); return; }
    win.document.open();
    win.document.write(pdfHtml);
    win.document.close();
    win.focus();
  };

  const quickPrint = async (tt, asPdf = false) => {
    setPrintingId(tt.id);
    try {
      const [detail, teachersRes, actsRes, groupsRes, roomsRes, conflictsRes] = await Promise.all([
        api.get(`/timetables/${tt.id}`),
        api.get('/teachers'),
        api.get('/activities'),
        api.get('/groups'),
        api.get('/classrooms'),
        api.get(`/schedule/conflicts?timetableId=${tt.id}`),
      ]);
      const meta = { teachers: teachersRes.data, activities: actsRes.data, groups: groupsRes.data, classrooms: roomsRes.data };
      const html = buildPrintHTML(tt, detail.data.entries || [], meta, conflictsRes.data || []);
      if (asPdf) handleSavePDF(html, tt.name);
      else handlePrint(html);
    } catch { showToast('Failed to prepare document', 'error'); }
    finally { setPrintingId(null); }
  };

  const startEdit = (tt) => {
    setEditingId(tt.id);
    setFormName(tt.name);
    setFormDesc(tt.description || '');
    setCreating(false);
  };

  const cancelForm = () => { setCreating(false); setEditingId(null); setFormName(''); setFormDesc(''); };

  const sendEmails = async () => {
    if (!emailTT) return;
    setEmailSending(true);
    setEmailResult(null);
    try {
      const { data } = await api.post(`/timetables/${emailTT.id}/email-teachers`, {
        customMessage: emailMsg,
      });
      setEmailResult(data);
    } catch (err) {
      const msg = err.response?.data?.error || err.message;
      setEmailResult({ error: msg, sent: [], skipped: [] });
    } finally {
      setEmailSending(false);
    }
  };

  const openEmailModal = (tt) => {
    setEmailTT(tt);
    setEmailMsg('');
    setEmailResult(null);
  };

  const closeEmailModal = () => {
    setEmailTT(null);
    setEmailMsg('');
    setEmailResult(null);
  };

  const { teachers, activities, groups, classrooms } = viewMeta;
  const usedDays = [...new Set(viewEntries.map(e => e.dayOfWeek))].sort((a,b)=>a-b);
  const viewDays = usedDays.length > 0 ? usedDays : [2,3,4,5,6];
  const usedTimes = [...new Set(viewEntries.map(e => e.startTime))].sort();

  return (
    <div className="space-y-6 animate-slide-up px-4 py-5 md:px-7 md:py-7">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">🗂 Saved Timetables</h1>
          <p className="text-surface-900/40 dark:text-white/40 text-xs mt-1">Create, view, edit, duplicate and delete timetables stored in the database</p>
        </div>
        <button onClick={() => { setCreating(true); setEditingId(null); setFormName(''); setFormDesc(''); }} className="btn-primary">
          <Plus size={15} /> New Timetable
        </button>
      </div>

      {/* Create / Edit inline form */}
      {(creating || editingId) && (
        <div className="card p-5 border border-indigo-500/20 animate-slide-up">
          <h3 className="text-sm font-semibold text-surface-900/80 dark:text-white/80 mb-3">{creating ? '➕ New Timetable' : '✏️ Edit Timetable'}</h3>
          <div className="space-y-3">
            <div>
              <label className="label">Name *</label>
              <input className="input" placeholder="e.g. Spring 2025 – Week 3" value={formName} onChange={e => setFormName(e.target.value)} onKeyDown={e => e.key === 'Enter' && (creating ? create() : saveEdit())} />
            </div>
            <div>
              <label className="label">Description (optional)</label>
              <input className="input" placeholder="Any notes…" value={formDesc} onChange={e => setFormDesc(e.target.value)} />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={cancelForm} className="btn-secondary"><X size={13} /> Cancel</button>
              <button onClick={creating ? create : saveEdit} disabled={saving || !formName.trim()} className="btn-primary">
                {saving ? <Spinner size="sm" /> : <><Check size={13} /> {creating ? 'Create' : 'Save'}</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : timetables.length === 0 ? (
        <div className="card p-16 text-center text-surface-900/25 dark:text-white/25 text-sm">
          No timetables yet — create your first one above
        </div>
      ) : (
        <div className="grid gap-3">
          {timetables.map(tt => (
            <div key={tt.id} className={`card p-4 flex items-center gap-4 ${viewTT?.id === tt.id ? 'border border-indigo-500/30' : ''}`} style={{ transition: 'border 0.15s' }}>
              {/* Icon + info */}
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(99,102,241,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Calendar size={17} color="#818cf8" />
              </div>
              <div className="flex-1 min-w-0">
                {editingId === tt.id ? (
                  <span className="text-surface-900/40 dark:text-white/40 text-xs italic">editing above…</span>
                ) : (
                  <>
                    <div className="font-semibold text-surface-900/90 dark:text-white/90 text-sm truncate">{tt.name}</div>
                    {tt.description && <div className="text-surface-900/35 dark:text-white/35 text-xs truncate">{tt.description}</div>}
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-surface-900/25 dark:text-white/25 text-xs flex items-center gap-1"><BookOpen size={10} /> {tt._count?.entries ?? 0} sessions</span>
                      <span className="text-surface-900/25 dark:text-white/25 text-xs flex items-center gap-1"><Clock size={10} /> {tt.createdAt ? new Date(tt.createdAt).toLocaleDateString() : '—'}</span>
                    </div>
                  </>
                )}
              </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                <button onClick={() => openView(tt)} className="btn-secondary text-xs px-2.5 py-1.5" title="View / Open">
                  <FolderOpen size={12} /> View
                </button>
                <button onClick={() => quickPrint(tt, false)} disabled={printingId === tt.id} className="btn-secondary text-xs px-2.5 py-1.5" title="Print">
                  {printingId === tt.id ? <Spinner size="xs" /> : <Printer size={12} />}
                </button>
                <button onClick={() => quickPrint(tt, true)} disabled={printingId === tt.id} className="btn-secondary text-xs px-2.5 py-1.5" title="Save PDF">
                  {printingId === tt.id ? <Spinner size="xs" /> : <FileDown size={12} />}
                </button>
                <button onClick={() => openEmailModal(tt)} className="btn-secondary text-xs px-2.5 py-1.5 text-brand-400 border-brand-500/20 hover:bg-brand-500/10" title="Email Teachers">
                  <Mail size={12} /> Email
                </button>
                <div className="w-px h-4 bg-white/10 mx-1"></div>
                <button onClick={() => startEdit(tt)} className="btn-secondary text-xs px-2.5 py-1.5" title="Edit name">
                  <Edit2 size={12} />
                </button>
                <button onClick={() => duplicate(tt)} className="btn-secondary text-xs px-2.5 py-1.5" title="Duplicate">
                  <Copy size={12} />
                </button>
                <button onClick={() => setConfirmDel(tt)} className="btn-danger text-xs px-2.5 py-1.5" title="Delete">
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View / Preview panel */}
      {viewTT && (
        <div className="card p-5 animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-surface-900/90 dark:text-white/90">{viewTT.name}</h2>
              {viewTT.description && <p className="text-surface-900/35 dark:text-white/35 text-xs">{viewTT.description}</p>}
            </div>
            <div className="flex gap-2">
              <button onClick={() => {
                const html = buildPrintHTML(viewTT, viewEntries, viewMeta, conflicts);
                handlePrint(html);
              }} className="btn-secondary text-xs px-3 py-1.5">
                <Printer size={12} /> Print
              </button>
              <button onClick={() => {
                const html = buildPrintHTML(viewTT, viewEntries, viewMeta, conflicts);
                handleSavePDF(html, viewTT.name);
              }} className="btn-secondary text-xs px-3 py-1.5">
                <FileDown size={12} /> Save PDF
              </button>
              <button onClick={() => setViewTT(null)} className="btn-secondary text-xs px-2.5 py-1.5">
                <X size={12} />
              </button>
            </div>
          </div>

          {/* Conflict mini-badge */}
          {conflicts.length > 0 && (
            <div className="mb-3 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-300/80">
              ⚠️ {conflicts.length} issue{conflicts.length !== 1 ? 's' : ''}: {conflicts.slice(0,2).map(c => c.message).join(' · ')}{conflicts.length > 2 ? ` · +${conflicts.length-2} more` : ''}
            </div>
          )}

          {viewLoading ? (
            <div className="flex justify-center py-10"><Spinner /></div>
          ) : viewEntries.length === 0 ? (
            <div className="text-center text-surface-900/25 dark:text-white/25 py-10 text-sm">No sessions in this timetable yet.<br/>Go to the Timetable page to add sessions or auto-generate.</div>
          ) : (
            <div className="overflow-x-auto">
              <div style={{
                display: 'grid',
                gridTemplateColumns: `60px repeat(${viewDays.length}, 1fr)`,
                gap: 2, minWidth: 480,
              }}>
                {/* Header row */}
                <div />
                {viewDays.map(d => (
                  <div key={d} style={{
                    background: 'rgba(255,255,255,0.05)', borderRadius: 7,
                    padding: '6px 0', textAlign: 'center', fontSize: 10,
                    fontWeight: 800, color: 'rgba(255,255,255,0.45)',
                    textTransform: 'uppercase', letterSpacing: '0.06em',
                  }}>
                    {ALL_DAYS[d]}
                  </div>
                ))}

                {/* Rows */}
                {usedTimes.map(time => (
                  <>
                    <div key={`t${time}`} style={{
                      fontSize: 9, color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace',
                      display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end',
                      paddingRight: 5, paddingTop: 5,
                    }}>{time}</div>
                    {viewDays.map(day => {
                      const evs = viewEntries.filter(e => e.dayOfWeek === day && e.startTime === time);
                      return (
                        <div key={`${day}-${time}`} style={{
                          minHeight: 56, borderRadius: 7, padding: 3,
                          background: 'rgba(255,255,255,0.02)',
                          border: '1px solid rgba(255,255,255,0.04)',
                        }}>
                          {evs.map(e => {
                            const act = activities.find(x => x.id === e.activityId);
                            const tch = teachers.find(x => x.id === e.teacherId);
                            const grp = groups.find(x => x.id === e.groupId);
                            const room = classrooms.find(x => x.id === e.classroomId);
                            return (
                              <div key={e.id} style={{
                                borderRadius: 6, padding: '4px 6px', marginBottom: 2,
                                background: (act?.color || '#6366f1') + '20',
                                border: `1.5px solid ${(act?.color||'#6366f1')}35`,
                              }}>
                                <div style={{ fontSize: 9, fontWeight: 800, color: act?.color, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{act?.name}</div>
                                <div style={{ fontSize: 8, color: 'rgba(255,255,255,0.5)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{grp?.name} · {tch?.name?.split(' ').slice(-1)[0]}</div>
                                <div style={{ fontSize: 8, color: 'rgba(255,255,255,0.3)' }}>{e.startTime}–{e.endTime} · {room?.name}</div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </>
                ))}
              </div>
            </div>
          )}

          {/* Stats row */}
          {!viewLoading && (
            <div className="flex gap-4 mt-4 pt-4 border-t border-black/5 dark:border-brand-500/15">
              <span className="text-surface-900/30 dark:text-white/30 text-xs flex items-center gap-1"><BookOpen size={10} /> {viewEntries.length} sessions</span>
              <span className="text-surface-900/30 dark:text-white/30 text-xs flex items-center gap-1"><Users size={10} /> {[...new Set(viewEntries.map(e=>e.groupId))].length} groups</span>
              <span className="text-surface-900/30 dark:text-white/30 text-xs flex items-center gap-1"><Users size={10} /> {[...new Set(viewEntries.map(e=>e.teacherId))].length} teachers</span>
              {conflicts.length > 0 && <span className="text-red-400 text-xs flex items-center gap-1">⚠️ {conflicts.length} issues</span>}
            </div>
          )}
        </div>
      )}

      {/* Confirm delete modal */}
      <Modal open={!!confirmDel} onClose={() => setConfirmDel(null)} title="Delete Timetable">
        <p className="text-surface-900/60 dark:text-white/60 text-sm mb-4">
          Are you sure you want to delete <b className="text-surface-900/90 dark:text-white/90">"{confirmDel?.name}"</b>?
          This will permanently remove all <b>{confirmDel?._count?.entries ?? 0}</b> sessions stored in this timetable. This cannot be undone.
        </p>
        <div className="flex gap-2 justify-end">
          <button onClick={() => setConfirmDel(null)} className="btn-secondary">Cancel</button>
          <button onClick={() => deleteTT(confirmDel.id)} className="btn-danger">🗑 Delete Permanently</button>
        </div>
      </Modal>

      {/* Email Teachers Modal */}
      <Modal open={!!emailTT} onClose={closeEmailModal} title={`✉️ Email Teachers — ${emailTT?.name || ''}`} size="lg">
        {!emailResult ? (
          <div className="space-y-4">
            <p className="text-white/50 text-sm">
              Each teacher with a valid email address will receive a personalized PDF of their own sessions plus the full timetable PDF attached.
            </p>
            <div>
              <label className="label">Custom Message (shown in email body)</label>
              <textarea
                className="input resize-none"
                rows={5}
                placeholder="e.g. Dear Teacher, please find your schedule for the upcoming semester attached. Please contact us if you have any questions."
                value={emailMsg}
                onChange={e => setEmailMsg(e.target.value)}
              />
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={closeEmailModal} className="btn-secondary">Cancel</button>
              <button
                onClick={sendEmails}
                disabled={emailSending}
                className="btn-primary"
              >
                {emailSending ? <><Spinner size="sm" /> Generating PDFs & Sending…</> : <><Send size={14} /> Send to All Teachers</>}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Error */}
            {emailResult.error && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/25">
                <AlertCircle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-red-400 font-semibold text-sm mb-0.5">Failed to send</div>
                  <div className="text-red-300/70 text-xs">{emailResult.error}</div>
                </div>
              </div>
            )}

            {/* Sent */}
            {emailResult.sent?.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 size={15} className="text-brand-400" />
                  <span className="text-brand-400 font-semibold text-sm">Successfully sent ({emailResult.sent.length})</span>
                </div>
                <div className="space-y-1">
                  {emailResult.sent.map((t, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-white/70 px-3 py-1.5 rounded-lg bg-brand-500/8 border border-brand-500/15">
                      <CheckCircle2 size={11} className="text-brand-400" />
                      <span className="font-medium text-white/90">{t.name}</span>
                      <span className="text-white/40">→ {t.email}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Skipped */}
            {emailResult.skipped?.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle size={15} className="text-amber-400" />
                  <span className="text-amber-400 font-semibold text-sm">Skipped — inform manually ({emailResult.skipped.length})</span>
                </div>
                <div className="space-y-1">
                  {emailResult.skipped.map((t, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-amber-500/8 border border-amber-500/20">
                      <AlertCircle size={11} className="text-amber-400" />
                      <span className="font-medium text-white/90">{t.name}</span>
                      <span className="text-amber-400/60">— {t.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {emailResult.sent?.length === 0 && emailResult.skipped?.length === 0 && !emailResult.error && (
              <div className="text-white/40 text-sm text-center py-4">No teachers with sessions found in this timetable.</div>
            )}

            <div className="flex gap-3 justify-end pt-2">
              <button onClick={closeEmailModal} className="btn-secondary">Close</button>
              <button onClick={() => { setEmailResult(null); }} className="btn-primary">
                <Mail size={14} /> Send Again
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24,
          background: toast.type === 'error' ? '#2d1b1b' : '#1e2d3d',
          border: `1px solid ${toast.type === 'error' ? 'rgba(239,68,68,0.4)' : 'rgba(76,110,245,0.3)'}`,
          borderRadius: 12, padding: '10px 18px', fontSize: 12,
          color: toast.type === 'error' ? '#fca5a5' : '#fff',
          zIndex: 3000, boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
        }}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}
