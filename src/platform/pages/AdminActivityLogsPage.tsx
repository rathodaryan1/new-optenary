import { useMemo, useState } from 'react';
import { Activity, Search } from 'lucide-react';
import PlatformLayout from '../components/PlatformLayout';
import { usePlatform } from '../platformContext';

export default function AdminActivityLogsPage() {
  const { auditLogs } = usePlatform();
  const [category, setCategory] = useState<string>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(
    () =>
      auditLogs.filter((l) => {
        if (category !== 'all' && l.category !== category) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            l.action.toLowerCase().includes(q) ||
            l.details.toLowerCase().includes(q) ||
            l.actor.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [auditLogs, category, search]
  );

  return (
    <PlatformLayout
      title="System & Financial Audit Logs"
      subtitle="Immutable operational trace across billing, payments, reminders, clients, projects & security actions."
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 text-[10px] font-mono uppercase">
          {['all', 'billing', 'expense', 'client', 'project', 'lead', 'task', 'system'].map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-2.5 py-1.5 rounded-lg border ${
                category === c
                  ? 'bg-[#8B5CF6] border-[#8B5CF6] text-white font-bold'
                  : 'bg-[#110F1C] border-white/[0.08] text-white/55'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-white/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter audit logs..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#110F1C] border border-white/[0.08] text-xs text-white"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center space-y-2">
          <Activity className="w-8 h-8 text-[#C4B5FD] mx-auto opacity-60" />
          <div className="text-sm font-bold text-white">No Audit Entries</div>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((log) => (
            <div
              key={log.id}
              className="p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{log.action}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#8B5CF6]/20 text-[#C4B5FD]">
                    {log.category}
                  </span>
                </div>
                <div className="text-white/70">{log.details}</div>
                <div className="text-[10px] font-mono text-white/40">Actor: {log.actor}</div>
              </div>
              <span className="text-[10px] font-mono text-white/45 shrink-0">{log.timestamp}</span>
            </div>
          ))}
        </div>
      )}
    </PlatformLayout>
  );
}
