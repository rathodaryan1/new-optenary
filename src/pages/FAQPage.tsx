import { useEffect } from 'react';
import SEO from '../components/SEO';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import FaqSection from '../components/optenary/FaqSection';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import { ActionLink, Reveal } from '../components/optenary/SectionPrimitives';
import { OPTENARY_FAQS } from '../data/optenaryData';

export default function FAQPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: OPTENARY_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white">
      <SEO
        title="Frequently Asked Questions | Optenary — Technology & Software Development Company"
        description="Answers to common questions about Optenary's software engineering workflow, source code ownership, AI integration, and project support."
        keywords="Optenary FAQ, custom software FAQ, web development FAQ, AI automation questions"
        canonicalPath="/faq"
        schema={faqSchema}
      />

      <SiteHeader />

      <main>
        <section className="pt-32 pb-16 sm:pt-40 sm:pb-20 bg-[#F5F1E9] relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 editorial-grid-light" aria-hidden="true" />
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-10">
            <Reveal className="space-y-6">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]" aria-hidden="true" />
                <span>Knowledge Base</span>
              </div>
              <h1 className="font-heading font-extrabold tracking-[-0.04em] leading-[0.95] text-4xl sm:text-6xl text-[#20211F]">
                CLEAR ANSWERS ON{' '}
                <span className="font-editorial-serif italic font-normal text-[#7C3AED]">
                  DELIVERY &amp; TECH.
                </span>
              </h1>
              <p className="text-base sm:text-lg text-[#66635E] max-w-2xl leading-relaxed">
                Everything you need to know about engaging Optenary, code ownership, tech stack decisions, and post-launch support.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <ActionLink to="/contact" variant="primary">
                  Start a Project
                </ActionLink>
                <ActionLink to="/services" variant="outline">
                  Explore Services
                </ActionLink>
              </div>
            </Reveal>
          </div>
        </section>

        <FaqSection />
        <FinalCtaSection />
      </main>

      <SiteFooter />
    </div>
  );
}
