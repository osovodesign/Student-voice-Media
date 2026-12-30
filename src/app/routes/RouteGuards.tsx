import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { LoadingSkeleton, PermissionDenied } from '@/src/components/ui/StateViews';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { authReady, profileLoading, isSignedIn, needsOnboarding } = useAuth();
  const location = useLocation();

  if (!authReady || profileLoading) {
    return (
      <div className="editorial-container py-12">
        <LoadingSkeleton variant="table" count={3} />
      </div>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (needsOnboarding && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

export function RequireEditor({ children }: { children: ReactNode }) {
  const { authReady, profileLoading, isSignedIn, needsOnboarding, isEditor } = useAuth();
  const location = useLocation();

  if (!authReady || profileLoading) {
    return (
      <div className="editorial-container py-12">
        <LoadingSkeleton variant="table" count={4} />
      </div>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (needsOnboarding) {
    return <Navigate to="/onboarding" state={{ from: location }} replace />;
  }

  if (!isEditor) {
    return (
      <PermissionDenied
        title="Editorial permission required"
        description="Only authorised editors and administrators can access the Editorial Desk. Permissions are enforced by Firestore Security Rules."
        backTo="/"
        backLabel="Return to homepage"
      />
    );
  }

  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { authReady, profileLoading, isSignedIn, needsOnboarding, isAdmin } = useAuth();
  const location = useLocation();

  if (!authReady || profileLoading) {
    return (
      <div className="editorial-container py-12">
        <LoadingSkeleton variant="table" count={4} />
      </div>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (needsOnboarding) {
    return <Navigate to="/onboarding" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return (
      <PermissionDenied
        title="Administrator permission required"
        description="Only authorised platform administrators can manage user roles, campuses, categories, and platform settings."
        backTo="/editor"
        backLabel="Back to editorial desk"
      />
    );
  }

  return <>{children}</>;
}
