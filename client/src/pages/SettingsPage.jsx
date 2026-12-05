import { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Loader2, ShieldCheck, User } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiService } from '../services/api';

export const SettingsPage = () => {
  const { user, updateProfile, updatePassword } = useAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState(null);
  const [fullName, setFullName] = useState(user?.user_metadata?.full_name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    apiService
      .getStats()
      .then((res) => setStats(res.stats))
      .catch(() => {});
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({ fullName });
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }

    setSavingPassword(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <DashboardLayout
      stats={stats}
      title="Profile & Settings"
      subtitle="Manage your CloudVault account details and security preferences"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Details */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#0d1424]/90 p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Account Profile</h2>
              <p className="text-xs text-slate-400">Update your display name</p>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">Email Address</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full rounded-xl border border-slate-800 bg-[#070b14] px-4 py-2.5 text-sm text-slate-400 cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="settings-name" className="block text-xs font-medium text-slate-300">
                Full Name
              </label>
              <input
                id="settings-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-slate-800 bg-[#090f1d] px-4 py-2.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">User ID (Supabase UUID)</label>
              <input
                type="text"
                disabled
                value={user?.id || ''}
                className="w-full rounded-xl border border-slate-800 bg-[#070b14] px-4 py-2.5 text-xs font-mono text-slate-500 cursor-not-allowed"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition-colors"
            >
              {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Profile
            </button>
          </form>
        </section>

        {/* Password Update */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#0d1424]/90 p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Security & Password</h2>
              <p className="text-xs text-slate-400">Change your Supabase Auth password</p>
            </div>
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="new-pw" className="block text-xs font-medium text-slate-300">
                New Password
              </label>
              <input
                id="new-pw"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-slate-800 bg-[#090f1d] px-4 py-2.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirm-pw" className="block text-xs font-medium text-slate-300">
                Confirm New Password
              </label>
              <input
                id="confirm-pw"
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-800 bg-[#090f1d] px-4 py-2.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50 transition-colors"
            >
              {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Password
            </button>
          </form>
        </section>
      </div>

      {/* Cloud Architecture Security Posture */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0d1424]/90 p-6">
        <div className="flex items-center gap-2.5 mb-4">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h3 className="text-base font-semibold text-white">Active Security Controls</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            'Private Supabase Bucket (No Public URLs)',
            'JWT Token Verification on Every API Call',
            '60-Second Expiring Signed Download URLs',
            'Per-User Folder Isolation & RLS Policies',
          ].map((item) => (
            <div
              key={item}
              className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#090f1d] px-3.5 py-3 text-slate-300"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>
    </DashboardLayout>
  );
};
