import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { fetchWithAuth } from "../api/http";
import { useAuth } from "./useAuth";

export default function RequireOnboarded({ children }) {
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    (async () => {
      if (loading) return;
      if (!user) {
        setChecking(false);
        return;
      }

      try {
        const data = await fetchWithAuth("/profile");
        if (mounted) setProfile(data.profile ?? data);
      } catch (e) {
        if (mounted) setError(e?.message || String(e));
      } finally {
        if (mounted) setChecking(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [user, loading]);

  if (loading || checking) return <div style={{ padding: 24 }}>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (error) return <div style={{ padding: 24 }}>Profile check failed: {error}</div>;

  if (!profile?.onboarded) return <Navigate to="/onboarding" replace />;

  return children;
}

