import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, CheckCircle2, ExternalLink } from 'lucide-react';
import SEO from '../components/SEO';
import Breadcrumbs from '../components/Breadcrumbs';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import { ActionLink, Reveal } from '../components/optenary/SectionPrimitives';
import MehtaDairyCaseStudyPage from './MehtaDairyCaseStudyPage';
import { OPTENARY_PROJECTS } from '../data/optenaryData';

interface CaseStudyDetail {
  slug: string;
  title: string;
  subtitle: string;
  industry: string;
  category: string;
  liveUrl?: string;
  image: string;
  secondaryImage: string;
  background: string;
  challenge: string;
  solution: string;
  stack: string[];
  capabilities: string[];
}

const CASE_STUDIES: Record<string, CaseStudyDetail> = {
  'urban-nest': {
    slug: 'urban-nest',
    title: 'Urban Nest',
    subtitle: 'Full-Stack Multi-Property PG & Hostel Management SaaS Platform',
    industry: 'Property & Real Estate Operations',
    category: 'SaaS Platform & Operational Dashboard',
    liveUrl: 'https://urbannest1.vercel.app',
    image: '/images/work/urban_nest_studio.webp',
    secondaryImage: '/images/pg_management.webp',
    background:
      'Urban Nest required an integrated digital platform to replace fragmented manual spreadsheets used for room inventory, tenant onboarding, and monthly rent management across properties.',
    challenge:
      'Managing room-by-room bed availability, resident KYC records, and recurring monthly billing manually led to delays and visibility gaps for property operators.',
    solution:
      'Optenary designed and developed a structured web application powered by React, TypeScript, Supabase, and PostgreSQL, unifying room occupancy tracking, resident management, and admin workflows.',
    stack: ['React', 'TypeScript', 'Supabase', 'PostgreSQL', 'Tailwind CSS'],
    capabilities: [
      'Property, room, and bed inventory management',
      'Tenant profile onboarding and occupancy status tracking',
      'Role-based administrative dashboard with real-time sync',
      'Responsive mobile and desktop operational interface',
    ],
  },
  'vishal-masala': {
    slug: 'vishal-masala',
    title: 'Vishal Masala',
    subtitle: 'Direct-to-Consumer Spices & FMCG Storefront',
    industry: 'FMCG & Spices Retail',
    category: 'D2C E-Commerce Storefront',
    liveUrl: 'https://vishalmasala.vercel.app',
    image: '/images/work/vishal_masala_studio.webp',
    secondaryImage: '/images/vishal_masala.webp',
    background:
      'Vishal Masala set out to bring its regional spice blends and authentic masala packs directly to retail buyers through a clean, accessible online storefront.',
    challenge:
      'Customers browsing on mobile phones needed an intuitive way to compare pack sizes, understand product categories, and initiate purchases without unnecessary checkout friction.',
    solution:
      'Optenary engineered a mobile-first React commerce interface with clear category navigation, clean pack presentation, and straightforward order initiation.',
    stack: ['React', 'TypeScript', 'Tailwind CSS'],
    capabilities: [
      'Mobile-first product discovery and category filtering',
      'Variant and pack-weight product cards',
      'Clean responsive layout across smartphones and desktops',
      'Fast static delivery with structured SEO tags',
    ],
  },
  'shree-enterprise': {
    slug: 'shree-enterprise',
    title: 'Shree Enterprise',
    subtitle: 'B2B Industrial Machinery & Equipment Catalog Platform',
    industry: 'Industrial Manufacturing & Engineering',
    category: 'B2B Industrial Web Platform',
    liveUrl: 'https://shreeenterprisebhavnagar.com',
    image: '/images/work/shree_enterprise_studio.webp',
    secondaryImage: '/images/shree_enterprise.webp',
    background:
      'Shree Enterprise, an industrial machinery manufacturer in Bhavnagar, Gujarat, needed an authoritative digital catalog to present technical machinery specifications cleanly to B2B buyers.',
    challenge:
      'Industrial procurement teams needed structured access to machinery specifications and quick quote inquiry channels instead of static PDF brochures.',
    solution:
      'Optenary built a fast B2B web platform organizing product lines, machine specifications, and direct quote capture in a responsive interface.',
    stack: ['React', 'TypeScript', 'Node.js', 'Tailwind CSS'],
    capabilities: [
      'Categorized industrial equipment directory',
      'Detailed technical specifications layout',
      'Direct B2B inquiry and quote request flow',
      'Clean semantic structure for industrial search visibility',
    ],
  },
  laalo: {
    slug: 'laalo',
    title: 'Laalo',
    subtitle: 'Interactive Web Showcase & Audience Information Platform',
    industry: 'Entertainment & Digital Showcase',
    category: 'Custom Web Platform',
    liveUrl: 'https://laalo-movie.vercel.app',
    image: '/images/work/laalo_studio.webp',
    secondaryImage: '/images/laalo.webp',
    background:
      'Laalo required a dedicated, responsive website to present cast profiles, release details, media announcements, and visitor information ahead of audience campaigns.',
    challenge:
      'Promotional spikes drive simultaneous mobile visitors who expect immediate page loads, legible cast credits, and smooth navigation on cellular connections.',
    solution:
      'Optenary engineered a clean React and TypeScript web platform featuring responsive editorial sections, lightweight transitions, and structured release details.',
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'Framer Motion'],
    capabilities: [
      'Responsive cast, synopsis, and release showcase sections',
      'Fast asset delivery tuned for mobile visitors',
      'Clean interface transitions respecting reduced motion settings',
      'Structured social preview and SEO metadata',
    ],
  },
};

