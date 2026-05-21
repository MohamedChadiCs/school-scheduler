import { useState, useEffect } from 'react';
import { Mail, Users, Save, CheckCircle, AlertTriangle, Send, Sparkles, Layout, Info } from 'lucide-react';
import api from '../utils/api.js';
import Spinner from '../components/ui/Spinner.jsx';


const VISUAL_THEMES = [
  { id: 'glassy-dark', name: 'Glassy Dark', desc: 'Modern dark blue with soft glows', color: 'from-blue-900 to-slate-900 border-blue-500/30' },
  { id: 'minimalist-light', name: 'Minimalist Light', desc: 'Clean white elegant layouts', color: 'from-slate-100 to-white border-slate-300' },
  { id: 'warm-gold', name: 'Warm Gold', desc: 'Elite Academia classic amber style', color: 'from-amber-900/40 to-stone-900/60 border-amber-500/30' }
];

const PDF_THEMES = [
  { id: 'classic', name: 'Classic Academy', desc: 'Standard serif editorial formatting', color: 'from-slate-700/40 to-slate-800/40 border-slate-500/20' },
  { id: 'modern', name: 'Modern Minimalist', desc: 'Sleek sans-serif borderless tables', color: 'from-blue-900/20 to-indigo-950/40 border-indigo-500/20' },
  { id: 'warm-gold', name: 'Warm Luxury', desc: 'Warm ivory pages with brass/gold borders', color: 'from-amber-900/30 to-amber-950/40 border-amber-500/25' }
];

