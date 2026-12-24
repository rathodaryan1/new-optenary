import { useEffect } from 'react';
import { Code2, Layers, ShieldCheck, Sparkles, Terminal } from 'lucide-react';
import SEO from '../components/SEO';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import { ActionLink, Reveal, SectionHeader } from '../components/optenary/SectionPrimitives';
import { OPTENARY_BRAND, OPTENARY_TEAM, WHY_OPTENARY_PILLARS } from '../data/optenaryData';

export default function AboutPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const aboutSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        '@id': 'https://optenary.in/about#webpage',
        url: 'https://optenary.in/about',
        name: 'About Optenary — Technology & Software Development Company',
        description:
          'Optenary is a technology and software development company designing and building modern websites, mobile applications, custom SaaS software, and intelligent AI solutions.',
      },
      {
        '@type': 'Organization',
        '@id': 'https://optenary.in/#organization',
        name: 'Optenary',
        url: 'https://optenary.in/',
        email: 'info@optenary.in',
        telephone: '+919316688014',
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white">
      <SEO
        title="About Us | Optenary — Technology & Software Development Company"
        description="Learn about Optenary, a technology and software development company engineering websites, mobile apps, custom software, SaaS platforms, and AI automation."
        keywords="About Optenary, software development company India, custom software engineering, AI automation company, web development company"
        canonicalPath="/about"
        schema={aboutSchema}
      />

      <SiteHeader />

      <main>
        <section className="pt-32 pb-20 sm:pt-40 sm:pb-28 bg-[#F5F1E9] relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 editorial-grid-light" aria-hidden="true" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <Reveal className="max-w-4xl space-y-6">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]" aria-hidden="true" />
                <span>About Optenary</span>
              </div>

              <h1 className="font-heading font-extrabold tracking-[-0.04em] leading-[0.95] text-4xl sm:text-6xl lg:text-7xl text-[#20211F]">
                TECHNOLOGY IS THE TOOL.{' '}
                <span className="font-editorial-serif italic font-normal text-[#7C3AED]">
                  TRANSFORMATION
                </span>{' '}
                IS THE GOAL.
              </h1>

              <p className="text-base sm:text-lg text-[#66635E] leading-relaxed max-w-2xl">
                Optenary is a technology and software development company helping businesses build, modernize, and scale through custom digital products, clean software architecture, and practical AI automation.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <ActionLink to="/contact" variant="primary">
                  Start a Project
                </ActionLink>
                <ActionLink to="/work" variant="outline">
                  View Selected Projects
                </ActionLink>
              </div>

              <div className="pt-6 border-t border-[#D9D3C8] flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-mono uppercase tracking-[0.2em] text-[#66635E]">
                <span className="text-[#7C3AED] font-semibold">{OPTENARY_BRAND.tagline}</span>
                <span aria-hidden="true">/</span>
                <span>{OPTENARY_BRAND.philosophy.join(' · ')}</span>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="py-20 sm:py-28 bg-white border-t border-[#D9D3C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-6 space-y-5">
                <SectionHeader
                  eyebrow="Our Philosophy"
                  title="BUILT ON ENGINEERING CLARITY."
                />
                <p className="text-base sm:text-lg text-[#66635E] leading-relaxed">
                  We work closely with founders, growing businesses, and enterprise teams to turn operational goals into clean, dependable software systems — without unnecessary complexity or technical lock-in.
                </p>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    icon: Terminal,
                    title: 'Code Quality Over Shortcuts',
                    desc: 'Strict TypeScript, clean relational schemas, and modular codebases built for long-term maintenance.',
                  },
                  {
                    icon: ShieldCheck,
                    title: '100% IP & Source Ownership',
                    desc: 'Your repositories, assets, and database schemas remain fully owned by your business.',
                  },
                  {
                    icon: Layers,
                    title: 'Integrated Product Thinking',
                    desc: 'Websites, mobile apps, backend APIs, and ERP dashboards designed as one unified system.',
                  },
                  {
                    icon: Sparkles,
                    title: 'Grounded AI Integration',
                    desc: 'Automation and AI workflows engineered where they save measurable time and operational effort.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="p-6 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]"
                  >
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#D9D3C8] text-[#7C3AED] flex items-center justify-center mb-4">
                      <item.icon size={19} />
                    </div>
                    <h3 className="font-heading text-lg font-bold text-[#20211F]">{item.title}</h3>
                    <p className="mt-2 text-sm text-[#66635E] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {WHY_OPTENARY_PILLARS.slice(0, 3).map((pillar, i) => (
                <div
                  key={pillar.title}
                  className="p-6 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]"
                >
                  <div className="text-xs font-mono font-bold text-[#7C3AED] mb-3">
                    0{i + 1}
                  </div>
                  <h3 className="font-heading text-lg font-bold text-[#20211F]">{pillar.title}</h3>
                  <p className="mt-2 text-sm text-[#66635E] leading-relaxed">{pillar.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 sm:py-28 bg-[#E9E3D9] border-t border-[#D9D3C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="mb-12">
              <SectionHeader
                eyebrow="Leadership"
                title="ENGINEERING LEADERSHIP."
                description="Direct collaboration with technical founders involved in architecture, delivery, and code quality."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
              {OPTENARY_TEAM.map((member, idx) => (
                <Reveal key={member.name} delay={idx * 0.08}>
                  <div className="p-6 rounded-2xl bg-white border border-[#D9D3C8] flex items-center gap-5 shadow-xs">
                    <img
                      src={member.image}
                      alt={member.name}
                      className="w-20 h-20 rounded-2xl object-cover border border-[#D9D3C8] shrink-0"
                    />
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#7C3AED] font-semibold">
                        {member.role}
                      </div>
                      <h3 className="mt-1 font-heading text-xl font-bold text-[#20211F]">
                        {member.name}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#66635E] flex items-start gap-1.5">
                        <Code2 size={14} className="text-[#7C3AED] shrink-0 mt-1" />
                        <span>{member.focus}</span>
                      </p>
                    </div>
                  </div>
                </Reveal>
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
