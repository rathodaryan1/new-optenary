import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  MessageSquare,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  UserCheck,
  Zap,
} from 'lucide-react';
import SEO from '../components/SEO';
import Breadcrumbs from '../components/Breadcrumbs';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import { Reveal } from '../components/optenary/SectionPrimitives';

export default function MehtaDairyCaseStudyPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const caseStudySchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': 'https://optenary.in/work/mehta-dairy#webpage',
        url: 'https://optenary.in/work/mehta-dairy',
        name: 'Mehta Dairy E-Commerce Case Study | Optenary',
        description:
          'Explore how Optenary engineered a custom e-commerce platform for Mehta Dairy, bringing traditional sweets, farsan, and dairy products online.',
        isPartOf: { '@id': 'https://optenary.in/#website' },
      },
      {
        '@type': 'CreativeWork',
        '@id': 'https://optenary.in/work/mehta-dairy#casestudy',
        name: 'Mehta Dairy E-Commerce Platform Case Study',
        headline: 'Bringing Mehta Dairy Online with Custom Digital Commerce',
        description:
          'Custom e-commerce web application for Mehta Dairy featuring online catalog browsing, weight variants, digital checkout, and WhatsApp order support.',
        author: { '@id': 'https://optenary.in/#organization' },
        publisher: { '@id': 'https://optenary.in/#organization' },
        mainEntityOfPage: 'https://optenary.in/work/mehta-dairy',
      },
    ],
  };

  const keyFeatures = [
    {
      title: 'Online Shopping',
      desc: 'Intuitive product selection with weight variants (250g, 500g, 1kg) and structured catalog details.',
      icon: ShoppingCart,
    },
    {
      title: 'Product Catalog',
      desc: 'Categorized browsing across sweets, farsan, namkeen, and festive gift assortments.',
      icon: Search,
    },
    {
      title: 'Cart & Checkout',
      desc: 'Smooth cart adjustments with variant calculations and address validation.',
      icon: Package,
    },
    {
      title: 'Online Payments',
      desc: 'Checkout integration supporting UPI, cards, and NetBanking via Razorpay.',
      icon: CreditCard,
    },
    {
      title: 'Order Management',
      desc: 'Structured merchant workflows to organize daily packing, dispatch, and invoicing.',
      icon: ShieldCheck,
    },
    {
      title: 'Delivery Tracking',
      desc: 'Clear order status updates for retail and bulk buyers across India.',
      icon: Clock,
    },
    {
      title: 'Customer Accounts',
      desc: 'Saved delivery addresses, order history, and streamlined repeat purchases.',
      icon: UserCheck,
    },
    {
      title: 'WhatsApp Integration',
      desc: 'Direct WhatsApp customer support and quick order inquiry links.',
      icon: MessageSquare,
    },
    {
      title: 'Responsive Design',
      desc: 'Mobile-first UI tested cleanly across smartphones, tablets, and desktops.',
      icon: Smartphone,
    },
    {
      title: 'Performance Optimization',
      desc: 'Compressed images, fast page transitions, and reliable static CDN delivery.',
      icon: Zap,
    },
  ];

  const techStack = [
    'React',
    'TypeScript',
    'Tailwind CSS',
    'Node.js',
    'Razorpay Integration',
    'WhatsApp Integration',
  ];

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white">
      <SEO
        title="Mehta Dairy E-Commerce Case Study | Optenary"
        description="Case study on Mehta Dairy's custom e-commerce platform built by Optenary, featuring online product catalogs, UPI payments, and WhatsApp order support."
        keywords="mehta dairy case study, mehta dairy e-commerce, custom e-commerce web development, Optenary"
        canonicalPath="/work/mehta-dairy"
        schema={caseStudySchema}
      />

      <SiteHeader />

      <main>
        <section className="pt-28 pb-16 sm:pt-36 sm:pb-20 bg-[#F5F1E9] relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 editorial-grid-light" aria-hidden="true" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
            <Breadcrumbs
              items={[
                { name: 'Projects', path: '/work' },
                { name: 'Mehta Dairy Case Study' },
              ]}
            />

            <Reveal className="space-y-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3.5 py-1 rounded-full bg-[#E9E3D9] border border-[#7C3AED]/30 text-[11px] font-mono uppercase tracking-[0.16em] text-[#7C3AED] font-semibold">
                  Live Project
                </span>
                <span className="px-3.5 py-1 rounded-full bg-white border border-[#D9D3C8] text-[11px] font-mono uppercase tracking-[0.16em] text-[#66635E]">
                  E-Commerce Website
                </span>
                <span className="px-3.5 py-1 rounded-full bg-white border border-[#D9D3C8] text-[11px] font-mono uppercase tracking-[0.16em] text-[#66635E]">
                  Dairy &amp; Sweets Retail
                </span>
              </div>

              <h1 className="font-heading font-extrabold tracking-[-0.04em] leading-[0.98] text-4xl sm:text-5xl lg:text-6xl text-[#20211F] max-w-4xl">
                Bringing Mehta Dairy&apos;s Sweets &amp; Farsan{' '}
                <span className="font-editorial-serif italic font-normal text-[#7C3AED]">
                  Online Nationwide.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#66635E] leading-relaxed max-w-3xl">
                A custom e-commerce website built for Mehta Dairy, bringing traditional sweets, farsan, and dairy products online with a responsive shopping and distributor ordering experience.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="https://mehtadairy.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-semibold transition-all"
                >
                  <span>Visit Live Website</span>
                  <ExternalLink size={15} />
                </a>
                <a
                  href="#case-study-details"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-[#D9D3C8] hover:border-[#7C3AED] text-sm font-semibold text-[#20211F] transition-colors"
                >
                  <span>Read Case Study</span>
                  <ArrowRight size={15} />
                </a>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="rounded-3xl bg-white border border-[#D9D3C8] overflow-hidden shadow-[0_20px_56px_rgba(21,19,32,0.08)]">
                <div className="h-9 bg-[#F5F1E9] border-b border-[#D9D3C8] flex items-center px-4 gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48]/60" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]/60" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]/60" />
                  <div className="mx-auto bg-white border border-[#D9D3C8] rounded-md px-4 py-0.5 text-[11px] font-mono text-[#66635E]">
                    https://mehtadairy.com
                  </div>
                </div>
                <img
                  src="/images/mehta_dairy.png"
                  alt="Mehta Dairy E-Commerce Website Homepage"
                  className="w-full h-auto object-cover"
                  loading="eager"
                />
              </div>
            </Reveal>
          </div>
        </section>

        <section id="case-study-details" className="py-12 bg-white border-y border-[#D9D3C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="p-6 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]">
              <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#7C3AED]">Client</span>
              <div className="mt-2 font-heading text-xl font-bold text-[#20211F]">Mehta Dairy</div>
              <p className="mt-1 text-xs text-[#66635E]">Palitana, Gujarat · Established 1972</p>
            </div>
            <div className="p-6 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]">
              <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#7C3AED]">Category</span>
              <div className="mt-2 font-heading text-xl font-bold text-[#20211F]">E-Commerce Website</div>
              <p className="mt-1 text-xs text-[#66635E]">Direct-to-Consumer &amp; B2B</p>
            </div>
            <div className="p-6 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]">
              <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#7C3AED]">Live URL</span>
              <a
                href="https://mehtadairy.com"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 block font-heading text-lg font-bold text-[#7C3AED] hover:underline truncate"
              >
                mehtadairy.com
              </a>
              <p className="mt-1 text-xs text-[#66635E]">Deployed &amp; Operational</p>
            </div>
            <div className="p-6 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]">
              <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#7C3AED]">Scope</span>
              <div className="mt-2 font-heading text-lg font-bold text-[#20211F]">Storefront &amp; Checkout</div>
              <p className="mt-1 text-xs text-[#66635E]">Design, Development &amp; Optimization</p>
            </div>
          </div>
        </section>

        <section className="py-20 bg-[#E9E3D9]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                  Background &amp; Story
                </div>
                <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-[#20211F]">
                  A Heritage Brand Built for Digital Commerce
                </h2>
                <p className="text-base text-[#66635E] leading-relaxed">
                  Established in 1972 in Palitana, Gujarat, Mehta Dairy has built lasting trust around traditional Indian sweets and farsan. To serve customers beyond physical retail stores, Mehta Dairy partnered with Optenary to launch a custom online storefront combining brand authenticity with smooth digital ordering.
                </p>
              </div>

              <div className="lg:col-span-5">
                <div className="p-8 rounded-3xl bg-white border border-[#D9D3C8] text-center shadow-sm">
                  <div className="w-24 h-24 mx-auto mb-5 rounded-2xl bg-[#F5F1E9] p-3 border border-[#D9D3C8] flex items-center justify-center">
                    <img
                      src="/images/mehta_logo.png"
                      alt="Mehta Dairy Logo"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <h3 className="font-heading text-2xl font-bold text-[#20211F]">Mehta Dairy &amp; Sweet Mart</h3>
                  <p className="text-xs font-mono uppercase tracking-wider text-[#7C3AED] mt-1">
                    Palitana · Gujarat
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-7 rounded-2xl bg-white border border-[#D9D3C8] space-y-4">
                <h3 className="font-heading text-2xl font-bold text-[#20211F]">The Challenge</h3>
                <ul className="space-y-2.5 text-sm text-[#66635E]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 size={16} className="text-[#7C3AED] shrink-0 mt-0.5" />
                    <span>Supporting multiple weight-based pricing variants (250g, 500g, 1kg) per item.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 size={16} className="text-[#7C3AED] shrink-0 mt-0.5" />
                    <span>Maintaining mobile speed during seasonal festival ordering peaks.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 size={16} className="text-[#7C3AED] shrink-0 mt-0.5" />
                    <span>Integrating familiar UPI/card checkout and direct WhatsApp customer inquiries.</span>
                  </li>
                </ul>
              </div>

              <div className="p-7 rounded-2xl bg-white border border-[#D9D3C8] space-y-4">
                <h3 className="font-heading text-2xl font-bold text-[#20211F]">The Technical Solution</h3>
                <ul className="space-y-2.5 text-sm text-[#66635E]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 size={16} className="text-[#7C3AED] shrink-0 mt-0.5" />
                    <span>Fast React storefront with structured product category filters and responsive cards.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 size={16} className="text-[#7C3AED] shrink-0 mt-0.5" />
                    <span>Integrated Razorpay checkout supporting UPI apps, cards, and NetBanking.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 size={16} className="text-[#7C3AED] shrink-0 mt-0.5" />
                    <span>Direct WhatsApp order assistance for customer support and bulk gift inquiries.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 bg-white border-t border-[#D9D3C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-16">
            <div>
              <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#7C3AED] mb-3">
                Platform Capabilities
              </div>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#20211F]">
                Key Features Implemented
              </h2>
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {keyFeatures.map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div
                      key={feat.title}
                      className="p-6 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8]"
                    >
                      <div className="w-10 h-10 rounded-xl bg-white border border-[#D9D3C8] flex items-center justify-center text-[#7C3AED] mb-4">
                        <Icon size={18} />
                      </div>
                      <h3 className="font-heading text-lg font-bold text-[#20211F]">{feat.title}</h3>
                      <p className="mt-2 text-xs text-[#66635E] leading-relaxed">{feat.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <div className="rounded-2xl border border-[#D9D3C8] overflow-hidden bg-white p-2 shadow-sm">
                  <img
                    src="/images/mehta_dairy.png"
                    alt="Mehta Dairy Homepage Screenshot"
                    className="w-full h-auto rounded-xl object-cover"
                    loading="lazy"
                  />
                </div>
                <p className="text-xs font-mono text-[#66635E] text-center">
                  Homepage &amp; Specialty Sweets Showcase
                </p>
              </div>
              <div className="space-y-3">
                <div className="rounded-2xl border border-[#D9D3C8] overflow-hidden bg-white p-2 shadow-sm">
                  <img
                    src="/images/mehta_products.png"
                    alt="Mehta Dairy Product Catalog Screenshot"
                    className="w-full h-auto rounded-xl object-cover"
                    loading="lazy"
                  />
                </div>
                <p className="text-xs font-mono text-[#66635E] text-center">
                  Product Catalog &amp; Category Filters
                </p>
              </div>
            </div>

            <div className="p-7 rounded-2xl bg-[#F5F1E9] border border-[#D9D3C8] flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <div className="text-xs font-mono uppercase tracking-[0.16em] text-[#7C3AED]">
                  Technical Architecture
                </div>
                <h3 className="font-heading text-xl font-bold text-[#20211F] mt-1">Technologies Used</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {techStack.map((tech) => (
                  <span
                    key={tech}
                    className="px-3.5 py-1.5 rounded-full bg-white border border-[#D9D3C8] text-xs font-mono text-[#20211F]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 justify-center pt-2">
              <Link
                to="/services/custom-ecommerce"
                className="px-5 py-2.5 rounded-full bg-[#F5F1E9] border border-[#D9D3C8] hover:border-[#7C3AED] text-xs font-semibold text-[#20211F]"
              >
                Custom E-Commerce Development
              </Link>
              <Link
                to="/services/web-development"
                className="px-5 py-2.5 rounded-full bg-[#F5F1E9] border border-[#D9D3C8] hover:border-[#7C3AED] text-xs font-semibold text-[#20211F]"
              >
                Web Development
              </Link>
              <Link
                to="/services/shopify-development"
                className="px-5 py-2.5 rounded-full bg-[#F5F1E9] border border-[#D9D3C8] hover:border-[#7C3AED] text-xs font-semibold text-[#20211F]"
              >
                Shopify Development
              </Link>
            </div>
          </div>
        </section>

        <FinalCtaSection />
      </main>

      <SiteFooter />
    </div>
  );
}
