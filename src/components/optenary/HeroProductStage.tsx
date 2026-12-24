import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bot, Database, Globe, Layers, Workflow } from 'lucide-react';
import { OPTENARY_BRAND } from '../../data/optenaryData';

type StageTab = 'web' | 'saas' | 'ai';

const STAGE_TABS: { id: StageTab; label: string }[] = [
  { id: 'web', label: 'Web Platforms' },
  { id: 'saas', label: 'SaaS & ERP' },
  { id: 'ai', label: 'AI Automation' },
];

export default function HeroProductStage() {
  const [activeTab, setActiveTab] = useState<StageTab>('web');

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border border-[#D9D3C8] bg-[#FFFFFF] p-4 sm:p-5 shadow-[0_24px_60px_-28px_rgba(32,33,31,0.2)]">
      {/* Top Interactive Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D9D3C8]">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#7C3AED]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#D9D3C8]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#D9D3C8]" />
        </div>

        <div
          role="tablist"
          aria-label="Optenary engineering capabilities preview"
          className="flex items-center gap-1 rounded-full bg-[#F5F1E9] p-1 border border-[#D9D3C8]"
        >
          {STAGE_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                  active
                    ? 'bg-[#20211F] text-white shadow-xs'
                    : 'text-[#66635E] hover:text-[#20211F]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Dynamic Stage */}
      <div className="my-4 flex-1 flex flex-col justify-between overflow-hidden rounded-xl border border-[#D9D3C8] bg-[#F5F1E9]/65 p-3 sm:p-4">
        {activeTab === 'web' && (
          <div className="flex h-full flex-col justify-between gap-3">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#D9D3C8] bg-white">
              <img
                src="/images/work/mehta_dairy_studio.webp"
                alt="Mehta Dairy custom web platform engineered by Optenary"
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#7C3AED] font-semibold">
                  Shipped Web Commerce
                </div>
                <div className="text-sm font-display font-bold text-[#20211F]">
                  Mehta Dairy · B2B &amp; D2C Platform
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['React', 'TypeScript', 'Node.js'].map((t) => (
                  <span
                    key={t}
                    className="rounded border border-[#D9D3C8] bg-white px-2 py-0.5 text-[10px] font-mono text-[#20211F]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'saas' && (
          <div className="flex h-full flex-col justify-between gap-3">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#D9D3C8] bg-white">
              <img
                src="/images/work/urban_nest_studio.webp"
                alt="Urban Nest multi-property SaaS platform built by Optenary"
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#7C3AED] font-semibold">
                  Multi-Tenant Cloud SaaS
                </div>
                <div className="text-sm font-display font-bold text-[#20211F]">
                  Urban Nest · Property &amp; Tenant Operations
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['Supabase', 'PostgreSQL', 'Auth'].map((t) => (
                  <span
                    key={t}
                    className="rounded border border-[#D9D3C8] bg-white px-2 py-0.5 text-[10px] font-mono text-[#20211F]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="flex h-full flex-col justify-between gap-3 py-1">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-lg border border-[#D9D3C8] bg-white p-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#F5F1E9] text-[#7C3AED]">
                    <Globe size={15} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#20211F]">Business Triggers &amp; Data</div>
                    <div className="text-[10px] text-[#66635E]">CRM leads, documents &amp; webhooks</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-[#66635E]">Input</span>
              </div>

              <div className="flex justify-center text-[#7C3AED]" aria-hidden="true">
                <Workflow size={16} />
              </div>

              <div className="flex items-center justify-between rounded-lg border-2 border-[#7C3AED]/45 bg-[#20211F] p-3.5 text-white">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#7C3AED] text-white">
                    <Bot size={16} />
                  </div>
                  <div>
                    <div className="text-xs font-bold">Optenary AI Agent Pipeline</div>
                    <div className="text-[10px] text-[#C4B5FD]">
                      Structured tool calls · RAG knowledge retrieval
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-[#7C3AED]/25 px-2 py-0.5 text-[10px] font-mono text-[#C4B5FD]">
                  Active
                </span>
              </div>

              <div className="flex justify-center text-[#7C3AED]" aria-hidden="true">
                <Layers size={16} />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[#D9D3C8] bg-white p-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#F5F1E9] text-[#7C3AED]">
                    <Database size={15} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#20211F]">Verified Operations Sync</div>
                    <div className="text-[10px] text-[#66635E]">PostgreSQL updates, WhatsApp &amp; CRM routing</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-[#7C3AED] font-semibold">Output</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#D9D3C8]">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#7C3AED] font-semibold">
                  Applied Intelligence
                </div>
                <div className="text-sm font-display font-bold text-[#20211F]">
                  Custom AI Agents &amp; Automation
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['Python', 'AI APIs', 'PostgreSQL'].map((t) => (
                  <span
                    key={t}
                    className="rounded border border-[#D9D3C8] bg-white px-2 py-0.5 text-[10px] font-mono text-[#20211F]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Caption Footer */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D9D3C8] bg-[#F5F1E9] px-3.5 py-2.5 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#7C3AED]" />
          <span className="font-display font-semibold tracking-wider text-[#20211F] truncate">
            {OPTENARY_BRAND.name} · {OPTENARY_BRAND.tagline}
          </span>
        </div>
        <Link
          to={
            activeTab === 'web'
              ? '/work/mehta-dairy'
              : activeTab === 'saas'
              ? '/work/urban-nest'
              : '/services/ai-agents-automation'
          }
          className="inline-flex shrink-0 items-center gap-1 font-mono font-semibold text-[#7C3AED] hover:text-[#20211F]"
        >
          <span>Inspect</span>
          <ArrowUpRight size={13} />
        </Link>
      </div>
    </div>
  );
}
