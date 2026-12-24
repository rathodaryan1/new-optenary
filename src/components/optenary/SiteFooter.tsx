import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import { OPTENARY_BRAND, OPTENARY_SERVICES } from '../../data/optenaryData';
import { OptenaryLogo } from './SectionPrimitives';

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#D9D3C8] bg-[#F5F1E9] pt-14 pb-12 text-[#20211F] sm:pt-16 sm:pb-10">
      <div className="container-studio">
        <div className="grid grid-cols-1 gap-12 pb-14 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="lg:col-span-4">
            <Link to="/" aria-label="Optenary Home" className="inline-block">
              <OptenaryLogo size="lg" tone="dark" withTagline />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#66635E]">
              {OPTENARY_BRAND.description}
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <a
                href={OPTENARY_BRAND.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-[#D9D3C8] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-medium text-[#66635E] transition-colors hover:border-[#7C3AED] hover:text-[#20211F]"
              >
                <span>LinkedIn</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href={OPTENARY_BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-[#D9D3C8] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-medium text-[#66635E] transition-colors hover:border-[#7C3AED] hover:text-[#20211F]"
              >
                <span>Instagram</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href={OPTENARY_BRAND.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-[#D9D3C8] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-medium text-[#66635E] transition-colors hover:border-[#7C3AED] hover:text-[#20211F]"
              >
                <span>WhatsApp</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Services */}
          <div className="sm:col-span-6 lg:col-span-2">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#20211F]">
              Services
            </p>
            <ul className="space-y-2.5">
              {OPTENARY_SERVICES.slice(0, 7).map((svc) => (
                <li key={svc.id}>
                  <Link
                    to={svc.route}
                    className="text-sm text-[#66635E] transition-colors hover:text-[#7C3AED]"
                  >
                    {svc.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Navigation */}
          <div className="sm:col-span-6 lg:col-span-2">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#20211F]">
              Navigation
            </p>
            <ul className="space-y-2.5">
              {[
                { label: 'Home', href: '/' },
                { label: 'About Us', href: '/about' },
                { label: 'Services', href: '/services' },
                { label: 'Projects', href: '/work' },
                { label: 'Pricing', href: '/pricing' },
                { label: 'Integrations', href: '/integrations' },
                { label: 'Insights', href: '/blog' },
                { label: 'Contact', href: '/contact' },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    className="text-sm text-[#66635E] transition-colors hover:text-[#7C3AED]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Offices & Direct Contact */}
          <div className="lg:col-span-4 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#20211F]">
              Contact &amp; Operations
            </p>

            <div className="rounded-xl border border-[#D9D3C8] bg-[#FFFFFF] p-4 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7C3AED]">
                India Operations — Gujarat
              </p>
              <p className="flex items-start gap-2 text-xs text-[#66635E]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#7C3AED] mt-0.5" />
                <span>Bhavnagar &amp; Surat, Gujarat, India · Serving Clients Worldwide</span>
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#20211F]">
                <a href="tel:+919316688014" className="inline-flex items-center gap-1.5 hover:text-[#7C3AED]">
                  <Phone className="h-3 w-3 text-[#7C3AED]" />
                  <span>{OPTENARY_BRAND.phone}</span>
                </a>
                <a href="tel:+916351561018" className="hover:text-[#7C3AED]">
                  {OPTENARY_BRAND.secondaryPhone}
                </a>
              </div>
            </div>

            <div className="rounded-xl border border-[#D9D3C8] bg-[#FFFFFF] p-4 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7C3AED]">
                Direct Engineering Desk
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#20211F]">
                <a
                  href={`mailto:${OPTENARY_BRAND.email}`}
                  className="inline-flex items-center gap-1.5 font-medium hover:text-[#7C3AED]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#7C3AED]" />
                  <span>{OPTENARY_BRAND.email}</span>
                </a>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1 font-semibold text-[#7C3AED] hover:underline"
                >
                  <span>Start a Project</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-[#D9D3C8] pt-8 text-xs text-[#66635E] sm:flex-row sm:items-center">
          <p>
            &copy; {year} {OPTENARY_BRAND.legalName}. All rights reserved. · {OPTENARY_BRAND.tagline}
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/privacy-policy" className="hover:text-[#20211F]">
              Privacy Policy
            </Link>
            <Link to="/terms-of-service" className="hover:text-[#20211F]">
              Terms &amp; Conditions
            </Link>
            <Link to="/faq" className="hover:text-[#20211F]">
              FAQ
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
