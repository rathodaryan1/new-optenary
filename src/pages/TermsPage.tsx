import { useEffect } from 'react';
import SEO from '../components/SEO';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import { Reveal } from '../components/optenary/SectionPrimitives';

const TERMS_SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: 'By accessing optenary.in or engaging Optenary Tech Private Limited for software engineering, web development, mobile application, or AI automation services, you agree to these Terms of Service and any project-specific Statement of Work (SOW).',
  },
  {
    title: '2. Services & Engagement Scope',
    body: 'Optenary provides technology and software development services including custom web applications, mobile apps, UI/UX design, SaaS & ERP systems, desktop software, e-commerce platforms, and AI automation pipelines delivered to agreed written specifications.',
  },
  {
    title: '3. Intellectual Property Rights',
    body: 'Upon full settlement of agreed milestone fees, proprietary bespoke source code, schemas, and custom project assets created specifically for the client transfer to the client. Generic developer tooling and open-source dependencies remain under their respective licenses, while the Optenary name and brand assets belong exclusively to Optenary Tech Private Limited.',
  },
  {
    title: '4. Client Collaboration',
    body: 'Timely delivery depends on prompt access to required third-party accounts, domain credentials, content inputs, and milestone review feedback.',
  },
  {
    title: '5. Warranty & Liability',
    body: 'Custom builds include post-launch bug remediation for deviations from agreed specifications within the warranty window defined in the project SOW. Optenary is not liable for outages caused by third-party APIs or external hosting vendors.',
  },
  {
    title: '6. Governing Law & Contact',
    body: 'These terms are governed by the laws of India, with disputes subject to the courts in Gujarat, India. Questions may be directed to info@optenary.in or +91 93166 88014.',
  },
];

export default function TermsPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white">
      <SEO
        title="Terms of Service | Optenary — Technology & Software Development Company"
        description="Review the terms governing website access and software development engagements with Optenary."
        keywords="Optenary terms of service, software development terms, IP ownership"
        canonicalPath="/terms-of-service"
      />

      <SiteHeader />

      <main>
        <section className="pt-32 pb-16 sm:pt-40 bg-[#F5F1E9] border-b border-[#D9D3C8]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10">
            <Reveal className="space-y-4">
              <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                Contracts &amp; Terms · Updated 2026
              </div>
              <h1 className="font-heading text-4xl sm:text-6xl font-extrabold tracking-tight text-[#20211F]">
                Terms of Service
              </h1>
              <p className="text-base sm:text-lg text-[#66635E] leading-relaxed">
                Standard governance terms for engaging Optenary for custom software development, web, mobile, and AI automation projects.
              </p>
            </Reveal>
          </div>
        </section>

        <section className="py-16 sm:py-24 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
            {TERMS_SECTIONS.map((sec) => (
              <article
                key={sec.title}
                className="p-6 sm:p-8 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8] space-y-3"
              >
                <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#20211F]">{sec.title}</h2>
                <p className="text-sm sm:text-base text-[#66635E] leading-relaxed">{sec.body}</p>
              </article>
            ))}
          </div>
        </section>

        <FinalCtaSection />
      </main>

      <SiteFooter />
    </div>
  );
}
