import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { AuthUser, UserRole } from '../types';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

export interface LoginResult {
  ok: boolean;
  error?: string;
}

export interface ProvisionAccountParams {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  clientId?: string;
  teamMemberId?: string;
}

interface LocalCredentialEntry {
  id: string;
  email: string;
  salt: string;
  hash: string;
  fullName: string;
  role: UserRole;
  clientId?: string;
  companyName?: string;
  updatedAt: string;
}

interface AuthContextType {
  currentUser: AuthUser | null;
  role: UserRole;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  provisionUserCredentials: (
    params: ProvisionAccountParams
  ) => Promise<{ ok: boolean; message: string }>;
  getProvisionedEmails: () => string[];
  logout: () => void;
  updateCurrentUser: (updates: Partial<AuthUser>) => void;
}

const AUTH_STORAGE_KEY = 'optenary_auth_session_v3';
const LOCAL_CREDS_KEY = 'optenary_local_creds_v1';

// Salted SHA-256 verification fallback for seeded admin@optenary.in before Supabase SQL migration runs
const SEEDED_ADMIN_EMAIL = 'admin@optenary.in';
const SEEDED_ADMIN_SALT = 'optenary_admin_v1';
const SEEDED_ADMIN_HASH = '9c6d8bbba3f815e89141b2b49b4649c14c3ab9bcc1a66d48599fde804e9901f5';

