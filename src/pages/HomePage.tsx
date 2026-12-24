import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowDownRight, CheckCircle2, Code2, Cpu, Layers, ShieldCheck, Sparkles, Clock } from 'lucide-react';
import SEO from '../components/SEO';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import ServicesDirectory from '../components/optenary/ServicesDirectory';
import SelectedProjectsSection from '../components/optenary/SelectedProjectsSection';
import InteractiveShowcaseSection from '../components/optenary/InteractiveShowcaseSection';
import FaqSection from '../components/optenary/FaqSection';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import {
  ActionLink,
  Reveal,
  SpotlightSurface,
  TiltCardFrame,
} from '../components/optenary/SectionPrimitives';
import {
  OPTENARY_BRAND,
  OPTENARY_FAQS,
  OPTENARY_PROCESS,
  OPTENARY_PROJECTS,
  OPTENARY_TECH_STACK,
  WHY_OPTENARY_PILLARS,
} from '../data/optenaryData';

const MARQUEE_WORDS = [
  'OPTIMIZE',
  'BUILD',
  'AUTOMATE',
  'EVOLVE',
  'SOFTWARE ENGINEERING',
  'WEB & MOBILE',
  'SAAS & ERP',
  'AI SYSTEMS',
];

export default function HomePage() {
  const prefersReduced = useReducedMotion();
  const processRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: processRef,
    offset: ['start 0.78', 'end 0.72'],
  });
  const lineScaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const homeSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://optenary.in/#organization',
        name: 'Optenary',
        legalName: 'Optenary Tech Private Limited',
        url: 'https://optenary.in',
        logo: 'https://optenary.in/images/logo.webp',
        description:
          'Where Technology Evolves — Technology and software development company building websites, mobile apps, custom software, SaaS platforms, and intelligent AI systems.',
        telephone: '+91-93166-88014',
        email: 'info@optenary.in',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Bhavnagar',
          addressRegion: 'Gujarat',
          addressCountry: 'IN',
        },
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: '+91-93166-88014',
          email: 'info@optenary.in',
          contactType: 'sales',
          availableLanguage: ['English', 'Hindi', 'Gujarati'],
        },
        areaServed: ['IN', 'US', 'GB', 'AE', 'AU'],
        sameAs: [
          'https://www.instagram.com/optenary/',
          'https://www.linkedin.com/company/optenary/',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': 'https://optenary.in/#website',
        url: 'https://optenary.in',
        name: 'Optenary — Where Technology Evolves',
        publisher: { '@id': 'https://optenary.in/#organization' },
      },
      {
        '@type': 'FAQPage',
        '@id': 'https://optenary.in/#faq',
        mainEntity: OPTENARY_FAQS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED]/20 selection:text-[#20211F]">
      <SEO
        title="Optenary — Where Technology Evolves | Technology & Software Development Company"
        description="Optenary is a technology and software development company designing and building modern websites, mobile apps, custom software, SaaS platforms, and intelligent AI solutions."
        keywords="Optenary, technology company, software development company, web development, mobile app development, custom software, SaaS development, ERP solutions, AI agents and automation"
        canonicalPath="/"
        schema={homeSchema}
      />

      <SiteHeader />

      <main>
        {/* ── 1. EDITORIAL HERO (#F5F1E9) ────────────────────────────────── */}
        <section className="relative flex min-h-[96svh] items-center overflow-hidden bg-[#F5F1E9] pt-24 pb-12 text-[#20211F] sm:pt-28 sm:pb-16">
          <div className="editorial-grid-light pointer-events-none absolute inset-0 opacity-75" aria-hidden="true" />

          <div className="container-studio relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
            {/* Left Editorial Typography */}
            <div className="lg:col-span-7">
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="mb-6 inline-flex max-w-full items-center gap-2 rounded-full border border-[#D9D3C8] bg-[#FFFFFF] px-3.5 py-1.5 sm:mb-7 sm:gap-2.5 sm:px-4"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#7C3AED]" />
                <span className="truncate font-sans text-[10px] font-semibold uppercase tracking-[0.14em] text-[#66635E] sm:text-[11px] sm:tracking-[0.2em]">
                  Digital Engineering · Software Dev · AI Innovation
                </span>
              </motion.div>

              <motion.h1
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.05 }}
                className="heading-hero font-display font-bold uppercase text-[#20211F]"
              >
                <span className="block">WE ENGINEER</span>
                <span className="font-editorial-serif my-1 block text-[1.12em] font-normal italic tracking-normal text-[#7C3AED]">
                  WHAT&apos;S NEXT
                </span>
                <span className="block">IN DIGITAL SOLUTIONS.</span>
              </motion.h1>

              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.14 }}
                className="mt-6 max-w-xl text-base leading-relaxed text-[#66635E] sm:text-lg"
              >
                We design, develop and deliver powerful digital solutions — from modern websites and mobile applications to custom software, SaaS platforms and intelligent AI systems.
              </motion.p>

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.22 }}
                className="mt-9 flex flex-wrap items-center gap-4"
              >
                <ActionLink to="/work" variant="primary">
                  Explore Our Projects
                </ActionLink>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center gap-2.5 rounded-full border border-[#D9D3C8] bg-[#FFFFFF] px-6 py-3.5 text-sm font-semibold tracking-wide text-[#20211F] transition-colors hover:border-[#20211F] hover:bg-[#E9E3D9]/50"
                >
                  <span>Start a Project</span>
                  <ArrowDownRight className="h-4 w-4 text-[#7C3AED]" />
                </Link>
              </motion.div>

              {/* Editorial Metadata Strip */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.65, delay: 0.3 }}
                className="mt-10 grid max-w-xl grid-cols-3 gap-3 border-t border-[#D9D3C8] pt-5 sm:mt-12 sm:gap-6 sm:pt-6"
              >
                <div>
                  <p className="font-display text-base font-bold text-[#20211F] sm:text-2xl">Full-Stack</p>
                  <p className="mt-0.5 text-[11px] text-[#66635E] sm:text-xs">Web, Mobile &amp; Desktop</p>
                </div>
                <div>
                  <p className="font-display text-base font-bold text-[#20211F] sm:text-2xl">SaaS &amp; ERP</p>
                  <p className="mt-0.5 text-[11px] text-[#66635E] sm:text-xs">Custom Cloud Platforms</p>
                </div>
                <div>
                  <p className="font-display text-base font-bold text-[#7C3AED] sm:text-2xl">AI Agents</p>
                  <p className="mt-0.5 text-[11px] text-[#66635E] sm:text-xs">Workflow Automation</p>
                </div>
              </motion.div>
            </div>

            {/* Right Framed Architectural Stage */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.14 }}
              className="relative h-[320px] sm:h-[440px] lg:col-span-5 lg:h-[540px]"
            >
              <TiltCardFrame className="relative h-full w-full overflow-hidden rounded-2xl border border-[#D9D3C8] bg-gradient-to-b from-[#FFFFFF] via-[#F5F1E9] to-[#E9E3D9] shadow-[0_24px_60px_-30px_rgba(32,33,31,0.22)]">
                <div className="flex h-full w-full items-center justify-center pb-12">
                  <svg
                    viewBox="0 0 420 320"
                    className="h-[82%] w-[82%]"
                    role="img"
                    aria-label="Optenary architectural geometric emblem"
                  >
                    <defs>
                      <linearGradient id="optPillarDark" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#2A2B29" />
                        <stop offset="100%" stopColor="#111210" />
                      </linearGradient>
                      <linearGradient id="optPurpleEdge" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#A855F7" />
                        <stop offset="100%" stopColor="#7C3AED" />
                      </linearGradient>
                    </defs>

                    <rect
                      x="70"
                      y="250"
                      width="280"
                      height="20"
                      rx="10"
                      fill="#FFFFFF"
                      stroke="#D9D3C8"
                    />
                    <rect
                      x="108"
                      y="112"
                      width="52"
                      height="136"
                      rx="8"
                      fill="#FFFFFF"
                      stroke="#D9D3C8"
                      strokeWidth="1.5"
                    />
                    <rect x="152" y="122" width="5" height="116" rx="2.5" fill="#7C3AED" opacity="0.6" />

                    <rect
                      x="182"
                      y="64"
                      width="56"
                      height="184"
                      rx="9"
                      fill="url(#optPillarDark)"
                      stroke="#7C3AED"
                      strokeWidth="1.5"
                    />
                    <rect x="182" y="62" width="56" height="8" rx="4" fill="url(#optPurpleEdge)" />
                    <rect x="230" y="84" width="4" height="148" rx="2" fill="#A855F7" />

                    <rect
                      x="260"
                      y="128"
                      width="52"
                      height="120"
                      rx="8"
                      fill="#FFFFFF"
                      stroke="#D9D3C8"
                      strokeWidth="1.5"
                    />
                    <rect x="263" y="138" width="5" height="100" rx="2.5" fill="#7C3AED" opacity="0.6" />

                    <circle cx="210" cy="156" r="112" fill="none" stroke="rgba(124,58,237,0.16)" strokeDasharray="4 6" />
                    <circle cx="134" cy="86" r="4.5" fill="#7C3AED" />
                    <circle cx="286" cy="100" r="4.5" fill="#A855F7" />
                  </svg>
                </div>

                <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-xl border border-[#D9D3C8] bg-[#FFFFFF]/92 px-4 py-2.5 backdrop-blur-md">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#7C3AED]" />
                    <span className="font-display text-xs font-semibold tracking-wider text-[#20211F]">
                      {OPTENARY_BRAND.name} · {OPTENARY_BRAND.tagline}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#66635E] hidden sm:inline">
                    System Architecture
                  </span>
                </div>
              </TiltCardFrame>
            </motion.div>
          </div>
        </section>

        {/* ── 2. WARM SAND MARQUEE STRIP (#E9E3D9) ────────────────────────── */}
        <section
          aria-label="Optenary Engineering Pillars"
          className="relative overflow-hidden border-y border-[#D9D3C8] bg-[#E9E3D9] py-4 select-none"
        >
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[#E9E3D9] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-[#E9E3D9] to-transparent" />
          <div className="opt-marquee-track items-center">
            {[...MARQUEE_WORDS, ...MARQUEE_WORDS].map((word, idx) => (
              <div key={`${word}-${idx}`} className="flex items-center whitespace-nowrap">
                <span className="px-6 font-display text-lg font-semibold tracking-[0.2em] text-[#20211F] sm:px-10 sm:text-2xl">
                  {word}
                </span>
                <span className="text-sm font-bold text-[#7C3AED]" aria-hidden="true">
                  /
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ── 3. ASYMMETRIC ABOUT INTRO (#FFFFFF) ─────────────────────────── */}
        <section className="section-pad relative bg-[#FFFFFF] text-[#20211F]">
          <div className="container-studio grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <Reveal delay={0.05} className="lg:col-span-6">
              <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12 sm:gap-5">
                <div className="sm:col-span-7">
                  <TiltCardFrame className="rounded-xl border border-[#D9D3C8] bg-[#F5F1E9] p-3">
                    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg">
                      <img
                        src="/images/work/mehta_dairy_studio.webp"
                        alt="Mehta Dairy e-commerce engineering built by Optenary"
                        className="h-full w-full object-cover object-top"
                        loading="lazy"
                      />
                    </div>
                    <div className="mt-3 px-1 pb-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7C3AED]">
                        Software Engineering
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#20211F]">
                        Web, Mobile &amp; Commerce Systems
                      </p>
                    </div>
                  </TiltCardFrame>
                </div>

                <div className="flex flex-col gap-4 sm:col-span-5 sm:gap-5 sm:pt-8">
                  <div className="overflow-hidden rounded-xl border border-[#D9D3C8] bg-[#F5F1E9]">
                    <div className="relative aspect-square w-full">
                      <img
                        src="/images/work/urban_nest_studio.webp"
                        alt="Urban Nest SaaS dashboard interface"
                        className="h-full w-full object-cover object-top transition-transform duration-700 hover:scale-105"
                        loading="lazy"
                      />
                    </div>
                  </div>

                  <div className="border-t-2 border-[#20211F] bg-[#F5F1E9] p-5">
                    <p className="font-display text-xl font-bold text-[#20211F]">
                      {OPTENARY_BRAND.tagline}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#66635E]">
                      Technology and software development company delivering scalable web platforms, mobile apps, SaaS tools, and AI automation.
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.14} className="lg:col-span-6">
              <span className="inline-block text-xs font-semibold uppercase tracking-[0.22em] text-[#7C3AED]">
                About Optenary
              </span>
              <h2 className="heading-section mt-4 font-display font-bold uppercase text-[#20211F]">
                TECHNOLOGY IS THE TOOL. TRANSFORMATION IS THE GOAL.
              </h2>
              <p className="mt-6 text-base leading-relaxed text-[#66635E] sm:text-lg">
                Optenary is a technology and software development company helping businesses modernize operations, launch digital products, and automate manual workflows with clean, scalable engineering.
              </p>
              <p className="mt-4 text-base leading-relaxed text-[#66635E]">
                From custom websites and cross-platform mobile apps to multi-tenant SaaS, ERP tools, and applied AI systems, every platform we deliver is structured for clarity and long-term growth.
              </p>

              <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#D9D3C8] pt-6 sm:grid-cols-2">
                <div>
                  <p className="font-display text-sm font-bold uppercase tracking-wider text-[#20211F]">
                    Software &amp; Product Builds
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#66635E]">
                    React, Next.js, TypeScript, Node.js, Python, Flutter, Supabase, and PostgreSQL architectures.
                  </p>
                </div>
                <div>
                  <p className="font-display text-sm font-bold uppercase tracking-wider text-[#20211F]">
                    AI &amp; Commerce Solutions
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#66635E]">
                    Custom AI agents, RAG pipelines, Shopify, WordPress, custom e-commerce, and desktop software.
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <ActionLink to="/about" variant="dark">
                  Discover Our Approach
                </ActionLink>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── 4. SERVICES DIRECTORY (#E9E3D9) ─────────────────────────────── */}
        <ServicesDirectory />

        {/* ── 5. SELECTED WORKS (#F5F1E9) ─────────────────────────────────── */}
        <SelectedProjectsSection />

        {/* ── 6. INTERACTIVE WEB SHOWCASE (#E9E3D9) ───────────────────────── */}
        <InteractiveShowcaseSection />

        {/* ── 7. SCROLL-LINKED PROCESS TIMELINE (#F5F1E9) ─────────────────── */}
        <section
          ref={processRef}
          id="process"
          className="section-pad relative overflow-hidden bg-[#F5F1E9] text-[#20211F]"
        >
          <div className="container-studio">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C3AED]">
                Our Process
              </span>
              <h2 className="heading-section mt-3 font-display font-bold uppercase text-[#20211F]">
                FROM IDEA TO DEPLOYMENT.
              </h2>
              <p className="mt-3 text-base text-[#66635E]">
                Four structured stages designed to keep architecture quality high and timelines predictable.
              </p>
            </div>

            <div className="relative mt-14">
              <div
                className="pointer-events-none absolute top-4 right-0 left-0 hidden h-[2px] bg-[#D9D3C8] lg:block"
                aria-hidden="true"
              >
                <motion.div
                  style={{ scaleX: prefersReduced ? 1 : lineScaleX, transformOrigin: 'left' }}
                  className="h-full w-full bg-[#7C3AED]"
                />
              </div>

              <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
                {OPTENARY_PROCESS.map((step, idx) => (
                  <Reveal key={step.number} delay={idx * 0.06}>
                    <div className="relative pt-1">
                      <div className="flex items-center gap-3">
                        <span className="relative z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#7C3AED] bg-[#FFFFFF] font-display text-xs font-bold text-[#7C3AED]">
                          {step.number}
                        </span>
                        <span className="h-px flex-1 bg-[#D9D3C8] lg:hidden" aria-hidden="true" />
                      </div>

                      <h3 className="mt-5 font-display text-lg font-bold uppercase tracking-wider text-[#20211F]">
                        {step.number} — {step.title}
                      </h3>
                      <p className="mt-2 text-sm font-medium text-[#20211F]">{step.subtitle}</p>
                      <p className="mt-2 text-xs leading-relaxed text-[#66635E] sm:text-sm">
                        {step.description}
                      </p>
                      <ul className="mt-4 space-y-1">
                        {step.deliverables.map((d) => (
                          <li key={d} className="flex items-center gap-2 text-xs text-[#66635E]">
                            <CheckCircle2 size={12} className="text-[#7C3AED] shrink-0" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── 8. WHY OPTENARY SPOTLIGHT GRID (#FFFFFF) ────────────────────── */}
        <section className="section-pad relative border-t border-[#D9D3C8] bg-[#FFFFFF] text-[#20211F]">
          <div className="container-studio">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C3AED]">
                Company Advantage
              </span>
              <h2 className="heading-section mt-3 font-display font-bold uppercase text-[#20211F]">
                ENGINEERED FOR YOUR BUSINESS.
              </h2>
              <p className="mt-3 text-base text-[#66635E]">
                Practical software engineering, modern architecture, and direct collaboration under one accountable team.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {WHY_OPTENARY_PILLARS.map((pillar, idx) => {
                const Icon =
                  idx === 0
                    ? Sparkles
                    : idx === 1
                    ? Cpu
                    : idx === 2
                    ? Layers
                    : idx === 3
                    ? Code2
                    : idx === 4
                    ? ShieldCheck
                    : Clock;
                return (
                  <Reveal key={pillar.title} delay={idx * 0.05}>
                    <SpotlightSurface className="h-full rounded-xl border border-[#D9D3C8] bg-[#F5F1E9]/55 p-7 transition-colors hover:border-[#20211F]">
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#D9D3C8] bg-[#FFFFFF] text-[#7C3AED]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="mt-5 font-display text-xl font-semibold text-[#20211F]">
                        {pillar.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#66635E]">
                        {pillar.description}
                      </p>
                    </SpotlightSurface>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── 9. TECHNOLOGY STACK & VERIFIED DEPLOYMENTS (#F5F1E9) ────────── */}
        <section className="section-pad relative border-t border-[#D9D3C8] bg-[#F5F1E9] text-[#20211F]">
          <div className="container-studio">
            {/* Editorial Fact Divider Strip */}
            <div className="grid grid-cols-2 gap-6 border-b border-[#D9D3C8] pb-14 lg:grid-cols-4">
              <div className="border-l-2 border-[#20211F] pl-5">
                <p className="font-display text-3xl font-bold text-[#20211F] sm:text-5xl">10</p>
                <p className="mt-2 text-sm font-semibold text-[#20211F]">Core Services</p>
                <p className="mt-1 text-xs text-[#66635E]">Web, Mobile, SaaS, ERP &amp; AI</p>
              </div>
              <div className="border-l-2 border-[#7C3AED] pl-5">
                <p className="font-display text-3xl font-bold text-[#7C3AED] sm:text-5xl">100%</p>
                <p className="mt-2 text-sm font-semibold text-[#20211F]">Code Ownership</p>
                <p className="mt-1 text-xs text-[#66635E]">Client IP &amp; Repository Rights</p>
              </div>
              <div className="border-l-2 border-[#20211F] pl-5">
                <p className="font-display text-3xl font-bold text-[#20211F] sm:text-5xl">
                  {OPTENARY_TECH_STACK.length}
                </p>
                <p className="mt-2 text-sm font-semibold text-[#20211F]">Modern Stack Pillars</p>
                <p className="mt-1 text-xs text-[#66635E]">React, Next.js, Node, Python &amp; Flutter</p>
              </div>
              <div className="border-l-2 border-[#20211F] pl-5">
                <p className="font-display text-3xl font-bold text-[#20211F] sm:text-5xl">
                  {OPTENARY_PROJECTS.length}
                </p>
                <p className="mt-2 text-sm font-semibold text-[#20211F]">Featured Case Studies</p>
                <p className="mt-1 text-xs text-[#66635E]">Verified live production builds</p>
              </div>
            </div>

            {/* Technology Stack Wall */}
            <div className="pt-14 pb-12 border-b border-[#D9D3C8]">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end mb-7">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C3AED]">
                    Technology Stack
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-bold text-[#20211F] sm:text-3xl">
                    BUILT WITH MODERN TECHNOLOGY.
                  </h3>
                </div>
                <Link
                  to="/integrations"
                  className="text-xs font-semibold uppercase tracking-wider text-[#66635E] hover:text-[#7C3AED]"
                >
                  Explore Integrations &rarr;
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {OPTENARY_TECH_STACK.map((tech) => (
                  <div
                    key={tech.name}
                    className="rounded-lg border border-[#D9D3C8] bg-[#FFFFFF] px-4 py-3.5 transition-all hover:border-[#20211F]"
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7C3AED] block">
                      {tech.category}
                    </span>
                    <span className="font-display text-sm font-semibold tracking-tight text-[#20211F] block mt-0.5">
                      {tech.name}
                    </span>
                    <span className="mt-1 text-[11px] text-[#66635E] block">{tech.role}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Verified Clients Roster */}
            <div className="pt-12">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C3AED]">
                    Verified Deployments
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-bold text-[#20211F] sm:text-3xl">
                    Production Platforms Engineered by Optenary
                  </h3>
                </div>
                <Link
                  to="/work"
                  className="text-xs font-semibold uppercase tracking-wider text-[#66635E] hover:text-[#7C3AED]"
                >
                  View Full Portfolio &rarr;
                </Link>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {OPTENARY_PROJECTS.map((proj) => (
                  <Link
                    key={proj.id}
                    to={proj.route}
                    className="group flex flex-col justify-between rounded-lg border border-[#D9D3C8] bg-[#FFFFFF] px-4 py-3.5 transition-all hover:border-[#20211F]"
                  >
                    <span className="font-display text-sm font-semibold tracking-tight text-[#20211F] group-hover:text-[#7C3AED]">
                      {proj.title}
                    </span>
                    <span className="mt-1 text-[11px] text-[#66635E]">{proj.industry}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── 10. FAQ (#FFFFFF) ───────────────────────────────────────────── */}
        <FaqSection />

        {/* ── 11. FINAL CTA & WORKING CONTACT (#E9E3D9) ──────────────────── */}
        <FinalCtaSection />
      </main>

      <SiteFooter />
    </div>
  );
}
