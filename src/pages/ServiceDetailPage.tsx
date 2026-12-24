import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, Code2, Cpu, Layers, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import SEO from '../components/SEO';
import Breadcrumbs from '../components/Breadcrumbs';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import { ActionLink, Reveal, SectionHeader } from '../components/optenary/SectionPrimitives';
import { OPTENARY_SERVICES } from '../data/optenaryData';

interface Deliverable {
  title: string;
  desc: string;
}

interface ServiceDetailConfig {
  slug: string;
  title: string;
  eyebrow: string;
  headline: string;
  lead: string;
  overview: string;
  deliverables: Deliverable[];
  techStack: string[];
  faqs: { q: string; a: string }[];
}

const SERVICE_DETAILS: Record<string, ServiceDetailConfig> = {
  'web-development': {
    slug: 'web-development',
    title: 'Web Development',
    eyebrow: 'Web Engineering',
    headline: 'MODERN WEBSITES & WEB PLATFORMS BUILT FOR SPEED AND CLARITY.',
    lead: 'We build responsive websites, web applications, and digital platforms using React, Next.js, TypeScript, and Node.js.',
    overview:
      'Your website or web application is often the primary interface customers use to evaluate and interact with your business. We architect clean frontends, structured APIs, semantic HTML, and technical SEO foundations so your platform performs reliably on every screen size.',
    deliverables: [
      {
        title: 'Responsive React & Next.js Frontends',
        desc: 'Modular component systems engineered for crisp rendering across mobile, tablet, and desktop viewports.',
      },
      {
        title: 'Technical SEO & Semantic Markup',
        desc: 'Clean metadata, canonical URLs, Open Graph support, XML sitemaps, and JSON-LD structured schemas.',
      },
      {
        title: 'API & Database Integration',
        desc: 'Secure server routes, third-party service connectors, authentication, and relational database persistence.',
      },
      {
        title: 'Performance & Accessibility',
        desc: 'Asset optimization, keyboard navigation support, and lightweight transitions respecting user motion preferences.',
      },
    ],
    techStack: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Node.js', 'PostgreSQL'],
    faqs: [
      {
        q: 'Do you build custom web applications as well as marketing sites?',
        a: 'Yes. We engineer both high-converting brand websites and complex interactive web applications with user accounts, dashboards, and backend APIs.',
      },
      {
        q: 'Will I own the complete source code after launch?',
        a: 'Yes. Upon project completion, full source code and repository access are transferred directly to your organization.',
      },
    ],
  },
  'mobile-development': {
    slug: 'mobile-development',
    title: 'Mobile App Development',
    eyebrow: 'iOS & Android Engineering',
    headline: 'DEPENDABLE MOBILE APPLICATIONS FOR IOS AND ANDROID.',
    lead: 'Cross-platform and native mobile applications engineered with smooth interfaces, offline capability, and secure backend APIs.',
    overview:
      'From customer-facing consumer apps to internal workforce tools, we build mobile software using Flutter and React Native backed by real-time databases, push notifications, and secure role-based authentication.',
    deliverables: [
      {
        title: 'iOS & Android Codebases',
        desc: 'Unified Flutter or React Native engineering maximizing code consistency without sacrificing responsive touch feel.',
      },
      {
        title: 'Offline Data Sync & Local Storage',
        desc: 'Reliable state caching and background synchronization when connectivity fluctuates.',
      },
      {
        title: 'Push Notifications & Payments',
        desc: 'Integrated notification pipelines, deep linking, UPI/card payment flows, and biometric sign-in.',
      },
      {
        title: 'App Store & Play Store Readiness',
        desc: 'Build signing, release checklist preparation, privacy declarations, and store deployment guidance.',
      },
    ],
    techStack: ['Flutter', 'React Native', 'TypeScript', 'Supabase', 'PostgreSQL', 'REST APIs'],
    faqs: [
      {
        q: 'Should we choose Flutter or React Native?',
        a: 'We recommend the best fit based on your team, target hardware integrations, and whether you already share TypeScript/React web logic.',
      },
      {
        q: 'Do you build the backend alongside the mobile app?',
        a: 'Yes. We design the database, authentication, and API endpoints alongside the mobile client.',
      },
    ],
  },
  'web-design': {
    slug: 'web-design',
    title: 'UI/UX Design',
    eyebrow: 'Digital Product Design',
    headline: 'INTUITIVE INTERFACES AND SCALABLE DESIGN SYSTEMS.',
    lead: 'Structured UI/UX design for websites, SaaS dashboards, mobile applications, and digital products.',
    overview:
      'Great engineering depends on clear interface design. We craft cohesive typography scales, design tokens, interactive wireframes, and component libraries that translate cleanly into production frontend code.',
    deliverables: [
      {
        title: 'Information Architecture & Wireframes',
        desc: 'Clear user flows simplifying onboarding, navigation, checkout, and complex dashboard tasks.',
      },
      {
        title: 'Visual Design Systems',
        desc: 'Consistent color palettes, typography hierarchies, spacing rules, and reusable component states.',
      },
      {
        title: 'Interactive Prototypes',
        desc: 'Clickable prototypes enabling stakeholders to validate user journeys prior to engineering.',
      },
      {
        title: 'Developer-Ready Handoff',
        desc: 'Clean component specs, responsive breakpoints, and accessibility contrast validation.',
      },
    ],
    techStack: ['Figma', 'Design Tokens', 'Tailwind CSS', 'Accessibility', 'Prototyping'],
    faqs: [
      {
        q: 'Can you redesign an existing application without breaking workflows?',
        a: 'Yes. We audit existing user flows and refresh visual hierarchy, responsiveness, and clarity incrementally or via a structured release.',
      },
    ],
  },
  'custom-software': {
    slug: 'custom-software',
    title: 'Custom Software & SaaS Development',
    eyebrow: 'Bespoke Systems, SaaS & ERP',
    headline: 'CUSTOM SOFTWARE, SAAS PLATFORMS & ERP SYSTEMS ENGINEERED AROUND YOUR WORKFLOWS.',
    lead: 'Tailor-made operational software, multi-tenant SaaS products, CRM/ERP modules, and secure API backends built for business longevity.',
    overview:
      'When off-the-shelf tools force manual spreadsheets or fragmented workarounds, custom software brings every operation together. We engineer internal portals, customer dashboards, billing systems, and multi-tenant SaaS platforms tailored precisely to how your business runs.',
    deliverables: [
      {
        title: 'Multi-Tenant SaaS Architecture',
        desc: 'Organization isolation, role-based access control, onboarding workflows, and subscription management.',
      },
      {
        title: 'Operational ERP & CRM Portals',
        desc: 'Inventory tracking, client directories, invoicing workflows, and team task management in one platform.',
      },
      {
        title: 'Relational Database & API Layer',
        desc: 'Clean PostgreSQL schemas, row-level security policies, audit logging, and documented REST/GraphQL endpoints.',
      },
      {
        title: 'Third-Party System Integration',
        desc: 'Reliable connectors synchronizing accounting, payment gateways, WhatsApp alerts, and reporting pipelines.',
      },
    ],
    techStack: ['TypeScript', 'React', 'Node.js', 'Python', 'Supabase', 'PostgreSQL'],
    faqs: [
      {
        q: 'Can you build an ERP or portal around our existing spreadsheet workflows?',
        a: 'Yes. During discovery we map every manual step and model a clean database and interface that eliminates duplicate entry.',
      },
      {
        q: 'How is data security handled in custom portals?',
        a: 'We implement strict authentication, encrypted transport, role-based permissions, and least-privilege database access controls.',
      },
    ],
  },
  'ai-agents-automation': {
    slug: 'ai-agents-automation',
    title: 'AI Agents & Automation',
    eyebrow: 'Applied Artificial Intelligence',
    headline: 'INTELLIGENT AI AGENTS & PRACTICAL WORKFLOW AUTOMATION.',
    lead: 'Custom AI assistants, document retrieval (RAG) workflows, and automated pipelines integrated seamlessly with your software stack.',
    overview:
      'We build grounded, reliable AI capabilities — from support assistants trained on your documentation to automated lead qualification, document parsing, and multi-step operational triggers connected directly to your CRM and APIs.',
    deliverables: [
      {
        title: 'Custom AI Agents & Assistants',
        desc: 'Domain-specific assistants equipped with structured tool calls, validation guardrails, and human escalation paths.',
      },
      {
        title: 'Knowledge Retrieval (RAG) Pipelines',
        desc: 'Indexed document search and grounded answers from your company manuals, catalogs, and knowledge base.',
      },
      {
        title: 'Lead & Ops Workflow Automation',
        desc: 'Automated webhook handlers, data enrichment, summarizing notifications, and CRM synchronization.',
      },
      {
        title: 'API & Webhook Integration',
        desc: 'Clean Python and Node.js services connecting LLM APIs with your web platform, WhatsApp, or internal tools.',
      },
    ],
    techStack: ['Python', 'AI APIs', 'Node.js', 'TypeScript', 'PostgreSQL', 'Supabase'],
    faqs: [
      {
        q: 'Can AI agents integrate with our existing CRM or WhatsApp workflows?',
        a: 'Yes. We design clean API integrations and webhook automations so AI outputs update or notify your existing systems automatically.',
      },
    ],
  },
  'shopify-development': {
    slug: 'shopify-development',
    title: 'Shopify Development',
    eyebrow: 'Shopify Commerce Engineering',
    headline: 'HIGH-CONVERTING SHOPIFY STOREFRONTS & CUSTOM INTEGRATIONS.',
    lead: 'Custom Shopify themes, storefront speed optimization, private integrations, and clean product architecture.',
    overview:
      'We build tailored Shopify experiences that look distinct, load rapidly on mobile connections, and connect cleanly with inventory, logistics, and customer messaging tools.',
    deliverables: [
      {
        title: 'Custom Theme Architecture',
        desc: 'Modular Liquid sections, clean mobile product pages, variant selectors, and fast image loading.',
      },
      {
        title: 'Storefront API & Headless Options',
        desc: 'Custom React or Next.js commerce frontends powered by Shopify Storefront APIs when deeper UX control is needed.',
      },
      {
        title: 'Payment, Shipping & CRM Sync',
        desc: 'Clean setup of tax rules, courier integrations, WhatsApp notifications, and order routing.',
      },
      {
        title: 'Conversion UX & Speed Refinement',
        desc: 'Streamlined cart drawers, reduced third-party script bloat, and structured product SEO metadata.',
      },
    ],
    techStack: ['Shopify', 'Liquid', 'JavaScript', 'Storefront API', 'Tailwind CSS'],
    faqs: [
      {
        q: 'Can you migrate our catalog into Shopify cleanly?',
        a: 'Yes. We structure product variants, collections, URL redirects, and metadata so SEO value is preserved.',
      },
    ],
  },
  'wordpress-development': {
    slug: 'wordpress-development',
    title: 'WordPress Development',
    eyebrow: 'WordPress Engineering',
    headline: 'CLEAN, FAST & MAINTAINABLE WORDPRESS WEBSITES.',
    lead: 'Custom WordPress builds, clean editing blocks, hardened security, and Core Web Vitals optimization.',
    overview:
      'For marketing teams and publishers who value intuitive content management, we build lightweight WordPress architectures without bloated page builders.',
    deliverables: [
      {
        title: 'Custom Themes & Block Workflows',
        desc: 'Clean templates and reusable content blocks allowing your team to publish pages independently.',
      },
      {
        title: 'Performance & Caching Setup',
        desc: 'Lean asset loading, image optimization, and clean markup avoiding unnecessary plugin weight.',
      },
      {
        title: 'Headless WordPress APIs',
        desc: 'Decoupled WordPress CMS backends paired with React or Next.js frontends.',
      },
      {
        title: 'Security Hardening & Maintenance',
        desc: 'Role hygiene, clean backup policies, and technical SEO schema configuration.',
      },
    ],
    techStack: ['WordPress', 'PHP', 'REST API', 'Tailwind CSS', 'TypeScript'],
    faqs: [
      {
        q: 'Will our team be able to update content without touching code?',
        a: 'Yes. We structure intuitive fields and editing blocks so copy, images, and blog articles stay easy to update.',
      },
    ],
  },
  'custom-ecommerce': {
    slug: 'custom-ecommerce',
    title: 'Custom E-Commerce Development',
    eyebrow: 'B2B & D2C Digital Commerce',
    headline: 'TAILORED E-COMMERCE PLATFORMS FOR B2B AND D2C BRANDS.',
    lead: 'End-to-end digital commerce platforms with custom variant pricing, UPI/card payments, dealer portals, and order automation.',
    overview:
      'When your business needs bulk order rules, custom variant pricing, wholesale dealer logins, or direct WhatsApp workflows beyond standard templates, we engineer bespoke e-commerce platforms tailored to your catalog.',
    deliverables: [
      {
        title: 'Custom Storefront & Variant Logic',
        desc: 'Support for weight-based pricing, bulk tiers, configurable bundles, and mobile-first browsing.',
      },
      {
        title: 'Payment Gateway & UPI Integration',
        desc: 'Razorpay, Stripe, UPI, cards, and automated order confirmation workflows.',
      },
      {
        title: 'Merchant & Distributor Portals',
        desc: 'Dedicated order management views, dispatch tracking, and wholesale buyer dashboards.',
      },
      {
        title: 'High-Volume Readiness',
        desc: 'CDN caching, optimized asset delivery, and clean state management engineered for peak campaigns.',
      },
    ],
    techStack: ['React', 'Next.js', 'TypeScript', 'Node.js', 'PostgreSQL', 'Tailwind CSS'],
    faqs: [
      {
        q: 'Do you support both retail D2C and wholesale B2B ordering in one system?',
        a: 'Yes. We design clean pricing and ordering workflows handling retail shoppers and wholesale accounts seamlessly.',
      },
    ],
  },
  'desktop-development': {
    slug: 'desktop-development',
    title: 'Desktop Applications',
    eyebrow: 'Windows & macOS Software',
    headline: 'RELIABLE DESKTOP SOFTWARE FOR WINDOWS AND MACOS.',
    lead: 'Cross-platform desktop applications built for offline-resilient operations, billing counters, hardware integrations, and local-first speed.',
    overview:
      'Desktop software remains essential where continuous reliability, keyboard-first workflows, local database access, or peripheral hardware integration matters. We build modern desktop apps with clean UI and optional cloud sync.',
    deliverables: [
      {
        title: 'Cross-Platform Desktop Builds',
        desc: 'Packaged installers for Windows and macOS sharing a maintainable TypeScript codebase.',
      },
      {
        title: 'Offline-First Persistence & Cloud Sync',
        desc: 'Fast local operation that synchronizes safely to cloud PostgreSQL when online.',
      },
      {
        title: 'Operational & Billing Workflows',
        desc: 'Responsive keyboard shortcuts, invoice printing, and high-throughput data entry interfaces.',
      },
      {
        title: 'Signed Releases & Auto-Updates',
        desc: 'Structured update channels allowing seamless deployment of improvements to desktop terminals.',
      },
    ],
    techStack: ['Electron', 'TypeScript', 'React', 'Node.js', 'PostgreSQL'],
    faqs: [
      {
        q: 'Can our desktop app still sync data with a web dashboard or mobile app?',
        a: 'Yes. We architect shared cloud APIs so desktop, web, and mobile clients stay synchronized.',
      },
    ],
  },
};

