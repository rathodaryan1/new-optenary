import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { AuthUser, UserRole } from '../types';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

interface AuthContextType {
  currentUser: AuthUser | null;
  role: UserRole;
  isAuthenticated: boolean;
  login: (email: string, password?: string) => Promise<boolean>;
  loginAsRole: (user: AuthUser) => void;
  loginAsDemo: (presetKey: 'admin' | 'team' | string) => void;
  logout: () => void;
  updateCurrentUser: (updates: Partial<AuthUser>) => void;
}

export const STAFF_ACCOUNTS: Record<'admin' | 'team', AuthUser> = {
  admin: {
    id: 'usr-aryan-admin',
    email: 'aryan@optenary.in',
    name: 'Aryan',
    role: 'admin',
    companyName: 'Optenary HQ',
    avatar: 'AR',
  },
  team: {
    id: 'usr-arjun-staff',
    email: 'arjun@optenary.in',
    name: 'Arjun',
    role: 'team',
    companyName: 'Optenary Engineering',
    avatar: 'AJ',
  },
};

export const DEMO_USERS = STAFF_ACCOUNTS;

const AUTH_STORAGE_KEY = 'optenary_auth_session_v2';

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
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      localStorage.removeItem('optenary_auth_session_v1');
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return STAFF_ACCOUNTS.admin;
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

  const login = async (email: string, password?: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();

    if (isSupabaseConfigured && supabase && password) {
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
        return true;
      }
    }

    const staffMatch = Object.values(STAFF_ACCOUNTS).find(
      (u) => u.email.toLowerCase() === cleanEmail
    );
    if (staffMatch) {
      setCurrentUser(staffMatch);
      return true;
    }

    // Check live Supabase clients table by email
    if (supabase) {
      const { data: clientMatch } = await supabase
        .from('clients')
        .select('id, name, company, email')
        .ilike('email', cleanEmail)
        .limit(1)
        .maybeSingle();

      if (clientMatch) {
        setCurrentUser({
          id: `usr-${clientMatch.id}`,
          email: clientMatch.email,
          name: clientMatch.name || clientMatch.company,
          role: 'client',
          clientId: clientMatch.id,
          companyName: clientMatch.company,
          avatar: (clientMatch.company || cleanEmail).slice(0, 2).toUpperCase(),
        });
        return true;
      }
    }

    setCurrentUser({
      id: `usr-${Date.now().toString(36)}`,
      email: cleanEmail,
      name: cleanEmail.split('@')[0],
      role: 'client',
      companyName: 'Client Account',
      avatar: cleanEmail.slice(0, 2).toUpperCase(),
    });
    return true;
  };

  const loginAsRole = (user: AuthUser) => {
    setCurrentUser(user);
  };

  const loginAsDemo = (presetKey: string) => {
    if (presetKey === 'team') {
      setCurrentUser(STAFF_ACCOUNTS.team);
    } else {
      setCurrentUser(STAFF_ACCOUNTS.admin);
    }
  };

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
        role: currentUser?.role || 'admin',
        isAuthenticated: Boolean(currentUser),
        login,
        loginAsRole,
        loginAsDemo,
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
