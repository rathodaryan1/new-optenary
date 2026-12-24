import { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Edit2,
  Eye,
  Lock,
  MessageSquare,
  Paperclip,
  Send,
  Trash2,
} from 'lucide-react';
import { usePlatform } from '../platformContext';
import PlatformLayout from '../components/PlatformLayout';
import type { ProjectUpdate } from '../types';

export default function AdminUpdatesPage() {
  const {
    clients,
    projects,
    addProjectUpdate,
    updateProjectUpdate,
    deleteProjectUpdate,
    addAuditLog,
  } = usePlatform();

  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id || 'all');
  const clientProjects = useMemo(
    () =>
      selectedClientId === 'all'
        ? projects
        : projects.filter((p) => p.clientId === selectedClientId),
    [projects, selectedClientId]
  );

  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || '');
  const [updateTitle, setUpdateTitle] = useState('');
  const [updateContent, setUpdateContent] = useState('');
  const [category, setCategory] = useState('Engineering');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [visibility, setVisibility] = useState<'client' | 'internal'>('client');
  const [editingTarget, setEditingTarget] = useState<{
    projectId: string;
    update: ProjectUpdate;
  } | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handlePublish = (publishMode: 'published' | 'draft') => {
    const projectId = selectedProjectId || clientProjects[0]?.id;
    if (!updateTitle.trim() || !updateContent.trim() || !projectId) return;

    const targetProject = projects.find((p) => p.id === projectId);
    const attachments = attachmentUrl.trim()
      ? [{ name: 'Attached Deliverable', url: attachmentUrl.trim() }]
      : [];

    if (editingTarget) {
      updateProjectUpdate(editingTarget.projectId, editingTarget.update.id, {
        title: updateTitle.trim(),
        content: updateContent.trim(),
        tag: category,
        category,
        visibility,
        isPublicToClient: visibility === 'client',
        status: publishMode,
        attachments,
      });
      setEditingTarget(null);
      setSuccessMsg('Updated communication entry.');
    } else {
      addProjectUpdate(projectId, {
        clientId: targetProject?.clientId,
        title: updateTitle.trim(),
        content: updateContent.trim(),
        author: 'Optenary Engineering Team',
        isPublicToClient: visibility === 'client',
        visibility,
        status: publishMode,
        category,
        tag: category,
        attachments,
      });

      addAuditLog({
        actor: 'Administrator',
        action: publishMode === 'draft' ? 'Update Saved as Draft' : 'Client Update Published',
        category: 'project',
        clientId: targetProject?.clientId,
        details: `"${updateTitle.trim()}" for ${targetProject?.companyName || 'Project'} (${
          visibility === 'client' ? 'Visible to Client' : 'Internal Only'
        }).`,
      });
      setSuccessMsg(
        publishMode === 'draft'
          ? 'Saved as draft (not visible to client yet).'
          : 'Published project update successfully.'
      );
    }

    setUpdateTitle('');
    setUpdateContent('');
    setAttachmentUrl('');
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const allUpdates = useMemo(
    () =>
      projects.flatMap((p) =>
        p.updates.map((u) => ({
          ...u,
          projectId: p.id,
          companyName: p.companyName,
          projectTitle: p.title,
        }))
      ),
    [projects]
  );

  return (
    <PlatformLayout
      title="Client Updates & Communication"
      subtitle="Publish milestone progress, release notes & client-visible updates or save private internal logs."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Composer */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4 h-fit">
          <div className="flex items-center gap-2 text-xs font-bold uppercase font-mono text-[#C4B5FD]">
            <MessageSquare className="w-4 h-4" />
            <span>{editingTarget ? 'Edit Update' : 'Compose Project / Client Update'}</span>
          </div>

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Client</label>
              <select
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
              >
                <option value="all">All Clients</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.company}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Project</label>
              <select
                value={selectedProjectId || clientProjects[0]?.id || ''}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
              >
                {clientProjects.length === 0 && <option value="">No project found</option>}
                {clientProjects.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
              >
                <option value="Engineering">Engineering</option>
                <option value="Design">Design</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Deployment">Deployment</option>
                <option value="Billing">Billing</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Visibility</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as 'client' | 'internal')}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
              >
                <option value="client">Visible to Client</option>
                <option value="internal">Internal Only</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Update Title</label>
              <input
                type="text"
                value={updateTitle}
                onChange={(e) => setUpdateTitle(e.target.value)}
                placeholder="e.g. Checkout Integration & Security Audit Complete"
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Description</label>
              <textarea
                rows={4}
                value={updateContent}
                onChange={(e) => setUpdateContent(e.target.value)}
                placeholder="Detailed progress, changes, staging links..."
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">
                Attachment URL (Optional)
              </label>
              <input
                type="url"
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => handlePublish('published')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{editingTarget ? 'Save & Publish' : 'Publish Immediately'}</span>
            </button>
            <button
              type="button"
              onClick={() => handlePublish('draft')}
              className="py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs text-white/80 font-semibold"
            >
              Save Draft
            </button>
          </div>
        </div>

        {/* Feed */}
        <div className="lg:col-span-7 space-y-3">
          {allUpdates.length === 0 ? (
            <div className="p-12 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center text-xs text-white/45">
              No updates published yet.
            </div>
          ) : (
            allUpdates.map((u) => (
              <div
                key={u.id}
                className="p-5 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-white">{u.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase inline-flex items-center gap-1 ${
                          u.isPublicToClient
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {u.isPublicToClient ? <Eye className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        {u.isPublicToClient ? 'Client Visible' : 'Internal Only'}
                      </span>
                      {u.status === 'draft' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-white/10 text-white/60">
                          Draft
                        </span>
                      )}
                      {u.status === 'archived' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-white/10 text-white/40">
                          Archived
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#C4B5FD] mt-0.5">
                      {u.companyName} · {u.projectTitle} · {u.tag || u.category}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingTarget({ projectId: u.projectId, update: u });
                        setSelectedProjectId(u.projectId);
                        setUpdateTitle(u.title);
                        setUpdateContent(u.content);
                        setCategory(u.tag || 'Engineering');
                        setVisibility(u.isPublicToClient ? 'client' : 'internal');
                      }}
                      className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-white/70"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        updateProjectUpdate(u.projectId, u.id, { status: 'archived', isPublicToClient: false })
                      }
                      className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-amber-500/20 text-white/70 hover:text-amber-300"
                      title="Archive Update"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteProjectUpdate(u.projectId, u.id)}
                      className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-red-500/20 text-white/55 hover:text-red-400"
                      title="Delete Update"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-white/75 leading-relaxed">{u.content}</p>

                {u.attachments && u.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {u.attachments.map((a, idx) => (
                      <a
                        key={idx}
                        href={a.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#C4B5FD] hover:underline"
                      >
                        <Paperclip className="w-3 h-3" />
                        <span>{a.name}</span>
                      </a>
                    ))}
                  </div>
                )}

                <div className="text-[10px] font-mono text-white/40 pt-1">
                  By {u.author} · {u.date}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </PlatformLayout>
  );
}
