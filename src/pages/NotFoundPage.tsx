import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Home, Search } from 'lucide-react';
import SEO from '../components/SEO';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';

export default function NotFoundPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const quickLinks = [
    { label: 'Home', href: '/' },
    { label: 'About', href: '/about' },
    { label: 'Services', href: '/services' },
    { label: 'Projects', href: '/work' },
    { label: 'Contact', href: '/contact' },
    { label: 'FAQ', href: '/faq' },
  ];

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] flex flex-col selection:bg-[#7C3AED] selection:text-white">
      <SEO
        title="404 — Page Not Found | Optenary"
        description="The page you are looking for does not exist. Explore Optenary's software engineering services and selected projects."
        canonicalPath="/404"
        noindex={true}
      />

      <SiteHeader />

      <main className="flex-grow flex items-center justify-center px-4 sm:px-6 pt-32 pb-24 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 editorial-grid-light" aria-hidden="true" />

        <div className="relative z-10 max-w-2xl mx-auto text-center space-y-6">
          <div className="font-heading text-[7rem] sm:text-[10rem] font-extrabold leading-none tracking-tighter text-[#7C3AED] select-none">
            404
          </div>

          <div className="w-14 h-14 mx-auto rounded-2xl bg-white border border-[#D9D3C8] shadow-sm flex items-center justify-center text-[#7C3AED]">
            <Search size={24} />
          </div>

          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#20211F]">
            Page Not Found
          </h1>

          <p className="text-sm sm:text-base text-[#66635E] max-w-md mx-auto leading-relaxed">
            The route you requested could not be found or has moved. Use the shortcuts below to navigate back.
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-semibold transition-all"
            >
              <Home size={15} />
              <span>Back to Home</span>
            </Link>
            <button
              type="button"
              onClick={() => window.history.back()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-[#D9D3C8] hover:border-[#7C3AED] text-sm font-semibold text-[#20211F] transition-colors"
            >
              <ArrowLeft size={15} />
              <span>Go Back</span>
            </button>
          </div>

          <div className="pt-8">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#66635E] mb-4">
              Quick Navigation
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              {quickLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="px-4 py-2 rounded-full bg-white border border-[#D9D3C8] hover:border-[#7C3AED] text-xs font-medium text-[#20211F] hover:text-[#7C3AED] transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
