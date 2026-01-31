import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth";

export default function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div style={{ padding: 24 }}>Loading...</div>;

  if (!user) {
    // Preserve intended route for after login.
    sessionStorage.setItem("returnTo", location.pathname + location.search);
    return <Navigate to="/login" replace />;
  }

  return children;
}

