import { useState } from 'react';
import { Settings as SettingsIcon, Save, Key, Bell, Database, Info } from 'lucide-react';
import { useAuthStore } from '../store/authStore.js';

export default function Settings() {
  const { user } = useAuthStore();
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 animate-slide-up max-w-2xl mx-auto py-4">
      <div>
        <h1 className="page-title flex items-center gap-2">
          <SettingsIcon size={22} className="text-surface-900/60 dark:text-white/60" />
          Settings
        </h1>
        <p className="text-surface-900/40 dark:text-white/40 text-sm mt-1">Configure your SchoolSync platform</p>
      </div>

      {/* Profile */}
      <div className="card p-6">
        <h2 className="section-title flex items-center gap-2 mb-4">
          <Key size={16} className="text-brand-400" />
          Admin Account
        </h2>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Name</label>
              <input className="input" defaultValue={user?.name} />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" defaultValue={user?.email} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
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

      {/* Scheduling defaults */}
      <div className="card p-6">
        <h2 className="section-title flex items-center gap-2 mb-4">
          <Database size={16} className="text-purple-400" />
          Scheduling Defaults
        </h2>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">School Start Time</label>
              <input type="time" className="input" defaultValue="08:00" />
            </div>
            <div>
              <label className="label">School End Time</label>
              <input type="time" className="input" defaultValue="17:00" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Default Session Duration (minutes)</label>
              <input type="number" min={30} max={180} step={15} className="input" defaultValue={60} />
            </div>
            <div>
              <label className="label">Lunch Break Duration (minutes)</label>
              <input type="number" min={0} max={120} step={15} className="input" defaultValue={60} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="autoConflict" className="w-4 h-4 rounded accent-brand-500" defaultChecked />
            <label htmlFor="autoConflict" className="text-sm text-surface-900/70 dark:text-white/70 cursor-pointer">
              Automatically detect conflicts after schedule generation
            </label>
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="softRules" className="w-4 h-4 rounded accent-brand-500" defaultChecked />
            <label htmlFor="softRules" className="text-sm text-surface-900/70 dark:text-white/70 cursor-pointer">
              Apply soft rules during generation
            </label>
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
          About SchoolSync
        </h2>
        <div className="text-sm text-surface-900/50 dark:text-white/50 space-y-1.5">
          <div className="flex justify-between">
            <span>Version</span><span className="text-surface-900/70 dark:text-white/70 font-mono">1.0.0</span>
          </div>
          <div className="flex justify-between">
            <span>Backend</span><span className="text-surface-900/70 dark:text-white/70">Node.js + Express</span>
          </div>
          <div className="flex justify-between">
            <span>Database</span><span className="text-surface-900/70 dark:text-white/70">PostgreSQL + Prisma</span>
          </div>
          <div className="flex justify-between">
            <span>Frontend</span><span className="text-surface-900/70 dark:text-white/70">React + Vite + Tailwind</span>
          </div>
        </div>
      </div>
    </div>
  );
}