export default function EmailForwarding() {
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [savingHeadTeachers, setSavingHeadTeachers] = useState(false);

  // Data from server
  const [timetables, setTimetables] = useState([]);
  const [teachers, setTeachers] = useState([]);

  // Form State
  const [selectedTimetableIds, setSelectedTimetableIds] = useState([]);

  const [headTeacherIds, setHeadTeacherIds] = useState([]);
  const [recipientTeacherIds, setRecipientTeacherIds] = useState([]);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [emailType, setEmailType] = useState('schedule'); // schedule or report
  
  const [customMessage, setCustomMessage] = useState('');
  const [emailTheme, setEmailTheme] = useState('warm-gold');
  const [pdfTheme, setPdfTheme] = useState('warm-gold');

  // Logs and feedback
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [sendResult, setSendResult] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ttRes, tRes] = await Promise.all([
        api.get('/timetables'),
        api.get('/teachers')
      ]);
      setTimetables(ttRes.data || []);
      const loadedTeachers = tRes.data || [];
      setTeachers(loadedTeachers);

      // Pre-populate head teachers based on database
      const heads = loadedTeachers
        .filter(t => t.isHeadTeacher)
        .map(t => t.id);
      setHeadTeacherIds(heads);

      // Pre-populate recipient list with all teachers
      setRecipientTeacherIds(loadedTeachers.map(t => t.id));

      // Pre-select active or first timetable
      const active = (ttRes.data || []).find(t => t.isActive);
      if (active) {
        setSelectedTimetableIds([active.id]);
      } else if (ttRes.data?.length > 0) {
        setSelectedTimetableIds([ttRes.data[0].id]);
      }
    } catch (err) {
      setErrorMsg('Failed to load data: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const toggleTimetable = (id) => {
    setSelectedTimetableIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleHeadTeacher = (id) => {
    setHeadTeacherIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleRecipientTeacher = (id) => {
    setRecipientTeacherIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAllRecipients = () => {
    setRecipientTeacherIds(teachers.map(t => t.id));
  };

  const handleSelectNoneRecipients = () => {
    setRecipientTeacherIds([]);
  };

  const handleSaveHeadTeachers = async () => {
    setSavingHeadTeachers(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      await api.post('/teachers/bulk-head-teachers', { headTeacherIds });
      setSuccessMsg('Head Teachers list updated successfully in the database.');
      // Refresh teacher list
      const tRes = await api.get('/teachers');
      setTeachers(tRes.data || []);
    } catch (err) {
      setErrorMsg('Failed to save Head Teachers: ' + (err.response?.data?.error || err.message));
    } finally {
      setSavingHeadTeachers(false);
    }
  };

  const handleSendEmails = async () => {
    if (selectedTimetableIds.length === 0) {
      setErrorMsg('Please select at least one timetable to forward.');
      return;
    }
    setSending(true);
    setSuccessMsg('');
    setErrorMsg('');
    setSendResult(null);

    try {
      const response = await api.post('/timetables/forward-emails', {
        timetableIds: selectedTimetableIds,
        headTeacherIds,
        recipientTeacherIds,
        emailType,
        customMessage,
        emailTheme,
        pdfTheme
      });
      setSendResult(response.data);
      setSuccessMsg('Email forwarding run completed!');
    } catch (err) {
      setErrorMsg('Failed to forward emails: ' + (err.response?.data?.error || err.message));
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-up pb-12">
      {/* Title */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Mail className="h-6 w-6 text-amber-500" />
            Email Forwarding Center
          </h1>
          <p className="text-sm text-slate-400">
            Send schedules and work reports wrapped in premium templates to teachers and designated Head Teachers.
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-lg text-sm">
          <CheckCircle className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-lg text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Form configuration & saved timetables */}
        <div className="lg:col-span-2 space-y-6">
          {/* Timetables Selection */}
          <div className="glass-panel p-6 space-y-4">
            <h2 className="text-lg font-semibold text-slate-200 flex items-center gap-2 border-b border-white/5 pb-2">
              <Layout className="h-5 w-5 text-amber-500" />
              1. Select Timetable(s) to Send
            </h2>
            <p className="text-xs text-slate-400">
              Select one or more timetables. Personalized PDFs will be generated for each checked timetable.
            </p>
            {timetables.length === 0 ? (
              <p className="text-sm text-slate-400 italic">No saved timetables found.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto pr-2">
                {timetables.map((tt) => (
                  <button
                    key={tt.id}
                    onClick={() => toggleTimetable(tt.id)}
                    className={`flex items-center justify-between p-3 rounded-lg border text-left transition-all ${
                      selectedTimetableIds.includes(tt.id)
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div>
                      <div className="font-medium text-sm">{tt.name}</div>
                      <div className="text-xs opacity-60">
                        {tt._count?.entries || 0} entries {tt.isActive && '• Active'}
                      </div>
                    </div>
                    <div className={`h-4 w-4 rounded border flex items-center justify-center ${
                      selectedTimetableIds.includes(tt.id) ? 'bg-amber-500 border-amber-600 text-slate-900' : 'border-slate-500'
                    }`}>
                      {selectedTimetableIds.includes(tt.id) && '✓'}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Email Settings */}
          <div className="glass-panel p-6 space-y-4">
            <h2 className="text-lg font-semibold text-slate-200 flex items-center gap-2 border-b border-white/5 pb-2">
              <Sparkles className="h-5 w-5 text-amber-500" />
              2. Custom Message & Theme Settings
            </h2>

            {/* Toggle types */}
            <div className="grid grid-cols-2 gap-2 bg-slate-900/55 p-1 rounded-lg border border-white/5">
              <button
                type="button"
                onClick={() => setEmailType('schedule')}
                className={`py-2 px-3 rounded-md text-sm font-medium transition-all ${
                  emailType === 'schedule' ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Forward Schedules
              </button>
              <button
                type="button"
                onClick={() => setEmailType('report')}
                className={`py-2 px-3 rounded-md text-sm font-medium transition-all ${
                  emailType === 'report' ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Forward Work Reports
              </button>
            </div>

            {/* Custom Message Area */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Email Message Text
              </label>
              <textarea
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                rows={6}
                className="w-full bg-slate-900/60 border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-amber-500/50 font-mono"
                placeholder="Write your email body here..."
              />
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                <Info className="h-3 w-3 text-amber-500" />
                You can use <code>[Teacher Name]</code> to automatically insert the recipient's name.
              </p>
            </div>

            {/* Visual Themes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  3. Choose Email Theme
                </label>
                <div className="flex flex-col gap-2">
                  {VISUAL_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setEmailTheme(theme.id)}
                      className={`flex flex-col p-2.5 rounded-lg border text-left transition-all bg-gradient-to-br ${theme.color} ${
                        emailTheme === theme.id ? 'ring-2 ring-amber-500/80 border-transparent scale-[1.01]' : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <span className="text-xs font-bold text-slate-200">{theme.name}</span>
                      <span className="text-[10px] text-slate-400 mt-0.5 leading-tight">{theme.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  4. Choose PDF Layout Theme
                </label>
                <div className="flex flex-col gap-2">
                  {PDF_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setPdfTheme(theme.id)}
                      className={`flex flex-col p-2.5 rounded-lg border text-left transition-all bg-gradient-to-br ${theme.color} ${
                        pdfTheme === theme.id ? 'ring-2 ring-amber-500/80 border-transparent scale-[1.01]' : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <span className="text-xs font-bold text-slate-200">{theme.name}</span>
                      <span className="text-[10px] text-slate-400 mt-0.5 leading-tight">{theme.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Send triggers */}
            <div className="pt-2">
              <button
                type="button"
                disabled={sending || selectedTimetableIds.length === 0}
                onClick={handleSendEmails}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 hover:from-amber-400 hover:to-orange-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? (
                  <>
                    <Spinner size="sm" /> Sending Forwarded Emails...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" /> Send Forwarded Emails
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right column: Recipient Options & Roles */}
        <div className="space-y-6">
          <div className="glass-panel p-6 space-y-4">
            <div className="flex flex-col gap-1 border-b border-white/5 pb-2">
              <h2 className="text-lg font-semibold text-slate-200 flex items-center gap-2">
                <Users className="h-5 w-5 text-amber-500" />
                Recipient Directory & Options
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Check <strong>Send</strong> to email the teacher (uncheck to exclude/mute). Check <strong>Head</strong> to designate them as a Head Teacher (attaches the full school timetable).
              </p>
            </div>

            {/* Search and Bulk Actions */}
            <div className="space-y-3">
              <input
                type="text"
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                placeholder="Search teachers by name or email..."
                className="w-full bg-slate-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSelectAllRecipients}
                  className="text-[10px] bg-slate-800/80 hover:bg-slate-750 text-slate-300 px-2 py-1 rounded border border-white/5 transition-all"
                >
                  Inform All
                </button>
                <button
                  type="button"
                  onClick={handleSelectNoneRecipients}
                  className="text-[10px] bg-slate-800/80 hover:bg-slate-750 text-slate-300 px-2 py-1 rounded border border-white/5 transition-all"
                >
                  Mute All (Do Not Inform)
                </button>
              </div>
            </div>

            <div className="max-h-[380px] overflow-y-auto border border-white/5 rounded-lg bg-slate-900/30 p-2 divide-y divide-white/5">
              {teachers.filter(t =>
                t.name.toLowerCase().includes(teacherSearch.toLowerCase()) ||
                (t.email && t.email.toLowerCase().includes(teacherSearch.toLowerCase()))
              ).length === 0 ? (
                <p className="text-sm text-slate-400 italic p-3 text-center">
                  {teachers.length === 0 ? 'No teachers registered.' : 'No teachers match search.'}
                </p>
              ) : (
                teachers.filter(t =>
                  t.name.toLowerCase().includes(teacherSearch.toLowerCase()) ||
                  (t.email && t.email.toLowerCase().includes(teacherSearch.toLowerCase()))
                ).map((teacher) => {
                  const hasEmail = teacher.email && teacher.email.includes('@');
                  const isRecipient = recipientTeacherIds.includes(teacher.id);
                  const isHead = headTeacherIds.includes(teacher.id);

                  return (
                    <div key={teacher.id} className={`flex items-center justify-between py-2.5 px-2 hover:bg-white/5 transition-all rounded ${!isRecipient ? 'opacity-55' : ''}`}>
                      <div className="flex flex-col min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-medium text-slate-200 truncate">{teacher.name}</span>
                          {teacher.isHeadTeacher && (
                            <span className="text-[9px] bg-amber-500/10 text-amber-400 px-1 py-0.5 rounded border border-amber-500/20 font-semibold uppercase">
                              Head
                            </span>
                          )}
                        </div>
                        <span className={`text-[10px] truncate ${hasEmail ? 'text-slate-500' : 'text-rose-400 flex items-center gap-0.5'}`}>
                          {!hasEmail && <AlertTriangle className="h-2.5 w-2.5 shrink-0" />}
                          {teacher.email || 'No email registered'}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        {/* Send Toggle (Do Not Inform option) */}
                        <label className="flex flex-col items-center gap-0.5 cursor-pointer">
                          <span className="text-[9px] text-slate-400 select-none uppercase tracking-wider">Send</span>
                          <input
                            type="checkbox"
                            checked={isRecipient}
                            onChange={() => toggleRecipientTeacher(teacher.id)}
                            disabled={!hasEmail}
                            className="rounded border-slate-700 bg-slate-800 text-amber-500 focus:ring-amber-500/50 h-4 w-4 disabled:opacity-30 disabled:cursor-not-allowed"
                          />
                        </label>

                        {/* Head Teacher Designation Toggle */}
                        <label className="flex flex-col items-center gap-0.5 cursor-pointer">
                          <span className="text-[9px] text-slate-400 select-none uppercase tracking-wider">Head</span>
                          <input
                            type="checkbox"
                            checked={isHead}
                            onChange={() => toggleHeadTeacher(teacher.id)}
                            className="rounded border-slate-700 bg-slate-800 text-amber-500 focus:ring-amber-500/50 h-4 w-4"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-2 pt-2">
              <button
                onClick={handleSaveHeadTeachers}
                disabled={savingHeadTeachers}
                className="w-full bg-slate-800 hover:bg-slate-750 text-amber-400 border border-amber-500/20 py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50 text-sm font-medium"
              >
                {savingHeadTeachers ? (
                  <>
                    <Spinner size="sm" /> Saving Head Teacher Roles...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" /> Save Head Teacher Roles to DB
                  </>
                )}
              </button>
              <p className="text-[10px] text-slate-400 italic text-center">
                * Note: Email toggles (Send/Mute) are temporary for this forwarding run. Head status can be persisted to the DB.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Progress & logs report */}
      {sendResult && (
        <div className="glass-panel p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-200 border-b border-white/5 pb-2">
            Sending Report & Logs
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
              <div className="text-xs text-slate-400 uppercase tracking-wider">Sent Successfully</div>
              <div className="text-2xl font-bold text-emerald-400 mt-1">{sendResult.sent?.length || 0}</div>
            </div>
            <div className="p-4 rounded-lg bg-slate-900/50 border border-white/5">
              <div className="text-xs text-slate-400 uppercase tracking-wider">Skipped or Failed</div>
              <div className="text-2xl font-bold text-slate-300 mt-1">{sendResult.skipped?.length || 0}</div>
            </div>
          </div>

          <div className="space-y-2 mt-4">
            <h3 className="text-sm font-semibold text-slate-300">Detailed Logs</h3>
            <div className="max-h-60 overflow-y-auto border border-white/5 rounded-lg bg-slate-950/60 p-3 divide-y divide-white/5 font-mono text-xs">
              {sendResult.sent?.map((s, idx) => (
                <div key={`sent-${idx}`} className="py-1.5 flex items-center justify-between text-emerald-400">
                  <span>✓ {s.name} ({s.email})</span>
                  <span>Sent successfully</span>
                </div>
              ))}
              {sendResult.skipped?.map((s, idx) => (
                <div key={`skipped-${idx}`} className="py-1.5 flex items-center justify-between text-rose-400">
                  <span>⚠ {s.name}</span>
                  <span>{s.reason}</span>
                </div>
              ))}
              {(!sendResult.sent?.length && !sendResult.skipped?.length) && (
                <div className="text-slate-500 italic py-2 text-center">No logs generated.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
