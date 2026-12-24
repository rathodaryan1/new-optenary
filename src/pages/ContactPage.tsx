import { useEffect } from 'react';
import SEO from '../components/SEO';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import FaqSection from '../components/optenary/FaqSection';
import { Reveal } from '../components/optenary/SectionPrimitives';
import { OPTENARY_BRAND } from '../data/optenaryData';

export default function ContactPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const contactSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ContactPage',
        '@id': 'https://optenary.in/contact#webpage',
        url: 'https://optenary.in/contact',
        name: 'Contact Optenary — Technology & Software Development Company',
        description:
          'Reach out to Optenary to discuss your website, mobile app, custom software, SaaS platform, or AI automation project.',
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
        title="Contact Us | Optenary — Technology & Software Development Company"
        description="Start a project with Optenary. Tell us about your website, mobile application, custom software, SaaS platform, or AI automation requirements."
        keywords="contact Optenary, hire software developers, web development company India, mobile app development, AI automation"
        canonicalPath="/contact"
        schema={contactSchema}
      />

      <SiteHeader />

      <main>
        <section className="pt-32 pb-8 sm:pt-40 sm:pb-12 bg-[#F5F1E9] relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 editorial-grid-light" aria-hidden="true" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <Reveal className="max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]" aria-hidden="true" />
                <span>Get in Touch</span>
              </div>

              <h1 className="font-heading font-extrabold tracking-[-0.04em] leading-[0.95] text-4xl sm:text-6xl text-[#20211F]">
                LET&apos;S DISCUSS YOUR{' '}
                <span className="font-editorial-serif italic font-normal text-[#7C3AED]">
                  NEXT BUILD.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#66635E] leading-relaxed">
                {OPTENARY_BRAND.location}
              </p>
            </Reveal>
          </div>
        </section>

        <FinalCtaSection />
        <FaqSection />
      </main>

      <SiteFooter />
    </div>
  );
}
