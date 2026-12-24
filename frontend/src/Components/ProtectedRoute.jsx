import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuthStore from "../Store/AuthStore";

const ProtectedRoute = () => {
  const { user, profile, loading } = useAuthStore();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-900 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const requiresPasswordChange = profile?.requiresPasswordChange === true;
  if (requiresPasswordChange && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }
  if (!requiresPasswordChange && location.pathname === "/change-password") {
    return <Navigate to={profile?.accountRole === "admin" ? "/admin" : "/"} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
