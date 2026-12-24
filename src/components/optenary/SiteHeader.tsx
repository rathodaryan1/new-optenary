import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X, ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { OPTENARY_SERVICES } from '../../data/optenaryData';
import { OptenaryLogo } from './SectionPrimitives';

export default function SiteHeader() {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const closeTimeout = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setServicesOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setServicesOpen(false);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setServicesOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const openDropdown = () => {
    if (closeTimeout.current) window.clearTimeout(closeTimeout.current);
    setServicesOpen(true);
  };

  const closeDropdownDelayed = () => {
    closeTimeout.current = window.setTimeout(() => setServicesOpen(false), 160);
  };

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/' || location.pathname === '/home';
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled || mobileOpen
            ? 'border-b border-[#D9D3C8] bg-[#F5F1E9]/92 backdrop-blur-xl'
            : 'bg-[#F5F1E9]/75 backdrop-blur-md'
        }`}
      >
        <nav
          aria-label="Primary Navigation"
          className="container-studio flex h-20 items-center justify-between gap-4"
        >
          <Link to="/" aria-label="Optenary Home" className="shrink-0 flex items-center">
            <OptenaryLogo size="sm" tone="dark" withTagline />
          </Link>

          <div className="hidden lg:flex items-center gap-7 text-sm font-medium">
            <Link
              to="/about"
              className={`transition-colors ${
                isActive('/about') ? 'text-[#7C3AED] font-semibold' : 'text-[#66635E] hover:text-[#20211F]'
              }`}
            >
              About
            </Link>

            <div
              ref={dropdownRef}
              className="relative"
              onMouseEnter={openDropdown}
              onMouseLeave={closeDropdownDelayed}
            >
              <button
                type="button"
                aria-expanded={servicesOpen}
                onClick={() => setServicesOpen((v) => !v)}
                className={`inline-flex items-center gap-1 transition-colors ${
                  isActive('/services') || servicesOpen
                    ? 'text-[#7C3AED] font-semibold'
                    : 'text-[#66635E] hover:text-[#20211F]'
                }`}
              >
                <span>Services</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${servicesOpen ? 'rotate-180 text-[#7C3AED]' : ''}`}
                />
              </button>

              <AnimatePresence>
                {servicesOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute left-1/2 -translate-x-1/2 top-full mt-4 w-[640px] rounded-2xl bg-[#FFFFFF] border border-[#D9D3C8] shadow-[0_24px_60px_-20px_rgba(32,33,31,0.18)] p-5"
                  >
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#D9D3C8]">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7C3AED]">
                        Technology &amp; Software Services
                      </span>
                      <Link
                        to="/services"
                        onClick={() => setServicesOpen(false)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C3AED] hover:text-[#20211F] transition-colors"
                      >
                        All Services
                        <ArrowUpRight size={13} />
                      </Link>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {OPTENARY_SERVICES.map((svc) => (
                        <Link
                          key={svc.id}
                          to={svc.route}
                          onClick={() => setServicesOpen(false)}
                          className="group flex items-start justify-between gap-3 p-2.5 rounded-xl hover:bg-[#F5F1E9] transition-colors"
                        >
                          <div>
                            <div className="text-sm font-semibold text-[#20211F] group-hover:text-[#7C3AED] transition-colors">
                              {svc.title}
                            </div>
                            <div className="text-xs text-[#66635E] line-clamp-1 mt-0.5">
                              {svc.technologies.slice(0, 3).join(' · ')}
                            </div>
                          </div>
                          <ArrowUpRight
                            size={14}
                            className="text-[#66635E] group-hover:text-[#7C3AED] shrink-0 mt-0.5"
                          />
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              to="/work"
              className={`transition-colors ${
                isActive('/work') || isActive('/projects')
                  ? 'text-[#7C3AED] font-semibold'
                  : 'text-[#66635E] hover:text-[#20211F]'
              }`}
            >
              Projects
            </Link>

            <Link
              to="/contact"
              className={`transition-colors ${
                isActive('/contact') ? 'text-[#7C3AED] font-semibold' : 'text-[#66635E] hover:text-[#20211F]'
              }`}
            >
              Contact
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/contact"
              className="hidden sm:inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#20211F] hover:bg-[#7C3AED] text-white text-xs font-semibold tracking-wide transition-colors active:scale-[0.98]"
            >
              <span>Let&apos;s Talk</span>
              <ArrowUpRight size={14} />
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#FFFFFF] border border-[#D9D3C8] text-[#20211F] hover:border-[#7C3AED] transition-colors"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 lg:hidden bg-[#F5F1E9]/98 backdrop-blur-2xl pt-24 pb-10 px-5 overflow-y-auto"
          >
            <div className="max-w-md mx-auto flex flex-col gap-1.5">
              <Link
                to="/"
                className="px-4 py-3.5 rounded-xl text-lg font-display font-semibold text-[#20211F] hover:bg-[#E9E3D9]"
              >
                Home
              </Link>
              <Link
                to="/about"
                className="px-4 py-3.5 rounded-xl text-lg font-display font-semibold text-[#20211F] hover:bg-[#E9E3D9]"
              >
                About
              </Link>

              <div className="rounded-xl border border-[#D9D3C8] bg-[#FFFFFF] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMobileServicesOpen((v) => !v)}
                  className="w-full flex items-center justify-between px-4 py-3.5 text-lg font-display font-semibold text-[#20211F]"
                >
                  <span>Services</span>
                  <ChevronDown
                    size={18}
                    className={`transition-transform duration-200 ${mobileServicesOpen ? 'rotate-180 text-[#7C3AED]' : 'text-[#66635E]'}`}
                  />
                </button>
                {mobileServicesOpen && (
                  <div className="px-4 pb-4 pt-1 flex flex-col gap-1.5 border-t border-[#D9D3C8]">
                    <Link
                      to="/services"
                      className="py-2 text-sm font-semibold text-[#7C3AED]"
                    >
                      View All Services →
                    </Link>
                    {OPTENARY_SERVICES.map((svc) => (
                      <Link
                        key={svc.id}
                        to={svc.route}
                        className="py-1.5 text-sm text-[#66635E] hover:text-[#20211F] transition-colors"
                      >
                        {svc.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                to="/work"
                className="px-4 py-3.5 rounded-xl text-lg font-display font-semibold text-[#20211F] hover:bg-[#E9E3D9]"
              >
                Projects
              </Link>
              <Link
                to="/blog"
                className="px-4 py-3.5 rounded-xl text-lg font-display font-semibold text-[#20211F] hover:bg-[#E9E3D9]"
              >
                Insights
              </Link>
              <Link
                to="/contact"
                className="px-4 py-3.5 rounded-xl text-lg font-display font-semibold text-[#20211F] hover:bg-[#E9E3D9]"
              >
                Contact
              </Link>

              <div className="pt-5 mt-3 border-t border-[#D9D3C8] flex flex-col gap-3">
                <Link
                  to="/contact"
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#7C3AED] text-white text-sm font-semibold"
                >
                  <span>Start a Project</span>
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
