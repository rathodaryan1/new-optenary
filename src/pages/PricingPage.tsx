import { useState, useEffect } from 'react';
import { CheckCircle2, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import FaqSection from '../components/optenary/FaqSection';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import { ActionLink, Reveal, SectionHeader } from '../components/optenary/SectionPrimitives';

export default function PricingPage() {
  const [billing, setBilling] = useState<'monthly' | 'quarterly'>('monthly');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const plans = [
    {
      no: '01',
      name: 'Sprint / MVP',
      tag: 'Focused product build from concept to launch.',
      monthlyPrice: '$1,999',
      quarterlyPrice: '$1,799',
      featured: false,
      features: [
        'Full-stack Web or Mobile MVP',
        'UI/UX Interactive Design & Prototypes',
        'Typed Architecture & Database Schema',
        'Staging Preview Deployments',
        '100% IP & Source Code Ownership',
      ],
    },
    {
      no: '02',
      name: 'Dedicated Squad',
      tag: 'Continuous product engineering and scaling cadence.',
      monthlyPrice: '$3,999',
      quarterlyPrice: '$3,599',
      featured: true,
      features: [
        'Dedicated Full-Stack Engineers',
        'Frontend, Backend & AI Pipeline Delivery',
        'Bi-Weekly Sprint Releases & Walkthroughs',
        'Automated Checks & Staging Reviews',
        'Direct Engineering Communication Channel',
        'Ongoing Production Support & Monitoring',
      ],
    },
    {
      no: '03',
      name: 'Enterprise / Custom',
      tag: 'Custom software, ERP, SaaS & AI architecture.',
      monthlyPrice: '$6,499',
      quarterlyPrice: '$5,849',
      featured: false,
      features: [
        'Custom SaaS, ERP & Cloud Architecture',
        'AI Agents, RAG & Operational Automation',
        'Legacy System Modernization & API Sync',
        'Role-Based Security & Tenant Isolation',
        'Dedicated Technical Architect',
        'Priority Support & Maintenance SLA',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white">
      <SEO
        title="Pricing & Engagement Models | Optenary — Technology & Software Development Company"
        description="Transparent sprint, MVP, and dedicated engineering engagement models with full IP ownership and clear milestone deliverables."
        canonicalPath="/pricing"
      />

      <SiteHeader />

      <main>
        <section className="pt-32 pb-16 sm:pt-40 sm:pb-24 bg-[#F5F1E9] relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 editorial-grid-light" aria-hidden="true" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <Reveal className="max-w-3xl space-y-6">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]" aria-hidden="true" />
                <span>Engagements &amp; Pricing</span>
              </div>

              <h1 className="font-heading font-extrabold tracking-[-0.04em] leading-[0.95] text-4xl sm:text-6xl lg:text-7xl text-[#20211F]">
                TRANSPARENT{' '}
                <span className="font-editorial-serif italic font-normal text-[#7C3AED]">
                  ENGAGEMENT
                </span>{' '}
                MODELS.
              </h1>

              <p className="text-base sm:text-lg text-[#66635E] leading-relaxed">
                Choose a focused MVP build, recurring development cadence, or bespoke custom architecture. Every engagement includes clean source ownership and staging previews.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <ActionLink to="/contact" variant="primary">
                  Request Custom Proposal
                </ActionLink>
                <ActionLink to="/work" variant="outline">
                  View Projects
                </ActionLink>
              </div>
            </Reveal>
          </div>
        </section>

        <section id="pricing" className="py-20 bg-[#E9E3D9] border-t border-[#D9D3C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
              <SectionHeader
                eyebrow="Plans"
                title="FLEXIBLE DELIVERY TRACKS."
              />

              <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#D9D3C8] self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setBilling('monthly')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                    billing === 'monthly'
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-[#66635E] hover:text-[#20211F]'
                  }`}
                >
                  Monthly Sprint
                </button>
                <button
                  type="button"
                  onClick={() => setBilling('quarterly')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                    billing === 'quarterly'
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-[#66635E] hover:text-[#20211F]'
                  }`}
                >
                  Quarterly Commitment
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {plans.map((plan, idx) => (
                <Reveal key={plan.no} delay={idx * 0.06}>
                  <div
                    className={`h-full p-7 sm:p-8 rounded-3xl border flex flex-col justify-between transition-colors ${
                      plan.featured
                        ? 'bg-white border-[#7C3AED] shadow-[0_24px_60px_rgba(124,58,237,0.12)]'
                        : 'bg-white border-[#D9D3C8] hover:border-[#7C3AED]/45'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <span className="text-xs font-mono text-[#7C3AED] font-semibold">{plan.no}</span>
                        {plan.featured && (
                          <span className="px-3 py-1 rounded-full bg-[#E9E3D9] border border-[#7C3AED]/30 text-[10px] font-mono uppercase tracking-wider text-[#7C3AED] font-semibold">
                            Recommended
                          </span>
                        )}
                      </div>

                      <h2 className="font-heading text-2xl font-bold text-[#20211F]">
                        {plan.name}
                      </h2>
                      <p className="mt-2 text-sm text-[#66635E]">{plan.tag}</p>

                      <div className="mt-6 pb-6 border-b border-[#D9D3C8] flex items-baseline gap-2">
                        <span className="font-heading text-4xl font-extrabold text-[#20211F]">
                          {billing === 'monthly' ? plan.monthlyPrice : plan.quarterlyPrice}
                        </span>
                        <span className="text-xs font-mono text-[#66635E]">/ month starting</span>
                      </div>

                      <ul className="mt-6 space-y-3">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5 text-sm text-[#66635E]">
                            <CheckCircle2 size={16} className="text-[#7C3AED] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8 pt-6 border-t border-[#D9D3C8]">
                      <Link
                        to="/contact"
                        className={`w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-sm font-semibold transition-all ${
                          plan.featured
                            ? 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white'
                            : 'bg-[#20211F] hover:bg-[#7C3AED] text-white'
                        }`}
                      >
                        <span>Start with {plan.name}</span>
                        <ArrowUpRight size={15} />
                      </Link>
                    </div>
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
