import { useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';
import SEO from '../components/SEO';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import ServicesDirectory from '../components/optenary/ServicesDirectory';
import FaqSection from '../components/optenary/FaqSection';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import { ActionLink, Reveal, SectionHeader } from '../components/optenary/SectionPrimitives';
import { OPTENARY_PROCESS, OPTENARY_SERVICES } from '../data/optenaryData';

export default function ServicesPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const servicesSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': 'https://optenary.in/services#webpage',
        url: 'https://optenary.in/services',
        name: 'Services — Web, Mobile, Custom Software, SaaS & AI Solutions | Optenary',
        description:
          'Optenary delivers website development, mobile applications, UI/UX design, custom software, SaaS & ERP systems, e-commerce platforms, desktop software, and AI agents & automation.',
      },
      {
        '@type': 'Organization',
        '@id': 'https://optenary.in/#organization',
        name: 'Optenary',
        url: 'https://optenary.in/',
        email: 'info@optenary.in',
        telephone: '+919316688014',
      },
      {
        '@type': 'ItemList',
        name: 'Optenary Software & Technology Services',
        itemListElement: OPTENARY_SERVICES.map((svc, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: svc.title,
          url: `https://optenary.in${svc.route}`,
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white">
      <SEO
        title="Services — Web, Mobile, Custom Software, SaaS & AI Solutions | Optenary"
        description="Explore Optenary's technology services: web development, mobile app development, UI/UX design, custom software, SaaS & ERP solutions, AI agents & automation, Shopify, WordPress, custom e-commerce, and desktop applications."
        keywords="web development, mobile app development, UI UX design, custom software development, SaaS solutions, ERP solutions, AI agents, AI automation, Shopify development, WordPress development, e-commerce development, desktop applications"
        canonicalPath="/services"
        schema={servicesSchema}
      />

      <SiteHeader />

      <main>
        <section className="pt-32 pb-16 sm:pt-40 sm:pb-24 bg-[#F5F1E9] relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 editorial-grid-light" aria-hidden="true" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <Reveal className="max-w-4xl space-y-6">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]" aria-hidden="true" />
                <span>Technology &amp; Engineering Capabilities</span>
              </div>

              <h1 className="font-heading font-extrabold tracking-[-0.04em] leading-[0.95] text-4xl sm:text-6xl lg:text-7xl text-[#20211F]">
                CAPABILITIES{' '}
                <span className="font-editorial-serif italic font-normal text-[#7C3AED]">
                  ENGINEERED
                </span>{' '}
                FOR SCALE.
              </h1>

              <p className="text-base sm:text-lg text-[#66635E] leading-relaxed max-w-2xl">
                Pick one focused capability or engage Optenary across the full product lifecycle — from UI/UX architecture and web apps to enterprise SaaS, mobile apps, and AI workflows.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <ActionLink to="/contact" variant="primary">
                  Start a Project
                </ActionLink>
                <ActionLink to="/work" variant="outline">
                  View Selected Projects
                </ActionLink>
              </div>
            </Reveal>
          </div>
        </section>

        <ServicesDirectory showBottomCta={false} />

        <section id="process" className="py-20 sm:py-28 bg-white border-t border-[#D9D3C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="mb-14">
              <SectionHeader
                eyebrow="How We Deliver"
                title="FROM IDEA TO DEPLOYMENT."
                description="Every engagement follows transparent milestones, staged previews, and clean code ownership."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {OPTENARY_PROCESS.map((step, i) => (
                <Reveal key={step.number} delay={i * 0.05}>
                  <div className="h-full p-6 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]">
                    <div className="text-xs font-mono font-bold text-[#7C3AED] mb-4">
                      {step.number} — {step.title}
                    </div>
                    <h3 className="font-heading text-lg font-bold text-[#20211F]">
                      {step.subtitle}
                    </h3>
                    <p className="mt-2.5 text-sm text-[#66635E] leading-relaxed">
                      {step.description}
                    </p>
                    <ul className="mt-5 pt-4 border-t border-[#D9D3C8] space-y-1.5">
                      {step.deliverables.map((d) => (
                        <li key={d} className="flex items-center gap-2 text-xs text-[#66635E]">
                          <CheckCircle2 size={13} className="text-[#7C3AED] shrink-0" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <FaqSection />
        <FinalCtaSection />
      </main>

      <SiteFooter />
    </div>
  );
}
