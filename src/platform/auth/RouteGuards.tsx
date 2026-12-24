import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import type { ReactNode } from 'react';

/**
 * Protects admin & engineering team routes. Clients are strictly redirected to /portal.
 */
export function RequireAdminOrTeam({ children }: { children: ReactNode }) {
  const { currentUser, role } = useAuth();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (role === 'client') {
    return <Navigate to="/portal" replace />;
  }

  return <>{children}</>;
}

/**
 * Restricts financial, billing, and administrative configuration routes strictly to Admins.
 * Team staff cannot access unrestricted financial ledgers or billing settings.
 */
export function RequireAdminOnly({ children }: { children: ReactNode }) {
  const { currentUser, role } = useAuth();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (role === 'client') {
    return <Navigate to="/portal" replace />;
  }

  if (role !== 'admin') {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
}

/**
 * Protects client portal routes. Requires an authenticated session.
 */
export function RequireClient({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
