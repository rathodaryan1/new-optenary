import { useEffect } from 'react';
import SEO from '../components/SEO';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import { Reveal } from '../components/optenary/SectionPrimitives';

const PRIVACY_SECTIONS = [
  {
    title: '1. Information We Collect',
    body: [
      'At Optenary, we collect information you provide directly when submitting project inquiries, scheduling discovery calls, or engaging our company for software, mobile, AI, and web development services:',
    ],
    bullets: [
      'Contact Details: Name, company or organization name, email address, phone number, and location.',
      'Project Specifications: Technical requirements, product briefs, architecture outlines, budget ranges, and target timelines.',
      'Technical Telemetry: Essential diagnostic data such as browser viewport and anonymized analytics when visiting optenary.in.',
    ],
  },
  {
    title: '2. How We Use Your Data',
    body: [
      'We process submitted information solely under legitimate business communication, contractual necessity, or explicit consent for delivering custom software development, answering inquiries, scoping project proposals, and maintaining security.',
    ],
  },
  {
    title: '3. Data Protection & Confidentiality',
    body: [
      'We protect proprietary project details, internal system schemas, and client credentials using encrypted HTTPS/TLS transport, principle-of-least-privilege repository access, and environment isolation.',
    ],
  },
  {
    title: '4. Third-Party Service Providers',
    body: [
      'Optenary does not sell or rent user information. We rely only on essential cloud hosting, workspace communication, and notification infrastructure needed to respond to inquiries and operate deployed systems.',
    ],
  },
  {
    title: '5. Your Rights & Contact',
    body: [
      'You may request access, correction, or deletion of personal contact records held by Optenary at any time by emailing info@optenary.in or calling +91 93166 88014.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white">
      <SEO
        title="Privacy Policy | Optenary — Technology & Software Development Company"
        description="Learn how Optenary collects, protects, and manages client inquiry details and project confidentiality."
        keywords="Optenary privacy policy, data protection, client confidentiality"
        canonicalPath="/privacy-policy"
      />

      <SiteHeader />

      <main>
        <section className="pt-32 pb-16 sm:pt-40 bg-[#F5F1E9] border-b border-[#D9D3C8]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10">
            <Reveal className="space-y-4">
              <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                Governance · Updated 2026
              </div>
              <h1 className="font-heading text-4xl sm:text-6xl font-extrabold tracking-tight text-[#20211F]">
                Privacy Policy
              </h1>
              <p className="text-base sm:text-lg text-[#66635E] leading-relaxed">
                Optenary respects your privacy and safeguards personal inquiry information, proprietary concepts, and source code confidentiality.
              </p>
            </Reveal>
          </div>
        </section>

        <section className="py-16 sm:py-24 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
            {PRIVACY_SECTIONS.map((sec) => (
              <article
                key={sec.title}
                className="p-6 sm:p-8 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8] space-y-3"
              >
                <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#20211F]">{sec.title}</h2>
                {sec.body.map((p) => (
                  <p key={p} className="text-sm sm:text-base text-[#66635E] leading-relaxed">
                    {p}
                  </p>
                ))}
                {sec.bullets && (
                  <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-[#66635E]">
                    {sec.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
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