export default function WorkDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const cleanSlug = (slug || '').toLowerCase().trim();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [cleanSlug]);

  if (cleanSlug === 'mehta-dairy') {
    return <MehtaDairyCaseStudyPage />;
  }

  const project = CASE_STUDIES[cleanSlug];

  if (!project) {
    return (
      <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] flex flex-col">
        <SiteHeader />
        <main className="flex-grow flex items-center justify-center px-4 pt-32 pb-20">
          <div className="max-w-lg text-center space-y-6">
            <h1 className="font-heading text-3xl sm:text-4xl font-bold">
              Project Case Study Not Found
            </h1>
            <p className="text-[#66635E]">
              Explore all completed Optenary engineering deployments in our selected works archive.
            </p>
            <ActionLink to="/work" variant="primary">
              View All Projects
            </ActionLink>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const otherProjects = OPTENARY_PROJECTS.filter((p) => p.slug !== project.slug).slice(0, 3);

  const projectSchema = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: `${project.title} — ${project.category}`,
    headline: project.subtitle,
    description: project.background,
    url: `https://optenary.in/work/${project.slug}`,
    author: {
      '@type': 'Organization',
      name: 'Optenary',
      url: 'https://optenary.in',
    },
    about: {
      '@type': 'Organization',
      name: project.title,
      url: project.liveUrl,
    },
  };

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white">
      <SEO
        title={`${project.title} Case Study | Optenary`}
        description={project.background}
        keywords={`${project.title}, ${project.category}, ${project.stack.join(', ')}, Optenary case study`}
        canonicalPath={`/work/${project.slug}`}
        schema={projectSchema}
      />

      <SiteHeader />

      <main>
        <section className="pt-28 pb-16 sm:pt-36 sm:pb-20 bg-[#F5F1E9] relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 editorial-grid-light" aria-hidden="true" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
            <Breadcrumbs
              items={[
                { name: 'Projects', path: '/work' },
                { name: project.title },
              ]}
            />

            <Reveal className="space-y-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3.5 py-1 rounded-full bg-[#E9E3D9] border border-[#7C3AED]/30 text-[11px] font-mono uppercase tracking-[0.16em] text-[#7C3AED] font-semibold">
                  {project.industry}
                </span>
                <span className="px-3.5 py-1 rounded-full bg-white border border-[#D9D3C8] text-[11px] font-mono uppercase tracking-[0.16em] text-[#66635E]">
                  {project.category}
                </span>
              </div>

              <h1 className="font-heading font-extrabold tracking-[-0.04em] leading-[0.98] text-4xl sm:text-6xl text-[#20211F] max-w-4xl">
                {project.title}
              </h1>

              <p className="text-lg sm:text-xl text-[#66635E] max-w-3xl leading-relaxed">
                {project.subtitle}
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-semibold transition-all"
                  >
                    <span>Visit Live Website</span>
                    <ExternalLink size={15} />
                  </a>
                )}
                <Link
                  to="/work"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-[#D9D3C8] hover:border-[#7C3AED] text-sm font-semibold text-[#20211F] transition-colors"
                >
                  <ArrowLeft size={15} />
                  <span>All Projects</span>
                </Link>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="rounded-3xl bg-white border border-[#D9D3C8] p-4 sm:p-6 shadow-[0_20px_56px_rgba(21,19,32,0.08)]">
                <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#EFEAFA] via-[#F7F5FC] to-[#E5DDF8]">
                  <img
                    src={project.image}
                    alt={`${project.title} showcase`}
                    className="w-full h-auto max-h-[640px] object-cover object-top"
                  />
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="py-20 bg-white border-t border-[#D9D3C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="p-7 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]">
                <div className="text-xs font-mono uppercase tracking-[0.16em] text-[#7C3AED] mb-3">
                  01 · Background
                </div>
                <h2 className="font-heading text-xl font-bold mb-3">Context</h2>
                <p className="text-sm text-[#66635E] leading-relaxed">{project.background}</p>
              </div>

              <div className="p-7 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]">
                <div className="text-xs font-mono uppercase tracking-[0.16em] text-[#7C3AED] mb-3">
                  02 · Problem
                </div>
                <h2 className="font-heading text-xl font-bold mb-3">The Challenge</h2>
                <p className="text-sm text-[#66635E] leading-relaxed">{project.challenge}</p>
              </div>

              <div className="p-7 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]">
                <div className="text-xs font-mono uppercase tracking-[0.16em] text-[#7C3AED] mb-3">
                  03 · Engineering
                </div>
                <h2 className="font-heading text-xl font-bold mb-3">The Solution</h2>
                <p className="text-sm text-[#66635E] leading-relaxed">{project.solution}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-5">
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#20211F]">
                  Delivered Capabilities &amp; Stack
                </h2>
                <ul className="space-y-3">
                  {project.capabilities.map((cap) => (
                    <li key={cap} className="flex items-start gap-2.5 text-sm sm:text-base text-[#66635E]">
                      <CheckCircle2 size={17} className="text-[#7C3AED] shrink-0 mt-0.5" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2 pt-2">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="px-3.5 py-1.5 rounded-full bg-[#F5F1E9] border border-[#D9D3C8] text-xs font-mono font-medium text-[#20211F]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#D9D3C8] bg-white p-3 shadow-md">
                <img
                  src={project.secondaryImage}
                  alt={`${project.title} secondary view`}
                  className="w-full h-auto rounded-xl object-cover"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-20 bg-[#E9E3D9] border-t border-[#D9D3C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <h2 className="font-heading text-2xl font-bold text-[#20211F] mb-8">
              Explore More Projects
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {otherProjects.map((item) => (
                <Link
                  key={item.id}
                  to={item.route}
                  className="group p-6 rounded-2xl bg-white border border-[#D9D3C8] hover:border-[#7C3AED]/55 transition-colors flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-[0.15em] text-[#7C3AED]">
                      {item.industry}
                    </div>
                    <h3 className="mt-2 font-heading text-xl font-bold text-[#20211F] group-hover:text-[#7C3AED]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#66635E]">{item.summary}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED]">
                    <span>View Case Study</span>
                    <ArrowUpRight size={14} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <FinalCtaSection />
      </main>

      <SiteFooter />
    </div>
  );
}
