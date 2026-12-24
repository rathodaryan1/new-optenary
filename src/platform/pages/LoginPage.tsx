import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
  ShieldCheck,
  ArrowRight,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ChevronRight,
} from 'lucide-react';
import SEO from '../../components/SEO';
import { OptenaryLogo } from '../../components/optenary/SectionPrimitives';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await login(email, password);
      if (!res.ok) {
        setError(res.error || 'Invalid email or password.');
        setLoading(false);
        return;
      }

      // Route clients to /portal and founder/staff to /admin
      const savedSession = localStorage.getItem('optenary_auth_session_v3');
      const parsedRole = savedSession ? (JSON.parse(savedSession)?.role as string) : '';
      navigate(parsedRole === 'client' ? '/portal' : '/admin', { replace: true });
    } catch {
      setError('Authentication failed. Please verify your email and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080810] text-white flex flex-col justify-between selection:bg-[#8B5CF6] selection:text-white">
      <SEO
        title="Sign In | Optenary Operations & Client Portal"
        description="Secure email and password login for Optenary Founder, Staff, and Client accounts."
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
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 text-[#C4B5FD] text-xs font-mono uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Encrypted Account Authentication</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Sign in to Optenary
            </h1>
            <p className="text-xs sm:text-sm text-white/50">
              Enter the email and password assigned to your Founder, Staff, or Client account.
            </p>
          </div>

          <div className="p-6 sm:p-7 rounded-2xl bg-[#110F1C] border border-white/[0.09] space-y-5 shadow-2xl">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Account Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-white/35 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@optenary.in or client@company.com"
                    className="w-full bg-black/40 border border-white/[0.1] rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-white/35 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-black/40 border border-white/[0.1] rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#8B5CF6]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-white/40 hover:text-white"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs leading-relaxed">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white font-bold text-xs tracking-tight flex items-center justify-center gap-2 hover:brightness-110 transition-all shadow-[0_6px_22px_rgba(139,92,246,0.3)] disabled:opacity-60"
              >
                <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-2 text-center border-t border-white/[0.05]">
              <span className="text-[11px] text-white/40">
                Client &amp; Staff passwords are created by the Optenary Administrator.
              </span>
            </div>
          </div>
        </div>
      </main>

      <footer className="p-6 text-center text-[11px] text-white/30 font-mono border-t border-white/[0.04]">
        Optenary Business Management Platform • Private Role-Isolated Authentication
      </footer>
    </div>
  );
}
