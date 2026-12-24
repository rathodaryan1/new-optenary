import { useState } from 'react';
import {
  Plus,
  Mail,
  FolderKanban,
  CheckSquare,
  Trash2,
  Edit2,
  X,
  KeyRound,
  Eye,
  EyeOff,
  RefreshCw,
  Copy,
  Check,
} from 'lucide-react';
import { useAuth, generateStrongPassword } from '../auth/AuthContext';
import { usePlatform } from '../platformContext';
import PlatformLayout from '../components/PlatformLayout';
import type { TeamMember } from '../types';

export default function AdminTeamPage() {
  const { teamMembers, tasks, projects, addTeamMember, updateTeamMember, deleteTeamMember } =
    usePlatform();
  const { role, provisionUserCredentials, getProvisionedEmails } = useAuth();

  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<TeamMember | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [memberPassword, setMemberPassword] = useState('');
  const [showMemberPassword, setShowMemberPassword] = useState(false);
  const [teamFeedback, setTeamFeedback] = useState<string | null>(null);

  // Dedicated Staff Password Modal
  const [passwordModalMember, setPasswordModalMember] = useState<TeamMember | null>(null);
  const [staffEmailInput, setStaffEmailInput] = useState('');
  const [staffPasswordInput, setStaffPasswordInput] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [copiedStaffCreds, setCopiedStaffCreds] = useState(false);

  const openCreateModal = () => {
    setEditingMember(null);
    setName('');
    setEmail('');
    setRoleTitle('');
    setDepartment('Engineering');
    setMemberPassword('');
    setShowMemberPassword(false);
    setShowModal(true);
  };

  const openEditModal = (member: TeamMember) => {
    setEditingMember(member);
    setName(member.name);
    setEmail(member.email);
    setRoleTitle(member.roleTitle);
    setDepartment(member.department);
    setMemberPassword('');
    setShowMemberPassword(false);
    setShowModal(true);
  };

  const openPasswordModal = (member: TeamMember) => {
    setPasswordModalMember(member);
    setStaffEmailInput(member.email);
    setStaffPasswordInput('');
    setShowStaffPassword(false);
    setPasswordError(null);
    setCopiedStaffCreds(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    let targetMemberId = editingMember?.id;

    if (editingMember) {
      updateTeamMember(editingMember.id, {
        name: name.trim(),
        email: email.trim(),
        roleTitle: roleTitle.trim(),
        department,
      });
    } else {
      const created = addTeamMember({
        name: name.trim(),
        email: email.trim(),
        roleTitle: roleTitle.trim() || 'Software Engineer',
        department,
        avatarUrl: name.trim().slice(0, 2).toUpperCase(),
      });
      targetMemberId = created.id;
    }

    if (role === 'admin' && memberPassword.trim().length >= 6) {
      const res = await provisionUserCredentials({
        email: email.trim(),
        password: memberPassword.trim(),
        fullName: name.trim(),
        role: 'team',
        teamMemberId: targetMemberId,
      });
      setTeamFeedback(res.message);
    }

    setShowModal(false);
  };

  const handleSaveStaffCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalMember) return;
    setPasswordError(null);
    const trimmedEmail = staffEmailInput.trim().toLowerCase();
    if (!trimmedEmail || staffPasswordInput.trim().length < 6) {
      setPasswordError('Enter a valid email and password of at least 6 characters.');
      return;
    }

    setSavingPassword(true);
    try {
      if (trimmedEmail !== passwordModalMember.email.trim().toLowerCase()) {
        updateTeamMember(passwordModalMember.id, { email: trimmedEmail });
      }
      const res = await provisionUserCredentials({
        email: trimmedEmail,
        password: staffPasswordInput.trim(),
        fullName: passwordModalMember.name,
        role: 'team',
        teamMemberId: passwordModalMember.id,
      });
      if (!res.ok) {
        setPasswordError(res.message);
        return;
      }
      setTeamFeedback(res.message);
      setPasswordModalMember(null);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleCopyStaffCreds = async () => {
    if (!staffEmailInput.trim() || !staffPasswordInput.trim()) return;
    const text = `Optenary Staff Login\nEmail: ${staffEmailInput.trim()}\nPassword: ${staffPasswordInput.trim()}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedStaffCreds(true);
      setTimeout(() => setCopiedStaffCreds(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <PlatformLayout
      title="Engineering & Operations Team"
      subtitle="Section 08 Spec: Staff allocation, active sprint capacity, and department oversight."
      actions={
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold tracking-tight hover:brightness-110 shadow-[0_4px_16px_rgba(139,92,246,0.25)] transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Team Member</span>
        </button>
      }
    >
      <div className="space-y-6">
        {teamFeedback && (
          <div className="p-3 rounded-xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 text-xs text-[#E9D5FF] flex items-center justify-between">
            <span>{teamFeedback}</span>
            <button onClick={() => setTeamFeedback(null)} className="text-white/60 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Team Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {teamMembers.map((member) => {
            const memberTasks = tasks.filter((t) => t.assignedTo === member.id && !t.isCompleted);

            // Compute member's active projects
            const memberProjects = projects.filter(
              (p) =>
                p.teamMembers.some((tm) => tm.name.toLowerCase().includes(member.name.toLowerCase())) ||
                tasks.some((t) => t.projectId === p.id && t.assignedTo === member.id)
            );

            // Workload calculation: 4 active tasks = 100% capacity
            const workloadPct = Math.min(Math.round((memberTasks.length / 4) * 100), 100);

            return (
              <div
                key={member.id}
                className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.08] hover:border-white/[0.15] transition-all flex flex-col justify-between space-y-4 relative group text-xs"
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#8B5CF6]/20 to-purple-500/20 border border-[#8B5CF6]/30 flex items-center justify-center font-bold text-white text-sm font-mono">
                      {member.avatarUrl || member.name.slice(0, 2).toUpperCase()}
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {role === 'admin' && (
                        <button
                          onClick={() => openPasswordModal(member)}
                          className="p-1 rounded bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/30 text-[#C4B5FD]"
                          title="Set / Reset Login Password"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => openEditModal(member)}
                        className="p-1 rounded bg-white/[0.05] hover:bg-white/[0.1] text-white/70"
                        title="Edit member"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setMemberToDelete(member)}
                        className="p-1 rounded bg-white/[0.05] hover:bg-red-500/20 text-white/70 hover:text-red-400"
                        title="Deactivate / Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-white tracking-tight">{member.name}</h3>
                  <div className="text-[11px] text-[#C4B5FD] font-mono mt-0.5">{member.roleTitle}</div>
                  <div className="text-[10px] text-white/40 font-mono mt-0.5">{member.department}</div>

                  <div className="pt-3 mt-3 border-t border-white/[0.04] space-y-2">
                    <div className="flex items-center gap-2 text-white/60 text-[11px] font-mono truncate">
                      <Mail className="w-3 h-3 flex-none text-white/40" />
                      <span className="truncate">{member.email}</span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-white/50">
                      <span className="flex items-center gap-1">
                        <FolderKanban className="w-3 h-3 text-[#C4B5FD]" />
                        <span>{memberProjects.length} Projects</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <CheckSquare className="w-3 h-3 text-orange-400" />
                        <span>{memberTasks.length} Active Tasks</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Workload Meter */}
                <div className="pt-2 border-t border-white/[0.04] space-y-1.5 font-mono">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-white/40">Sprint Capacity</span>
                    <span
                      className={`font-bold ${
                        workloadPct >= 80 ? 'text-orange-400' : 'text-[#C4B5FD]'
                      }`}
                    >
                      {workloadPct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        workloadPct >= 80 ? 'bg-orange-400' : 'bg-[#8B5CF6]'
                      }`}
                      style={{ width: `${workloadPct}%` }}
                    />
                  </div>
                  {role === 'admin' && (
                    <button
                      onClick={() => openPasswordModal(member)}
                      className="w-full mt-2 py-1.5 px-2.5 rounded-lg bg-[#8B5CF6]/12 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/30 text-[#E9D5FF] text-[10px] font-mono flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>
                        {getProvisionedEmails().includes(member.email.trim().toLowerCase())
                          ? 'Reset Staff Password'
                          : 'Set Staff Password'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add / Edit Member Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0E1013] border border-white/[0.15] rounded-2xl p-6 shadow-2xl space-y-4 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h3 className="text-base font-bold text-white">
                {editingMember ? 'Edit Team Member' : 'Add Team Member'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-white/70 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aryan Rathod"
                  className="w-full bg-[#111316] border border-white/[0.1] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              <div>
                <label className="block text-white/70 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aryan@optenary.in"
                  className="w-full bg-[#111316] border border-white/[0.1] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              <div>
                <label className="block text-white/70 mb-1">Role Title *</label>
                <input
                  type="text"
                  required
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="e.g. Lead Full-Stack Architect"
                  className="w-full bg-[#111316] border border-white/[0.1] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              <div>
                <label className="block text-white/70 mb-1">Department</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-[#111316] border border-white/[0.1] rounded-xl px-3 py-2 text-white focus:outline-none font-mono"
                >
                  <option value="Engineering & Architecture">Engineering & Architecture</option>
                  <option value="Infrastructure & Cloud">Infrastructure & Cloud</option>
                  <option value="Frontend & Mobile">Frontend & Mobile</option>
                  <option value="Design Systems & UI/UX">Design Systems & UI/UX</option>
                  <option value="Product Operations">Product Operations</option>
                </select>
              </div>

              {role === 'admin' && (
                <div className="pt-2 border-t border-white/[0.08]">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-white/70">
                      {editingMember ? 'Reset Staff Login Password (Optional)' : 'Staff Login Password (Optional)'}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMemberPassword(generateStrongPassword());
                        setShowMemberPassword(true);
                      }}
                      className="text-[10px] font-mono text-[#C4B5FD] hover:underline flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Generate Password
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showMemberPassword ? 'text' : 'password'}
                      value={memberPassword}
                      onChange={(e) => setMemberPassword(e.target.value)}
                      placeholder="Min 6 characters (Admin-only)"
                      className="w-full bg-[#111316] border border-white/[0.1] rounded-xl px-3 py-2 pr-9 text-white font-mono focus:outline-none focus:border-[#8B5CF6]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowMemberPassword(!showMemberPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                    >
                      {showMemberPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-white/70"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white font-bold hover:brightness-110 shadow-[0_4px_16px_rgba(139,92,246,0.25)]"
                >
                  Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dedicated Staff Password Modal */}
      {passwordModalMember && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveStaffCredentials}
            className="w-full max-w-md bg-[#0E1013] border border-[#8B5CF6]/35 rounded-2xl p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#C4B5FD]" />
                <h3 className="text-base font-bold text-white">Staff Login Credentials</h3>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalMember(null)}
                className="p-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-white/65 leading-relaxed">
              Set or update portal login email and password for <strong className="text-white">{passwordModalMember.name}</strong>.
            </p>

            {passwordError && (
              <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/35 text-red-200">
                {passwordError}
              </div>
            )}

            <div>
              <label className="block text-white/70 mb-1">Staff Email *</label>
              <input
                type="email"
                required
                value={staffEmailInput}
                onChange={(e) => setStaffEmailInput(e.target.value)}
                className="w-full bg-[#111316] border border-white/[0.1] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-white/70">New Password *</label>
                <button
                  type="button"
                  onClick={() => {
                    setStaffPasswordInput(generateStrongPassword());
                    setShowStaffPassword(true);
                  }}
                  className="text-[10px] font-mono text-[#C4B5FD] hover:underline flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Generate Strong
                </button>
              </div>
              <div className="relative">
                <input
                  type={showStaffPassword ? 'text' : 'password'}
                  required
                  value={staffPasswordInput}
                  onChange={(e) => setStaffPasswordInput(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full bg-[#111316] border border-white/[0.1] rounded-xl px-3 py-2 pr-9 text-white font-mono focus:outline-none focus:border-[#8B5CF6]"
                />
                <button
                  type="button"
                  onClick={() => setShowStaffPassword(!showStaffPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                >
                  {showStaffPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={handleCopyStaffCreds}
                disabled={!staffEmailInput.trim() || staffPasswordInput.trim().length < 6}
                className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-40 text-white/80 flex items-center gap-1.5"
              >
                {copiedStaffCreds ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedStaffCreds ? 'Copied' : 'Copy Login'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalMember(null)}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-white/70"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-4 py-1.5 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white font-bold"
                >
                  {savingPassword ? 'Saving...' : 'Save Password'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Delete Member Confirmation Modal */}
      {memberToDelete && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0E1013] border border-white/[0.15] rounded-2xl p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center gap-2 text-red-400 pb-2 border-b border-white/[0.08]">
              <Trash2 className="w-4 h-4" />
              <h3 className="text-base font-bold text-white">Deactivate Member</h3>
            </div>
            <p className="text-white/70 leading-relaxed">
              Are you sure you want to deactivate <strong className="text-white">{memberToDelete.name}</strong>?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMemberToDelete(null)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-white/70"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteTeamMember(memberToDelete.id);
                  setMemberToDelete(null);
                }}
                className="px-4 py-1.5 rounded-lg bg-red-500 text-white font-bold hover:bg-red-600 shadow-[0_4px_16px_rgba(239,68,68,0.3)]"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </PlatformLayout>
  );
}
