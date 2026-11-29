import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth-context";

/**
 * PlatformRoute — frontend guard for Platform Control Plane routes.
 *
 * Ensures that only users with isPlatformAdmin === true can access
 * /platform/* routes. Company administrators are redirected to their
 * company dashboard with an informative message.
 *
 * Redirects are declarative (<Navigate replace>) so they never run as a render
 * side effect — this keeps React StrictMode and rapid back/forward navigation
 * from queuing duplicate navigations or emitting "state update during render"
 * warnings. The platform admin is NOT required to hold tenant membership.
 */
export function PlatformRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!user?.isPlatformAdmin) {
    // Company/admin user trying to access platform — redirect home.
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}