import { useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  CreditCard,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  RotateCcw,
  User,
} from 'lucide-react';
import PlatformLayout from '../components/PlatformLayout';
import { useAuth, generateStrongPassword } from '../auth/AuthContext';
import { usePlatform } from '../platformContext';
import type { GstMode } from '../types';
import { isSupabaseConfigured } from '../../lib/supabase';

export default function AdminSettingsPage() {
  const { currentUser, role, updateCurrentUser, provisionUserCredentials } = useAuth();
  const { billingSettings, updateBillingSettings, exportDatabaseJSON, resetToDefaults } =
    usePlatform();

  const [activeTab, setActiveTab] = useState<'billing' | 'providers' | 'profile' | 'security' | 'data'>(
    'billing'
  );
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // User profile draft
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Billing & Tax draft
  const [draft, setDraft] = useState(billingSettings);
  const [offsetsInput, setOffsetsInput] = useState(
    (billingSettings.reminderOffsets || [-7, -3, 0, 3, 7]).join(', ')
  );

  const notifySaved = (msg: string) => {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(null), 3500);
  };

  const handleSaveBilling = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedOffsets = offsetsInput
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));

    updateBillingSettings({
      ...draft,
      reminderOffsets: parsedOffsets.length > 0 ? parsedOffsets : [-7, -3, 0, 3, 7],
    });
    notifySaved('Company billing, GST, Razorpay & reminder schedule saved.');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUser({ name: name.trim(), email: email.trim() });
    notifySaved('Administrator profile updated.');
  };

  const handleUpdateAccountPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (!currentUser) return;
    if (newPassword.trim().length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    setUpdatingPassword(true);
    try {
      const res = await provisionUserCredentials({
        email: (email.trim() || currentUser.email).toLowerCase(),
        password: newPassword.trim(),
        fullName: name.trim() || currentUser.name,
        role,
        clientId: currentUser.clientId,
      });
      if (!res.ok) {
        setPasswordError(res.message);
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      notifySaved(res.message);
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <PlatformLayout
      title="Platform & Billing Settings"
      subtitle="Configure company billing profile, GST tax rules, Razorpay gateway, Email/WhatsApp providers, and reminder schedules."
    >
      <div className="max-w-5xl space-y-6">
        {savedBanner && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{savedBanner}</span>
          </div>
        )}

        <div className="flex items-center gap-1 border-b border-white/[0.08] text-xs font-mono overflow-x-auto pb-1">
          {[
            { key: 'billing' as const, label: 'Billing, GST & Razorpay', icon: CreditCard },
            { key: 'providers' as const, label: 'Reminders & Providers', icon: BellRing },
            { key: 'profile' as const, label: 'Admin Profile', icon: User },
            { key: 'security' as const, label: 'Security & RBAC', icon: Lock },
            { key: 'data' as const, label: 'Backups & Data', icon: Database },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl whitespace-nowrap transition-all ${
                  active
                    ? 'border-b-2 border-[#8B5CF6] text-white font-bold bg-white/[0.03]'
                    : 'text-white/50 hover:text-white'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#C4B5FD]' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: BILLING, GST & RAZORPAY */}
        {activeTab === 'billing' && (
          <form onSubmit={handleSaveBilling} className="space-y-6 text-xs">
            <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4">
              <h3 className="text-sm font-bold text-white">Company & Tax Details (Configurable — Zero Invented Data)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Legal / Billing Name</label>
                  <input value={draft.legalName} onChange={(e) => setDraft({ ...draft, legalName: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Billing Email</label>
                  <input value={draft.companyEmail} onChange={(e) => setDraft({ ...draft, companyEmail: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Phone</label>
                  <input value={draft.companyPhone} onChange={(e) => setDraft({ ...draft, companyPhone: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Registered Address</label>
                  <input value={draft.companyAddress} onChange={(e) => setDraft({ ...draft, companyAddress: e.target.value })} placeholder="Enter registered business address" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">GSTIN (Leave empty if non-GST)</label>
                  <input value={draft.gstin} onChange={(e) => setDraft({ ...draft, gstin: e.target.value })} placeholder="Optional GSTIN" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">PAN (Optional)</label>
                  <input value={draft.pan} onChange={(e) => setDraft({ ...draft, pan: e.target.value })} placeholder="Optional PAN" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <label className="flex items-center gap-2 p-3 rounded-xl bg-black/30 border border-white/[0.08] cursor-pointer">
                  <input type="checkbox" checked={draft.isGstRegistered} onChange={(e) => setDraft({ ...draft, isGstRegistered: e.target.checked })} className="accent-[#8B5CF6]" />
                  <span>GST Registered Entity</span>
                </label>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Default GST Mode</label>
                  <select value={draft.defaultGstMode} onChange={(e) => setDraft({ ...draft, defaultGstMode: e.target.value as GstMode })} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                    <option value="none">No GST (Non-GST)</option>
                    <option value="cgst_sgst">CGST + SGST</option>
                    <option value="igst">IGST</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Default Tax Rate (%)</label>
                  <input type="number" min={0} max={28} value={draft.defaultGstRate} onChange={(e) => setDraft({ ...draft, defaultGstRate: Number(e.target.value) || 0 })} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Razorpay Payment Gateway & Direct Transfer Info</h3>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase ${draft.razorpayMode === 'live' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                  {draft.razorpayMode.toUpperCase()} MODE
                </span>
              </div>
              <p className="text-white/55">
                Razorpay Key Secret & Webhook Secret are stored exclusively as Vercel server environment variables (`RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) and are never exposed in frontend code.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Razorpay Public Key ID (Test or Live)</label>
                  <input value={draft.razorpayKeyId} onChange={(e) => setDraft({ ...draft, razorpayKeyId: e.target.value, razorpayMode: e.target.value.startsWith('rzp_live_') ? 'live' : 'test' })} placeholder="rzp_test_xxxxxxxxx" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white font-mono" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">UPI VPA ID (Manual Collection Display)</label>
                  <input value={draft.upiId} onChange={(e) => setDraft({ ...draft, upiId: e.target.value })} placeholder="yourbusiness@upi" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white font-mono" />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Bank Transfer Details (Printed on Invoices)</label>
                  <textarea rows={2} value={draft.bankDetails} onChange={(e) => setDraft({ ...draft, bankDetails: e.target.value })} placeholder="Account Name, Bank, A/C No, IFSC" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
                </div>
              </div>

              <button type="submit" className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white font-bold">
                Save Billing & Tax Configuration
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: REMINDERS & PROVIDERS */}
        {activeTab === 'providers' && (
          <form onSubmit={handleSaveBilling} className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4 text-xs">
            <h3 className="text-sm font-bold text-white">Automated Payment Reminder Schedule & Providers</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">
                  Reminder Day Offsets (Comma-separated relative to due date)
                </label>
                <input value={offsetsInput} onChange={(e) => setOffsetsInput(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white font-mono" />
                <span className="text-[10px] text-white/45">Default: -7, -3, 0, 3, 7 (7d before, 3d before, due day, +3d, +7d)</span>
              </div>
              <div className="flex items-center gap-4 pt-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={draft.autoEmailEnabled} onChange={(e) => setDraft({ ...draft, autoEmailEnabled: e.target.checked })} className="accent-[#8B5CF6]" />
                  <span>Enable Automated Email Reminders</span>
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Optional Email Webhook URL (or configure RESEND_API_KEY on Vercel)</label>
                <input type="url" value={draft.emailWebhookUrl} onChange={(e) => setDraft({ ...draft, emailWebhookUrl: e.target.value })} placeholder="https://..." className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#8B5CF6] text-white font-bold">
              Save Reminder Configuration
            </button>
          </form>
        )}

        {/* TAB 3: PROFILE */}
        {activeTab === 'profile' && (
          <div className="space-y-5">
            <form onSubmit={handleSaveProfile} className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4 text-xs">
              <h3 className="text-sm font-bold text-white">Administrator Profile ({role.toUpperCase()})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Name</label>
                  <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Email</label>
                  <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
                </div>
              </div>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#8B5CF6] text-white font-bold">Update Profile</button>
            </form>

            <form onSubmit={handleUpdateAccountPassword} className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#C4B5FD]" />
                  <h3 className="text-sm font-bold text-white">Update Account Password</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const generated = generateStrongPassword();
                    setNewPassword(generated);
                    setConfirmPassword(generated);
                    setShowPassword(true);
                  }}
                  className="text-[11px] font-mono text-[#C4B5FD] hover:underline flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Generate Strong Password
                </button>
              </div>

              {passwordError && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-200">
                  {passwordError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">New Password</label>
                  <div className="relative">
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full px-3 py-2 pr-9 rounded-xl bg-black/40 border border-white/[0.1] text-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Confirm Password</label>
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={updatingPassword}
                className="px-5 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white font-bold"
              >
                {updatingPassword ? 'Updating...' : 'Save New Password'}
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: SECURITY */}
        {activeTab === 'security' && (
          <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3 text-xs">
            <h3 className="text-sm font-bold text-white">Role-Based Access Control & Database Engine</h3>
            <div className="p-4 rounded-xl bg-black/30 border border-white/[0.07] space-y-2 text-white/75">
              <div><strong>Supabase Connection:</strong> {isSupabaseConfigured ? 'Connected' : 'Local Offline Mode (configure VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY)'}</div>
              <div><strong>Admin Role:</strong> Full access to Clients, Finance, Razorpay/Manual Payments, Expenses, Reports & Settings.</div>
              <div><strong>Team Role:</strong> Assigned Projects, Tasks, Updates & Files only (blocked from Finance & Billing).</div>
              <div><strong>Client Role:</strong> Strictly isolated to own Projects, Public Updates, Contracts, Invoices, Receipts & Messages via Supabase RLS + Client Portal guards.</div>
            </div>
          </div>
        )}

        {/* TAB 5: DATA & BACKUPS */}
        {activeTab === 'data' && (
          <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4 text-xs">
            <h3 className="text-sm font-bold text-white">Database Backup & Cache Reset</h3>
            <div className="flex flex-wrap gap-3">
              <button onClick={exportDatabaseJSON} className="px-4 py-2.5 rounded-xl bg-[#8B5CF6] text-white font-bold flex items-center gap-2">
                <Download className="w-4 h-4" />
                <span>Download Full JSON Backup</span>
              </button>
              <button onClick={resetToDefaults} className="px-4 py-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 font-bold flex items-center gap-2">
                <RotateCcw className="w-4 h-4" />
                <span>Clear Local Browser Cache</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </PlatformLayout>
  );
}
