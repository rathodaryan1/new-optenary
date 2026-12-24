import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, Trash2 } from 'lucide-react';
import PlatformLayout from '../components/PlatformLayout';
import { usePlatform } from '../platformContext';

export default function AdminNotificationsPage() {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
  } = usePlatform();

  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const scoped = useMemo(() => {
    const adminNotifs = notifications.filter((n) => n.targetRole !== 'client');
    return filter === 'unread' ? adminNotifs.filter((n) => !n.isRead) : adminNotifs;
  }, [notifications, filter]);

  return (
    <PlatformLayout
      title="Notifications Center"
      subtitle="Real-time alerts for verified payments, overdue invoices, maintenance renewals, client messages & reminder failures."
      actions={
        <div className="flex gap-2">
          <button
            onClick={markAllNotificationsRead}
            className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5 text-[#C4B5FD]" />
            <span>Mark All Read</span>
          </button>
          <button
            onClick={clearNotifications}
            className="px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-semibold text-red-300 flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      }
    >
      <div className="flex gap-2 text-xs">
        <button
          onClick={() => setFilter('all')}
          className={`px-3.5 py-1.5 rounded-xl font-semibold ${
            filter === 'all' ? 'bg-[#8B5CF6] text-white' : 'bg-[#110F1C] border border-white/[0.08] text-white/60'
          }`}
        >
          All Alerts
        </button>
        <button
          onClick={() => setFilter('unread')}
          className={`px-3.5 py-1.5 rounded-xl font-semibold ${
            filter === 'unread' ? 'bg-[#8B5CF6] text-white' : 'bg-[#110F1C] border border-white/[0.08] text-white/60'
          }`}
        >
          Unread Only
        </button>
      </div>

      {scoped.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center space-y-2">
          <Bell className="w-8 h-8 text-[#C4B5FD] mx-auto opacity-60" />
          <div className="text-sm font-bold text-white">Inbox Zero</div>
          <p className="text-xs text-white/50">No alerts match your current view.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {scoped.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                markNotificationRead(n.id);
                if (n.link) navigate(n.link);
              }}
              className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-4 text-xs ${
                n.isRead
                  ? 'bg-[#110F1C]/60 border-white/[0.06] text-white/60'
                  : 'bg-[#110F1C] border-[#8B5CF6]/45 text-white'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#8B5CF6]" />}
                  <span className="font-bold text-sm text-white">{n.title}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-white/[0.06] text-[#C4B5FD]">
                    {n.type}
                  </span>
                </div>
                <p className="text-white/70">{n.description}</p>
              </div>
              <span className="text-[10px] font-mono text-white/45 shrink-0">{n.timestamp}</span>
            </div>
          ))}
        </div>
      )}
    </PlatformLayout>
  );
}