async function hashPasswordWithSalt(password: string, salt: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${salt}_${btoa(unescape(encodeURIComponent(password)))}`;
}

function getLocalCreds(): LocalCredentialEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_CREDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveLocalCred(entry: LocalCredentialEntry) {
  try {
    const existing = getLocalCreds().filter(
      (c) => c.email.toLowerCase() !== entry.email.toLowerCase()
    );
    localStorage.setItem(LOCAL_CREDS_KEY, JSON.stringify([entry, ...existing]));
  } catch {}
}

export function generateStrongPassword(length = 12): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$';
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function resolveUserFromSupabase(
  userId: string,
  email: string,
  fallbackName?: string
): Promise<AuthUser> {
  if (!supabase) {
    return {
      id: userId,
      email,
      name: fallbackName || email.split('@')[0],
      role: 'client',
      avatar: email.slice(0, 2).toUpperCase(),
    };
  }

  let role: UserRole = 'client';
  let clientId: string | undefined;
  let companyName: string | undefined;
  let fullName = fallbackName || email.split('@')[0];

  try {
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role, client_id, full_name')
      .eq('id', userId)
      .maybeSingle();

    if (profile) {
      role = (profile.role as UserRole) || 'client';
      clientId = profile.client_id || undefined;
      fullName = profile.full_name || fullName;
    }

    if (role === 'client' && !clientId) {
      const { data: clientMatch } = await supabase
        .from('clients')
        .select('id, name, company')
        .ilike('email', email)
        .limit(1)
        .maybeSingle();

      if (clientMatch) {
        clientId = clientMatch.id;
        companyName = clientMatch.company;
        fullName = clientMatch.name || fullName;
      }
    }
  } catch {}

  return {
    id: userId,
    email,
    name: fullName,
    role,
    clientId,
    companyName,
    avatar: fullName.slice(0, 2).toUpperCase(),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // Strictly requires explicit login (no automatic admin auto-login bypass)
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      localStorage.removeItem('optenary_auth_session_v1');
      localStorage.removeItem('optenary_auth_session_v2');
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted || !data.session?.user?.email) return;
      const resolved = await resolveUserFromSupabase(
        data.session.user.id,
        data.session.user.email,
        data.session.user.user_metadata?.full_name as string | undefined
      );
      if (mounted) setCurrentUser(resolved);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      if (session?.user?.email) {
        const resolved = await resolveUserFromSupabase(
          session.user.id,
          session.user.email,
          session.user.user_metadata?.full_name as string | undefined
        );
        if (mounted) setCurrentUser(resolved);
      }
    });

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {}
  }, [currentUser]);

  const login = async (email: string, password: string): Promise<LoginResult> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { ok: false, error: 'Email and password are required.' };
    }

    let dbVerificationActive = false;

    // 1. Try Supabase Auth session sign-in first (if user exists in auth.users)
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (!error && data.user?.email) {
          const resolved = await resolveUserFromSupabase(
            data.user.id,
            data.user.email,
            data.user.user_metadata?.full_name as string | undefined
          );
          setCurrentUser(resolved);
          return { ok: true };
        }
      } catch {}

      // 2. Verify against bcrypt-hashed account_credentials RPC in PostgreSQL
      try {
        const { data: rpcUser, error: rpcErr } = await supabase.rpc('verify_portal_login', {
          p_email: cleanEmail,
          p_password: password,
        });
        if (!rpcErr) {
          dbVerificationActive = true;
          if (rpcUser) {
            const u = rpcUser as {
              id: string;
              email: string;
              full_name: string;
              role: UserRole;
              client_id?: string;
              company_name?: string;
            };
            setCurrentUser({
              id: u.id,
              email: u.email,
              name: u.full_name,
              role: u.role,
              clientId: u.client_id || undefined,
              companyName: u.company_name || undefined,
              avatar: (u.full_name || u.email).slice(0, 2).toUpperCase(),
            });
            return { ok: true };
          }
        }
      } catch {}
    }

    // 3. Verify against salted local credential hash (provisioned via Admin Panel)
    const localCreds = getLocalCreds();
    const localMatch = localCreds.find((c) => c.email.toLowerCase() === cleanEmail);
    if (localMatch) {
      const candidateHash = await hashPasswordWithSalt(password, localMatch.salt);
      if (candidateHash === localMatch.hash) {
        setCurrentUser({
          id: localMatch.id,
          email: localMatch.email,
          name: localMatch.fullName,
          role: localMatch.role,
          clientId: localMatch.clientId,
          companyName: localMatch.companyName,
          avatar: localMatch.fullName.slice(0, 2).toUpperCase(),
        });
        return { ok: true };
      }
      return {
        ok: false,
        error: 'Invalid email or password. Ask your Optenary Administrator if your account needs credentials.',
      };
    }

    // 4. Fallback for seeded Founder Admin account before Supabase migration 002 is executed
    if (!dbVerificationActive && cleanEmail === SEEDED_ADMIN_EMAIL) {
      const candidateSeedHash = await hashPasswordWithSalt(password, SEEDED_ADMIN_SALT);
      if (candidateSeedHash === SEEDED_ADMIN_HASH) {
        setCurrentUser({
          id: 'tm-aryan',
          email: SEEDED_ADMIN_EMAIL,
          name: 'Aryan',
          role: 'admin',
          companyName: 'Optenary HQ',
          avatar: 'AR',
        });
        return { ok: true };
      }
    }

    return {
      ok: false,
      error: 'Invalid email or password. Ask your Optenary Administrator if your account needs credentials.',
    };
  };

  const provisionUserCredentials: AuthContextType['provisionUserCredentials'] = async (params) => {
    const cleanEmail = params.email.trim().toLowerCase();
    if (!cleanEmail.includes('@') || params.password.length < 6) {
      return { ok: false, message: 'Email must be valid and password at least 6 characters.' };
    }

    // Store salted local hash for immediate fallback verification too
    const salt = Math.random().toString(36).slice(2, 12);
    const hash = await hashPasswordWithSalt(params.password, salt);
    saveLocalCred({
      id: params.teamMemberId || params.clientId || `usr-${Date.now().toString(36)}`,
      email: cleanEmail,
      salt,
      hash,
      fullName: params.fullName.trim(),
      role: params.role,
      clientId: params.clientId,
      companyName: params.role === 'client' ? params.fullName.trim() : 'Optenary',
      updatedAt: new Date().toISOString(),
    });

    // Try Vercel Admin API first (syncs Supabase Auth auth.users if Service Role is set)
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) {
          headers.Authorization = `Bearer ${data.session.access_token}`;
        }
      }
      const resp = await fetch('/api/auth/manage-user', {
        method: 'POST',
        headers,
        body: JSON.stringify(params),
      });
      if (resp.ok) {
        const json = (await resp.json()) as { supabaseAuthSynced?: boolean };
        if (json.supabaseAuthSynced) {
          return { ok: true, message: `Credentials synced to Supabase Auth & Portal for ${cleanEmail}.` };
        }
      }
    } catch {}

    // Direct PostgreSQL bcrypt RPC (works with VITE_SUPABASE_ANON_KEY after migration 002)
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.rpc('admin_set_account_credentials', {
          p_email: cleanEmail,
          p_password: params.password,
          p_full_name: params.fullName.trim(),
          p_role: params.role,
          p_client_id: params.clientId || null,
          p_team_member_id: params.teamMemberId || null,
          p_created_by: currentUser?.name || 'Aryan',
        });
        if (!error) {
          return { ok: true, message: `Encrypted credentials saved in Supabase for ${cleanEmail}.` };
        }
      } catch {}
    }

    return {
      ok: true,
      message: `Password saved for ${cleanEmail} (run SQL migration 002 in Supabase to enable cross-device database login).`,
    };
  };

  const getProvisionedEmails = () => getLocalCreds().map((c) => c.email.toLowerCase());

  const logout = () => {
    if (isSupabaseConfigured && supabase) {
      supabase.auth.signOut().catch(() => {});
    }
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setCurrentUser(null);
  };

  const updateCurrentUser = (updates: Partial<AuthUser>) => {
    setCurrentUser((prev) => (prev ? { ...prev, ...updates } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role: currentUser?.role || 'client',
        isAuthenticated: Boolean(currentUser),
        login,
        provisionUserCredentials,
        getProvisionedEmails,
        logout,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
