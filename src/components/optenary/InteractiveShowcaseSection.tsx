import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ExternalLink, Monitor, Smartphone } from 'lucide-react';
import { OPTENARY_PROJECTS } from '../../data/optenaryData';

export default function InteractiveShowcaseSection() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const current = OPTENARY_PROJECTS[selectedIndex] || OPTENARY_PROJECTS[0];

  return (
    <section className="section-pad relative border-b border-[#D9D3C8] bg-[#E9E3D9] text-[#20211F]">
      <div className="container-studio">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C3AED]">
              Web Engineering Showcase
            </span>
            <h2 className="heading-section mt-3 font-display font-bold uppercase text-[#20211F]">
              BUILT TO PERFORM. DESIGNED TO IMPRESS.
            </h2>
          </div>

          <Link
            to="/work"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#20211F] hover:text-[#7C3AED]"
          >
            <span>Explore All Projects</span>
            <ArrowUpRight className="h-4 w-4 text-[#7C3AED]" />
          </Link>
        </div>

        {/* Selector Pills */}
        <div className="mt-8 flex flex-wrap gap-2.5">
          {OPTENARY_PROJECTS.map((proj, idx) => {
            const active = idx === selectedIndex;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                  active
                    ? 'bg-[#20211F] text-[#FFFFFF]'
                    : 'border border-[#D9D3C8] bg-[#FFFFFF] text-[#66635E] hover:border-[#20211F] hover:text-[#20211F]'
                }`}
              >
                {proj.title}
              </button>
            );
          })}
        </div>

        {/* Desktop + Mobile Device Mockups */}
        {current && (
          <div className="mt-10 grid grid-cols-1 items-center gap-8 border-t border-[#D9D3C8] pt-10 lg:grid-cols-12">
            {/* Desktop Browser Mockup */}
            <div className="lg:col-span-8">
              <div className="overflow-hidden rounded-xl border border-[#D9D3C8] bg-[#FFFFFF] shadow-[0_28px_70px_-30px_rgba(32,33,31,0.28)]">
                <div className="flex items-center justify-between border-b border-[#D9D3C8] bg-[#F5F1E9] px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#7C3AED]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#D9D3C8]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#D9D3C8]" />
                  </div>
                  <div className="flex items-center gap-2 rounded-md border border-[#D9D3C8] bg-[#FFFFFF] px-3 py-1 text-[11px] text-[#66635E]">
                    <Monitor className="h-3 w-3 text-[#7C3AED]" />
                    <span className="max-w-[180px] truncate sm:max-w-xs">
                      {current.liveUrl?.replace(/^https?:\/\//, '') || 'optenary.in'}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-[#66635E] hidden sm:inline">
                    {current.industry}
                  </span>
                </div>
                <div className="relative aspect-[16/10] w-full bg-[#FFFFFF]">
                  <img
                    src={current.image}
                    alt={`${current.title} desktop website preview`}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>
            </div>

            {/* Mobile Frame + Editorial Project Notes */}
            <div className="flex flex-col gap-6 lg:col-span-4">
              <div className="mx-auto w-full max-w-[225px] overflow-hidden rounded-[24px] border-2 border-[#20211F] bg-[#20211F] p-2 shadow-xl">
                <div className="mb-2 flex items-center justify-center">
                  <span className="h-1 w-10 rounded-full bg-white/25" />
                </div>
                <div className="overflow-hidden rounded-[16px] bg-[#FFFFFF]">
                  <div className="aspect-[9/14] w-full overflow-hidden">
                    <img
                      src={current.secondaryImage}
                      alt={`${current.title} secondary view`}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex items-center justify-center gap-1.5 bg-[#20211F] py-2 text-[10px] font-medium text-white">
                    <Smartphone className="h-3 w-3 text-[#C4B5FD]" />
                    <span>Responsive View</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#D9D3C8] bg-[#FFFFFF] p-6">
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7C3AED]">
                  {current.category}
                </span>
                <h3 className="mt-1.5 font-display text-xl font-bold text-[#20211F]">
                  {current.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#66635E]">
                  {current.summary}
                </p>

                <div className="mt-4 flex flex-wrap gap-4 border-t border-[#D9D3C8] pt-4 text-xs font-semibold uppercase tracking-wider">
                  <Link
                    to={current.route}
                    className="inline-flex items-center gap-1.5 text-[#7C3AED] hover:text-[#20211F]"
                  >
                    <span>Case Study</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  {current.liveUrl && (
                    <a
                      href={current.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#66635E] hover:text-[#20211F]"
                    >
                      <span>Visit Live</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
