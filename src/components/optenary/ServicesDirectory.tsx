import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bot,
  Code2,
  FileCode2,
  Globe,
  Layers,
  LayoutTemplate,
  Monitor,
  ShoppingBag,
  Smartphone,
  Store,
} from 'lucide-react';
import {
  OPTENARY_SERVICES,
  type ServiceCategory,
  type ServiceItem,
} from '../../data/optenaryData';
import { Reveal, SpotlightSurface } from './SectionPrimitives';

const CATEGORIES: ServiceCategory[] = [
  'All',
  'Web & Design',
  'Software & AI',
  'Mobile & Desktop',
  'E-Commerce',
];

function ServiceIcon({ name }: { name: ServiceItem['iconName'] }) {
  const props = { size: 18, strokeWidth: 1.8 };
  switch (name) {
    case 'globe':
      return <Globe {...props} />;
    case 'smartphone':
      return <Smartphone {...props} />;
    case 'layout':
      return <LayoutTemplate {...props} />;
    case 'code':
      return <Code2 {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'bot':
      return <Bot {...props} />;
    case 'shoppingBag':
      return <ShoppingBag {...props} />;
    case 'fileCode':
      return <FileCode2 {...props} />;
    case 'store':
      return <Store {...props} />;
    case 'monitor':
      return <Monitor {...props} />;
  }
}

interface ServicesDirectoryProps {
  showAllHeading?: boolean;
  showBottomCta?: boolean;
}

export default function ServicesDirectory({
  showAllHeading = true,
  showBottomCta = true,
}: ServicesDirectoryProps) {
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>('All');

  const filtered =
    activeCategory === 'All'
      ? OPTENARY_SERVICES
      : OPTENARY_SERVICES.filter((s) => s.category === activeCategory);

  return (
    <section
      id="services"
      className="section-pad relative border-t border-[#D9D3C8] bg-[#E9E3D9] text-[#20211F]"
    >
      <div className="container-studio">
        <div className="flex flex-col items-start justify-between gap-6 border-b border-[#D9D3C8] pb-10 lg:flex-row lg:items-end">
          {showAllHeading ? (
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C3AED]">
                Capabilities
              </span>
              <h2 className="heading-section mt-3 font-display font-bold uppercase text-[#20211F]">
                WHAT WE BUILD.
              </h2>
              <p className="mt-3 max-w-2xl text-base text-[#66635E]">
                Ten specialized technology and software engineering disciplines — built by dedicated developers and UI/UX specialists.
              </p>
            </div>
          ) : (
            <div />
          )}

          <div
            role="tablist"
            aria-label="Filter services by category"
            className="flex flex-wrap gap-2"
          >
            {CATEGORIES.map((category) => {
              const selected = activeCategory === category;
              const count =
                category === 'All'
                  ? OPTENARY_SERVICES.length
                  : OPTENARY_SERVICES.filter((s) => s.category === category).length;

              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveCategory(category)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                    selected
                      ? 'bg-[#7C3AED] text-[#FFFFFF]'
                      : 'border border-[#D9D3C8] bg-[#FFFFFF] text-[#66635E] hover:border-[#20211F] hover:text-[#20211F]'
                  }`}
                >
                  {category === 'All' ? `All Capabilities (${count})` : `${category} (${count})`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Magic/Spotlight Cards on Warm Sand */}
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((service, index) => (
            <Reveal key={service.id} delay={Math.min(index * 0.025, 0.2)}>
              <SpotlightSurface className="h-full rounded-xl border border-[#D9D3C8] bg-[#FFFFFF] transition-colors hover:border-[#20211F]">
                <Link
                  to={service.route}
                  className="group flex h-full flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D9D3C8] bg-[#F5F1E9] text-[#7C3AED] transition-colors group-hover:bg-[#7C3AED] group-hover:text-white group-hover:border-[#7C3AED]">
                        <ServiceIcon name={service.iconName} />
                      </div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#66635E]">
                        {service.category}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#20211F] transition-colors group-hover:text-[#7C3AED]">
                      {service.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#66635E]">
                      {service.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#D9D3C8] space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {service.technologies.slice(0, 3).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-[#D9D3C8] bg-[#F5F1E9] px-2.5 py-0.5 text-[11px] font-medium text-[#20211F]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#7C3AED]">
                      <span>Service Details</span>
                      <ArrowUpRight
                        size={14}
                        className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </div>
                  </div>
                </Link>
              </SpotlightSurface>
            </Reveal>
          ))}
        </div>

        {showBottomCta && (
          <div className="mt-12 text-center">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 rounded-full border border-[#D9D3C8] bg-[#FFFFFF] px-6 py-3 text-sm font-semibold text-[#20211F] transition-colors hover:border-[#20211F]"
            >
              <span>Explore Full Service Directory</span>
              <ArrowUpRight className="h-4 w-4 text-[#7C3AED]" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
