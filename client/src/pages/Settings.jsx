import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, Key, Database, Info, Mail, CheckCircle, Monitor } from 'lucide-react';
import { useAuthStore } from '../store/authStore.js';
import api from '../utils/api.js';
import Spinner from '../components/ui/Spinner.jsx';
import ViewToggle from '../components/ui/ViewToggle.jsx';

export default function Settings() {
  const { user } = useAuthStore();
  const [saved, setSaved] = useState(false);
  const [smtpSaved, setSmtpSaved] = useState(false);
  const [smtpLoading, setSmtpLoading] = useState(false);
  const [smtp, setSmtp] = useState({
    smtpHost: '', smtpPort: 587, smtpUser: '', smtpPass: '',
    senderEmail: '', senderName: 'Elite Academia',
  });
  const [defaultViewMode, setDefaultViewMode] = useState(localStorage.getItem('defaultViewMode') || 'grid');
  const [uiScale, setUiScale] = useState(localStorage.getItem('uiScale') || '16px');

  const handleViewModeChange = (mode) => {
    setDefaultViewMode(mode);
    localStorage.setItem('defaultViewMode', mode);
  };

  const handleScaleChange = (scale) => {
    setUiScale(scale);
    localStorage.setItem('uiScale', scale);
    document.documentElement.style.fontSize = scale;
  };

  useEffect(() => {
    api.get('/settings').then(r => setSmtp(r.data)).catch(() => {});
  }, []);

  const setS = (k, v) => setSmtp(s => ({ ...s, [k]: v }));

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleSmtpSave = async (e) => {
    e.preventDefault();
    setSmtpLoading(true);
    try {
      await api.put('/settings', smtp);
      setSmtpSaved(true);
      setTimeout(() => setSmtpSaved(false), 3000);
    } catch (err) {
      alert('Failed to save SMTP settings: ' + (err.response?.data?.error || err.message));
    } finally {
      setSmtpLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-slide-up max-w-2xl mx-auto py-4">
      <div>
        <h1 className="page-title flex items-center gap-2">
          <SettingsIcon size={22} className="text-white/60" />
          Settings
        </h1>
        <p className="text-white/40 text-sm mt-1">Configure your Elite Academia platform</p>
      </div>

      {/* Profile */}
      <div className="card p-6">
        <h2 className="section-title flex items-center gap-2 mb-4">
          <Key size={16} className="text-brand-400" />
          Admin Account
        </h2>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Name</label>
              <input className="input" defaultValue={user?.name} />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" defaultValue={user?.email} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">New Password</label>
              <input type="password" className="input" placeholder="Leave blank to keep current" />
            </div>
            <div>
              <label className="label">Confirm Password</label>
              <input type="password" className="input" placeholder="Confirm new password" />
            </div>
          </div>
          <button type="submit" className="btn-primary">
            <Save size={14} />
            {saved ? 'Saved!' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* SMTP Email Config */}
      <div className="card p-6">
        <h2 className="section-title flex items-center gap-2 mb-1">
          <Mail size={16} className="text-emerald-400" />
          Email Server (SMTP)
        </h2>
        <p className="text-white/35 text-xs mb-4">Used for sending timetable PDFs to teachers. Works with Gmail, Outlook, Mailtrap, etc.</p>
        <form onSubmit={handleSmtpSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">SMTP Host</label>
              <input className="input" placeholder="e.g. smtp.gmail.com" value={smtp.smtpHost} onChange={e => setS('smtpHost', e.target.value)} />
            </div>
            <div>
              <label className="label">SMTP Port</label>
              <input type="number" className="input" placeholder="587" value={smtp.smtpPort} onChange={e => setS('smtpPort', +e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Username</label>
              <input className="input" placeholder="your@email.com" value={smtp.smtpUser} onChange={e => setS('smtpUser', e.target.value)} />
            </div>
            <div>
              <label className="label">Password / App Password</label>
              <input type="password" className="input" placeholder="••••••••" value={smtp.smtpPass} onChange={e => setS('smtpPass', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Sender Email (From)</label>
              <input type="email" className="input" placeholder="noreply@myschool.com" value={smtp.senderEmail} onChange={e => setS('senderEmail', e.target.value)} />
            </div>
            <div>
              <label className="label">Sender Name</label>
              <input className="input" placeholder="Elite Academia" value={smtp.senderName} onChange={e => setS('senderName', e.target.value)} />
            </div>
          </div>

          {/* Hint for Gmail */}
          <div className="p-3 rounded-xl bg-brand-500/8 border border-brand-500/20 text-xs text-white/50">
            <span className="text-brand-400 font-semibold">💡 Gmail tip:</span> Host: <code className="text-white/70">smtp.gmail.com</code>, Port: <code className="text-white/70">587</code>. Use an <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer" className="text-brand-400 underline">App Password</a> instead of your regular password.
          </div>

          <button type="submit" disabled={smtpLoading} className="btn-primary">
            {smtpLoading ? <Spinner size="sm" /> : smtpSaved ? <CheckCircle size={14} /> : <Save size={14} />}
            {smtpLoading ? 'Saving…' : smtpSaved ? 'Settings Saved!' : 'Save Email Settings'}
          </button>
        </form>
      </div>

      {/* UI Preferences */}
      <div className="card p-6">
        <h2 className="section-title flex items-center gap-2 mb-4">
          <Monitor size={16} className="text-brand-400" />
          Display Preferences
        </h2>
        
        <div className="space-y-6">
          <div>
            <label className="label mb-2 block">Global Interface Size</label>
            <p className="text-white/35 text-xs mb-3">Adjust the overall size of text, boxes, and spacing across the entire application.</p>
            <div className="flex gap-3">
              {[
                { id: '12px', name: 'Very Small' },
                { id: '14px', name: 'Small' },
                { id: '16px', name: 'Medium (Default)' },
                { id: '18px', name: 'Large' },
                { id: '20px', name: 'Extra Large' }
              ].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => handleScaleChange(opt.id)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    uiScale === opt.id 
                      ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20 ring-2 ring-brand-400/50' 
                      : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {opt.name}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-brand-500/15">
            <label className="label mb-2 block">Default List Layout</label>
            <p className="text-white/35 text-xs mb-3">Choose how data cards (Teachers, Groups, etc.) appear by default when opening pages.</p>
            <div className="inline-block">
              <ViewToggle viewMode={defaultViewMode} setViewMode={handleViewModeChange} />
            </div>
          </div>
        </div>
      </div>

      {/* Scheduling defaults */}
      <div className="card p-6">
        <h2 className="section-title flex items-center gap-2 mb-4">
          <Database size={16} className="text-purple-400" />
          Scheduling Defaults
        </h2>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">School Start Time</label>
              <input type="time" className="input" defaultValue="08:00" />
            </div>
            <div>
              <label className="label">School End Time</label>
              <input type="time" className="input" defaultValue="17:00" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Default Session Duration (minutes)</label>
              <input type="number" min={30} max={180} step={15} className="input" defaultValue={60} />
            </div>
            <div>
              <label className="label">Lunch Break Duration (minutes)</label>
              <input type="number" min={0} max={120} step={15} className="input" defaultValue={60} />
            </div>
          </div>
        </div>
        <button onClick={handleSave} className="btn-primary mt-4">
          <Save size={14} />Save Scheduling Settings
        </button>
      </div>

      {/* About */}
      <div className="card p-6 border-brand-500/20 bg-brand-500/5">
        <h2 className="section-title flex items-center gap-2 mb-3">
          <Info size={16} className="text-brand-400" />
          About Elite Academia
        </h2>
        <div className="text-sm text-white/50 space-y-1.5">
          <div className="flex justify-between"><span>Version</span><span className="text-white/70 font-mono">3.0.0</span></div>
          <div className="flex justify-between"><span>Backend</span><span className="text-white/70">Node.js + Express + MongoDB</span></div>
          <div className="flex justify-between"><span>Frontend</span><span className="text-white/70">React + Vite + Tailwind</span></div>
        </div>
      </div>
    </div>
  );
}