SERVICE_DETAILS['saas-erp-solutions'] = SERVICE_DETAILS['custom-software'];
SERVICE_DETAILS['custom-ecommerce-development'] = SERVICE_DETAILS['custom-ecommerce'];
SERVICE_DETAILS['seo'] = SERVICE_DETAILS['web-development'];
SERVICE_DETAILS['social-media'] = SERVICE_DETAILS['mobile-development'];
SERVICE_DETAILS['paid-ads'] = SERVICE_DETAILS['ai-agents-automation'];
SERVICE_DETAILS['content'] = SERVICE_DETAILS['web-design'];
SERVICE_DETAILS['branding'] = SERVICE_DETAILS['web-design'];

export default function ServiceDetailPage({ forcedSlug }: { forcedSlug?: string }) {
  const { slug: routeSlug } = useParams<{ slug: string }>();
  const activeSlug = (forcedSlug || routeSlug || 'web-development').toLowerCase().trim();
  const service = SERVICE_DETAILS[activeSlug] || SERVICE_DETAILS['web-development'];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeSlug]);

  const relatedServices = OPTENARY_SERVICES.filter((s) => s.slug !== service.slug).slice(0, 3);

  const serviceSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: service.title,
        serviceType: service.title,
        description: service.lead,
        url: `https://optenary.in/services/${service.slug}`,
        provider: {
          '@type': 'Organization',
          name: 'Optenary',
          url: 'https://optenary.in',
        },
        areaServed: ['IN', 'US', 'GB', 'AE', 'AU'],
      },
      {
        '@type': 'FAQPage',
        mainEntity: service.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white">
      <SEO
        title={`${service.title} | Optenary — Technology & Software Development Company`}
        description={service.lead}
        keywords={`${service.title}, Optenary, software development, technology solutions, ${service.techStack.join(', ')}`}
        canonicalPath={`/services/${service.slug}`}
        schema={serviceSchema}
      />

      <SiteHeader />

      <main>
        <section className="pt-28 pb-16 sm:pt-36 sm:pb-24 bg-[#F5F1E9] relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 editorial-grid-light" aria-hidden="true" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
            <Breadcrumbs
              items={[
                { name: 'Services', path: '/services' },
                { name: service.title },
              ]}
            />

            <Reveal className="max-w-4xl space-y-6">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]" aria-hidden="true" />
                <span>{service.eyebrow}</span>
              </div>

              <h1 className="font-heading font-extrabold tracking-[-0.04em] leading-[0.96] text-3xl sm:text-5xl lg:text-6xl text-[#20211F]">
                {service.headline}
              </h1>

              <p className="text-base sm:text-lg text-[#66635E] leading-relaxed max-w-3xl">
                {service.lead}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <ActionLink to="/contact" variant="primary">
                  Start a Project
                </ActionLink>
                <ActionLink to="/work" variant="outline">
                  View Projects
                </ActionLink>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="py-16 sm:py-24 bg-white border-t border-[#D9D3C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-14">
              <div className="lg:col-span-7 space-y-4">
                <SectionHeader
                  eyebrow="Overview"
                  title={`BUILT FOR REAL ${service.title.toUpperCase()} NEEDS.`}
                />
                <p className="text-base sm:text-lg text-[#66635E] leading-relaxed">
                  {service.overview}
                </p>
              </div>

              <div className="lg:col-span-5 p-6 sm:p-7 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-[#7C3AED] mb-4">
                  <Cpu size={15} />
                  <span>Technologies Deployed</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {service.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="px-3.5 py-1.5 rounded-full bg-white border border-[#D9D3C8] text-xs font-mono font-medium text-[#20211F]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
                <div className="mt-6 pt-5 border-t border-[#D9D3C8] space-y-2 text-xs text-[#66635E]">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={14} className="text-[#7C3AED]" />
                    <span>100% Source Code &amp; IP Ownership</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap size={14} className="text-[#7C3AED]" />
                    <span>Responsive &amp; Performance Focused</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {service.deliverables.map((item, idx) => (
                <Reveal key={item.title} delay={idx * 0.05}>
                  <div className="h-full p-6 sm:p-7 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8] hover:border-[#7C3AED]/50 transition-colors">
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#D9D3C8] text-[#7C3AED] flex items-center justify-center mb-4">
                      {idx === 0 ? (
                        <Layers size={19} />
                      ) : idx === 1 ? (
                        <Code2 size={19} />
                      ) : idx === 2 ? (
                        <Sparkles size={19} />
                      ) : (
                        <CheckCircle2 size={19} />
                      )}
                    </div>
                    <h2 className="font-heading text-xl font-bold text-[#20211F]">
                      {item.title}
                    </h2>
                    <p className="mt-2.5 text-sm text-[#66635E] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 bg-[#E9E3D9] border-t border-[#D9D3C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-6 space-y-5">
              <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                Service Questions
              </div>
              <div className="space-y-4">
                {service.faqs.map((f) => (
                  <div
                    key={f.q}
                    className="p-6 rounded-2xl bg-white border border-[#D9D3C8]"
                  >
                    <h3 className="font-heading text-base font-bold text-[#20211F]">
                      {f.q}
                    </h3>
                    <p className="mt-2 text-sm text-[#66635E] leading-relaxed">
                      {f.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                Explore Related Capabilities
              </div>
              <div className="space-y-3">
                {relatedServices.map((rel) => (
                  <Link
                    key={rel.id}
                    to={rel.route}
                    className="group flex items-center justify-between p-5 rounded-2xl bg-white border border-[#D9D3C8] hover:border-[#7C3AED]/55 transition-colors"
                  >
                    <div>
                      <div className="font-heading text-base font-bold text-[#20211F] group-hover:text-[#7C3AED]">
                        {rel.title}
                      </div>
                      <div className="text-xs text-[#66635E] mt-1">
                        {rel.description}
                      </div>
                    </div>
                    <ArrowUpRight size={16} className="text-[#7C3AED] shrink-0 ml-4" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        <FinalCtaSection />
      </main>

      <SiteFooter />
    </div>
  );
}
