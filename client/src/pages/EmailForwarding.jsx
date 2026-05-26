import { useState, useEffect } from 'react';
import { Mail, Users, Save, CheckCircle, AlertTriangle, Send, Sparkles, Layout, Info, Check } from 'lucide-react';
import api from '../utils/api.js';
import Spinner from '../components/ui/Spinner.jsx';
import Stepper, { Step } from '../components/ui/Stepper.jsx';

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
    setErrorMsg(''); // Clear errors when interacting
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

  const canNavigateNext = (step) => {
    if (step === 1) {
      if (selectedTimetableIds.length === 0) {
        setErrorMsg('Please select at least one timetable to forward.');
        return false;
      }
    }
    setErrorMsg('');
    setSuccessMsg('');
    return true;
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

  const selectedTimetablesData = timetables.filter(t => selectedTimetableIds.includes(t.id));
  const selectedThemeData = VISUAL_THEMES.find(t => t.id === emailTheme);

  return (
    <div className="animate-slide-up pb-12 px-4 py-5 md:px-7 md:py-7">
      {/* Title */}
      <div className="flex flex-col justify-center items-center gap-2 mb-8">
        <div className="h-14 w-14 rounded-2xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20 shadow-[0_0_20px_rgba(245,158,11,0.15)]">
          <Mail className="h-7 w-7 text-amber-500" />
        </div>
        <h1 className="text-2xl font-display font-bold text-slate-200">
          Email Forwarding
        </h1>
        <p className="text-sm text-slate-400 text-center max-w-lg">
          Follow the steps below to send beautifully formatted schedules and work reports to teachers and Head Teachers.
        </p>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl text-sm animate-fade-in shadow-lg">
          <CheckCircle className="h-5 w-5 shrink-0" />
          <span className="font-medium">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl text-sm animate-shake shadow-lg">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span className="font-medium">{errorMsg}</span>
        </div>
      )}

      <div className="card p-4 md:p-8 w-full">
        <Stepper
          initialStep={1}
          canNavigateNext={canNavigateNext}
          onFinalStepCompleted={handleSendEmails}
          nextButtonText="Continue"
          backButtonText="Back"
          finalButtonText="🚀 Send Emails"
          saving={sending}
        >
          {/* Step 1: Content & Timetables */}
          <Step>
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-white/5 pb-4 mb-4">
                <h2 className="text-xl font-bold text-slate-200 flex items-center gap-2">
                  <Layout className="h-5 w-5 text-amber-500" />
                  Select Content
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  Choose what type of content to send and select the target timetables.
                </p>
              </div>

              <div>
                <label className="label">1. What do you want to forward?</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setEmailType('schedule')}
                    className={`p-4 rounded-xl text-sm font-semibold transition-all border ${
                      emailType === 'schedule' 
                        ? 'bg-amber-500/10 border-amber-500/50 text-amber-400 ring-1 ring-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.1)]' 
                        : 'bg-slate-900/50 border-white/10 text-slate-400 hover:bg-slate-800 hover:border-white/20 hover:text-slate-200'
                    }`}
                  >
                    Teacher Schedules
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmailType('report')}
                    className={`p-4 rounded-xl text-sm font-semibold transition-all border ${
                      emailType === 'report' 
                        ? 'bg-amber-500/10 border-amber-500/50 text-amber-400 ring-1 ring-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.1)]' 
                        : 'bg-slate-900/50 border-white/10 text-slate-400 hover:bg-slate-800 hover:border-white/20 hover:text-slate-200'
                    }`}
                  >
                    Work Reports
                  </button>
                </div>
              </div>

              <div>
                <label className="label">2. Select Timetable(s)</label>
                {timetables.length === 0 ? (
                  <div className="p-6 bg-slate-900/50 rounded-xl border border-white/5 text-center">
                    <p className="text-sm text-slate-400 italic">No saved timetables found. Please generate one first.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                    {timetables.map((tt) => (
                      <button
                        key={tt.id}
                        onClick={() => toggleTimetable(tt.id)}
                        className={`flex items-start justify-between p-4 rounded-xl border text-left transition-all ${
                          selectedTimetableIds.includes(tt.id)
                            ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                            : 'bg-slate-900/50 border-white/10 text-slate-300 hover:bg-white/10 hover:border-white/20'
                        }`}
                      >
                        <div className="flex-1 min-w-0 pr-3">
                          <div className="font-semibold text-sm truncate leading-tight mb-1">{tt.name}</div>
                          <div className="text-xs opacity-60 flex items-center gap-2">
                            <span>{tt._count?.entries || 0} entries</span>
                            {tt.isActive && <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[9px] uppercase">Active</span>}
                          </div>
                        </div>
                        <div className={`mt-0.5 h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          selectedTimetableIds.includes(tt.id) ? 'bg-amber-500 border-amber-600 text-slate-950' : 'border-slate-600 bg-slate-800'
                        }`}>
                          {selectedTimetableIds.includes(tt.id) && <Check size={14} className="stroke-[3]" />}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Step>

          {/* Step 2: Message & Presentation */}
          <Step>
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-white/5 pb-4 mb-4">
                <h2 className="text-xl font-bold text-slate-200 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-amber-500" />
                  Presentation & Styling
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  Customize the message and the visual aesthetic of the emails and PDFs.
                </p>
              </div>

              <div>
                <label className="label">Custom Email Message</label>
                <textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  rows={5}
                  className="input font-mono text-sm resize-y"
                  placeholder="Dear [Teacher Name],\n\nAttached is your official schedule for the upcoming period..."
                />
                <p className="text-xs text-slate-400 mt-2 flex items-center gap-1.5 bg-amber-500/5 p-2 rounded-lg border border-amber-500/10">
                  <Info className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  <span>Use <code>[Teacher Name]</code> to automatically insert each recipient's name.</span>
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="label">Email Template Theme</label>
                  <div className="flex flex-col gap-3">
                    {VISUAL_THEMES.map((theme) => (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setEmailTheme(theme.id)}
                        className={`flex flex-col p-3 rounded-xl border text-left transition-all bg-gradient-to-br ${theme.color} ${
                          emailTheme === theme.id ? 'ring-2 ring-amber-500 ring-offset-2 ring-offset-slate-950 border-transparent shadow-lg scale-[1.02]' : 'opacity-70 hover:opacity-100 hover:scale-[1.01]'
                        }`}
                      >
                        <span className="text-sm font-bold text-slate-200">{theme.name}</span>
                        <span className="text-xs text-slate-400 mt-1">{theme.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="label">PDF Document Layout</label>
                  <div className="flex flex-col gap-3">
                    {PDF_THEMES.map((theme) => (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setPdfTheme(theme.id)}
                        className={`flex flex-col p-3 rounded-xl border text-left transition-all bg-gradient-to-br ${theme.color} ${
                          pdfTheme === theme.id ? 'ring-2 ring-amber-500 ring-offset-2 ring-offset-slate-950 border-transparent shadow-lg scale-[1.02]' : 'opacity-70 hover:opacity-100 hover:scale-[1.01]'
                        }`}
                      >
                        <span className="text-sm font-bold text-slate-200">{theme.name}</span>
                        <span className="text-xs text-slate-400 mt-1">{theme.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Step>

          {/* Step 3: Recipients & Roles */}
          <Step>
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-white/5 pb-4 mb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-200 flex items-center gap-2">
                    <Users className="h-5 w-5 text-amber-500" />
                    Recipients Directory
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Select who will receive the email. Assign <strong>Head</strong> status to include the full school timetable.
                  </p>
                </div>
                
                <button
                  onClick={handleSaveHeadTeachers}
                  disabled={savingHeadTeachers}
                  className="btn-secondary text-xs shrink-0 whitespace-nowrap"
                >
                  {savingHeadTeachers ? <Spinner size="xs" /> : <Save size={14} />}
                  Save Roles to DB
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={teacherSearch}
                      onChange={(e) => setTeacherSearch(e.target.value)}
                      placeholder="Search teachers by name or email..."
                      className="input pl-4"
                    />
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleSelectAllRecipients}
                      className="btn-secondary text-xs"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={handleSelectNoneRecipients}
                      className="btn-secondary text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 hover:border-rose-500/20"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                <div className="max-h-[350px] overflow-y-auto border border-white/5 rounded-xl bg-slate-900/40 p-2 divide-y divide-white/5 custom-scrollbar">
                  {teachers.filter(t =>
                    t.name.toLowerCase().includes(teacherSearch.toLowerCase()) ||
                    (t.email && t.email.toLowerCase().includes(teacherSearch.toLowerCase()))
                  ).length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-sm italic">
                      {teachers.length === 0 ? 'No teachers found in database.' : 'No teachers match your search.'}
                    </div>
                  ) : (
                    teachers.filter(t =>
                      t.name.toLowerCase().includes(teacherSearch.toLowerCase()) ||
                      (t.email && t.email.toLowerCase().includes(teacherSearch.toLowerCase()))
                    ).map((teacher) => {
                      const hasEmail = teacher.email && teacher.email.includes('@');
                      const isRecipient = recipientTeacherIds.includes(teacher.id);
                      const isHead = headTeacherIds.includes(teacher.id);

                      return (
                        <div key={teacher.id} className={`flex items-center justify-between py-3 px-3 hover:bg-white/5 transition-colors rounded-lg ${!isRecipient ? 'opacity-60 grayscale-[30%]' : ''}`}>
                          <div className="flex flex-col min-w-0 pr-4">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-sm font-bold text-slate-200 truncate">{teacher.name}</span>
                              {isHead && (
                                <span className="text-[9px] bg-amber-500/15 text-amber-400 px-1.5 py-0.5 rounded-md border border-amber-500/30 font-bold uppercase tracking-wider">
                                  Head
                                </span>
                              )}
                            </div>
                            <span className={`text-[11px] truncate flex items-center gap-1 ${hasEmail ? 'text-slate-400' : 'text-rose-400/80'}`}>
                              {!hasEmail && <AlertTriangle className="h-3 w-3 shrink-0" />}
                              {teacher.email || 'Missing email address'}
                            </span>
                          </div>

                          <div className="flex items-center gap-5 shrink-0 bg-slate-950/40 p-1.5 rounded-lg border border-white/5">
                            {/* Send Toggle */}
                            <label className="flex items-center gap-2 cursor-pointer group px-2">
                              <span className="text-[10px] font-semibold text-slate-400 group-hover:text-slate-300 uppercase tracking-wider select-none">Send</span>
                              <input
                                type="checkbox"
                                checked={isRecipient}
                                onChange={() => toggleRecipientTeacher(teacher.id)}
                                disabled={!hasEmail}
                                className="rounded border-slate-700 bg-slate-800 text-amber-500 focus:ring-amber-500/50 h-4 w-4 disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed"
                              />
                            </label>

                            <div className="w-px h-5 bg-white/10" />

                            {/* Head Toggle */}
                            <label className="flex items-center gap-2 cursor-pointer group px-2">
                              <span className="text-[10px] font-semibold text-slate-400 group-hover:text-slate-300 uppercase tracking-wider select-none">Head</span>
                              <input
                                type="checkbox"
                                checked={isHead}
                                onChange={() => toggleHeadTeacher(teacher.id)}
                                className="rounded border-slate-700 bg-slate-800 text-amber-500 focus:ring-amber-500/50 h-4 w-4 cursor-pointer"
                              />
                            </label>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </Step>

          {/* Step 4: Review & Send */}
          <Step>
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-white/5 pb-4 mb-4 text-center">
                <div className="inline-flex h-12 w-12 rounded-full bg-emerald-500/10 items-center justify-center mb-3 border border-emerald-500/20">
                  <CheckCircle className="h-6 w-6 text-emerald-500" />
                </div>
                <h2 className="text-xl font-bold text-slate-200">
                  Review & Dispatch
                </h2>
                <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">
                  You are ready to begin the automated email forwarding process.
                </p>
              </div>

              {!sendResult ? (
                <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 max-w-xl mx-auto space-y-4 shadow-inner">
                  <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider border-b border-white/5 pb-2 mb-3">Summary</h3>
                  
                  <div className="grid grid-cols-[100px_1fr] gap-y-3 text-sm">
                    <div className="text-slate-500 font-medium">Content:</div>
                    <div className="text-slate-200 font-bold capitalize">{emailType}s</div>
                    
                    <div className="text-slate-500 font-medium">Timetables:</div>
                    <div className="text-slate-200 font-medium">
                      {selectedTimetablesData.length > 0 
                        ? selectedTimetablesData.map(t => t.name).join(', ') 
                        : <span className="text-rose-400">None Selected</span>}
                    </div>

                    <div className="text-slate-500 font-medium">Recipients:</div>
                    <div className="text-slate-200 font-medium">
                      <span className="text-amber-400 font-bold">{recipientTeacherIds.length}</span> teachers selected
                    </div>

                    <div className="text-slate-500 font-medium">Theme:</div>
                    <div className="text-slate-200 font-medium">{selectedThemeData?.name || emailTheme}</div>
                  </div>

                  <div className="pt-4 mt-2 border-t border-white/5">
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Clicking Complete will immediately begin generating PDFs and dispatching emails via SMTP. This process may take a few minutes depending on the number of recipients.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Results Dashboard */}
                  <div className="grid grid-cols-2 gap-4 max-w-xl mx-auto">
                    <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                      <div className="text-3xl font-display font-bold text-emerald-400 mb-1">{sendResult.sent?.length || 0}</div>
                      <div className="text-[10px] text-emerald-500/80 uppercase tracking-widest font-bold">Successfully Sent</div>
                    </div>
                    <div className="p-5 rounded-2xl bg-slate-900/80 border border-white/10 text-center">
                      <div className="text-3xl font-display font-bold text-slate-300 mb-1">{sendResult.skipped?.length || 0}</div>
                      <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Skipped / Failed</div>
                    </div>
                  </div>

                  {/* Logs */}
                  <div className="bg-slate-950/80 border border-white/5 rounded-xl overflow-hidden max-w-2xl mx-auto shadow-inner">
                    <div className="bg-slate-900/50 px-4 py-2 border-b border-white/5 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Execution Logs</span>
                    </div>
                    <div className="max-h-64 overflow-y-auto p-4 font-mono text-xs space-y-2 custom-scrollbar">
                      {sendResult.sent?.map((s, idx) => (
                        <div key={`sent-${idx}`} className="flex items-start gap-3 text-emerald-400/90">
                          <span className="text-emerald-500/50 select-none">[{new Date().toLocaleTimeString()}]</span>
                          <span>✓ Sent successfully to <strong>{s.name}</strong> &lt;{s.email}&gt;</span>
                        </div>
                      ))}
                      {sendResult.skipped?.map((s, idx) => (
                        <div key={`skipped-${idx}`} className="flex items-start gap-3 text-rose-400/90">
                          <span className="text-rose-500/50 select-none">[{new Date().toLocaleTimeString()}]</span>
                          <span>⚠ Skipped <strong>{s.name}</strong>: {s.reason}</span>
                        </div>
                      ))}
                      {(!sendResult.sent?.length && !sendResult.skipped?.length) && (
                        <div className="text-slate-500 italic text-center py-4">No operations were logged.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Step>

        </Stepper>
      </div>
    </div>
  );
}
