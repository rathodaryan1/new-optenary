import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth, DEMO_USERS } from '../auth/AuthContext';
import { usePlatform } from '../platformContext';
import { ShieldCheck, ArrowRight, Mail, ChevronRight } from 'lucide-react';
import SEO from '../../components/SEO';
import { OptenaryLogo } from '../../components/optenary/SectionPrimitives';

export default function LoginPage() {
  const { login, loginAsDemo, loginAsRole, currentUser } = useAuth();
  const { clients, setCurrentClientId } = usePlatform();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const from =
    (location.state as { from?: { pathname?: string } })?.from?.pathname ||
    (currentUser?.role === 'client' ? '/portal' : '/admin');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      await login(email);
      navigate(from, { replace: true });
    } catch {
      setError('Unable to authenticate. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080810] text-white flex flex-col justify-between selection:bg-[#8B5CF6] selection:text-white">
      <SEO
        title="Sign In | Optenary Operations & Client Management"
        description="Secure authenticated access for Optenary administrators, staff, and client portals."
        canonicalPath="/login"
      />

      <header className="p-6 flex items-center justify-between border-b border-white/[0.06]">
        <Link to="/" className="flex items-center gap-2.5">
          <OptenaryLogo size="sm" tone="light" />
        </Link>

        <Link
          to="/"
          className="text-xs text-white/60 hover:text-white transition-colors flex items-center gap-1 font-mono"
        >
          <span>Return to website</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-8">
        <div className="w-full max-w-lg space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 text-[#C4B5FD] text-xs font-mono uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Role-Based Secure Access</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Sign in to Optenary
            </h1>
            <p className="text-xs sm:text-sm text-white/50">
              Select a Supabase workspace profile or sign in with your email.
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/[0.08] space-y-3">
            <span className="text-[11px] font-mono uppercase tracking-wider text-white/40 block">
              Workspace Access Profiles
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  loginAsDemo('admin');
                  navigate('/admin', { replace: true });
                }}
                className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] text-left transition-all group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-white group-hover:text-[#C4B5FD]">
                    {DEMO_USERS.admin.name}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#8B5CF6]/20 text-[#C4B5FD]">
                    Admin
                  </span>
                </div>
                <div className="text-[11px] text-white/50 font-mono truncate">
                  {DEMO_USERS.admin.email}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  loginAsDemo('team');
                  navigate('/admin', { replace: true });
                }}
                className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] text-left transition-all group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-white group-hover:text-[#C4B5FD]">
                    {DEMO_USERS.team.name}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300">
                    Staff
                  </span>
                </div>
                <div className="text-[11px] text-white/50 font-mono truncate">
                  {DEMO_USERS.team.email}
                </div>
              </button>

              {clients.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    loginAsRole({
                      id: `usr-${c.id}`,
                      email: c.email,
                      name: c.company,
                      role: 'client',
                      clientId: c.id,
                      companyName: c.company,
                      avatar: c.company.slice(0, 2).toUpperCase(),
                    });
                    setCurrentClientId(c.id);
                    navigate('/portal', { replace: true });
                  }}
                  className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] text-left transition-all group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white group-hover:text-[#C4B5FD] truncate">
                      {c.company}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      Client
                    </span>
                  </div>
                  <div className="text-[11px] text-white/50 font-mono truncate">{c.email}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.08] space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-white/70 mb-1.5">
                  Work or Client Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-white/30 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full bg-white/[0.04] border border-white/[0.1] rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white font-bold text-xs tracking-tight flex items-center justify-center gap-2 hover:brightness-110 transition-all shadow-[0_4px_20px_rgba(139,92,246,0.25)]"
              >
                <span>{loading ? 'Authenticating...' : 'Sign In with Email'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-2 text-center">
              <span className="text-[11px] text-white/40">
                New client embarking on a digital build?{' '}
                <Link to="/portal/onboarding" className="text-[#C4B5FD] hover:underline font-medium">
                  Submit Onboarding
                </Link>
              </span>
            </div>
          </div>
        </div>
      </main>

      <footer className="p-6 text-center text-[11px] text-white/30 font-mono border-t border-white/[0.04]">
        Optenary Business Management Platform • Supabase Synchronized Workspace
      </footer>
    </div>
  );
}
