import { useEffect } from 'react';
import { ShieldCheck, Code2, Smartphone, Zap } from 'lucide-react';
import SEO from '../components/SEO';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import SelectedProjectsSection from '../components/optenary/SelectedProjectsSection';
import InteractiveShowcaseSection from '../components/optenary/InteractiveShowcaseSection';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import { ActionLink, Reveal, SectionHeader } from '../components/optenary/SectionPrimitives';
import { OPTENARY_PROJECTS } from '../data/optenaryData';

export default function WorkPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const workSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Selected Projects & Case Studies | Optenary',
    url: 'https://optenary.in/work',
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: OPTENARY_PROJECTS.map((proj, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: proj.title,
        url: `https://optenary.in${proj.route}`,
      })),
    },
  };

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white">
      <SEO
        title="Projects & Case Studies | Optenary — Technology & Software Development Company"
        description="Explore real digital platforms, custom e-commerce websites, SaaS dashboards, and B2B systems built by Optenary including Mehta Dairy, Urban Nest, Vishal Masala, Shree Enterprise, and Laalo."
        keywords="Optenary projects, software portfolio, Mehta Dairy website, Urban Nest SaaS, Vishal Masala e-commerce, Shree Enterprise web platform"
        canonicalPath="/work"
        schema={workSchema}
      />

      <SiteHeader />

      <main>
        <section className="pt-32 pb-16 sm:pt-40 sm:pb-24 bg-[#F5F1E9] relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 editorial-grid-light" aria-hidden="true" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <Reveal className="max-w-4xl space-y-6">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]" aria-hidden="true" />
                <span>Selected Works</span>
              </div>

              <h1 className="font-heading font-extrabold tracking-[-0.04em] leading-[0.95] text-4xl sm:text-6xl lg:text-7xl text-[#20211F]">
                PRODUCTION SOFTWARE{' '}
                <span className="font-editorial-serif italic font-normal text-[#7C3AED]">
                  ENGINEERED
                </span>{' '}
                TO PERFORM.
              </h1>

              <p className="text-base sm:text-lg text-[#66635E] leading-relaxed max-w-2xl">
                Every system below was built for real operational workflows — spanning e-commerce storefronts, property management SaaS, B2B industrial portals, and public digital platforms.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <ActionLink to="/contact" variant="primary">
                  Start Your Project
                </ActionLink>
                <ActionLink to="/services" variant="outline">
                  Explore Services
                </ActionLink>
              </div>
            </Reveal>
          </div>
        </section>

        <SelectedProjectsSection />
        <InteractiveShowcaseSection />

        <section className="py-20 sm:py-24 bg-white border-t border-[#D9D3C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="mb-12">
              <SectionHeader
                eyebrow="Engineering Commitment"
                title="STANDARDS BEHIND EVERY BUILD."
                description="Clean delivery practices applied consistently across our web, SaaS, mobile, and commerce deployments."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: ShieldCheck,
                  title: '100% Code Ownership',
                  desc: 'Clients receive full repository access, database schemas, and source rights on project completion.',
                },
                {
                  icon: Code2,
                  title: 'Typed Architecture',
                  desc: 'Strict TypeScript, clean separation of concerns, and maintainable modular components.',
                },
                {
                  icon: Smartphone,
                  title: 'Responsive Across Devices',
                  desc: 'Verified layouts across mobile smartphones, tablets, laptops, and large monitors.',
                },
                {
                  icon: Zap,
                  title: 'SEO & Speed Readiness',
                  desc: 'Clean metadata, accessible semantic HTML, optimized image assets, and lean routing.',
                },
              ].map((item, idx) => (
                <Reveal key={item.title} delay={idx * 0.05}>
                  <div className="h-full p-6 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]">
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#D9D3C8] text-[#7C3AED] flex items-center justify-center mb-4">
                      <item.icon size={19} />
                    </div>
                    <h3 className="font-heading text-lg font-bold text-[#20211F]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#66635E] leading-relaxed">
                      {item.desc}
                    </p>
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
