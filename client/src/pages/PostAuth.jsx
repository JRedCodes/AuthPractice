import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchWithAuth } from "../api/http";

export default function PostAuth() {
  const navigate = useNavigate();
  const [msg, setMsg] = useState("Checking your profile...");

  useEffect(() => {
    (async () => {
      try {
        const returnTo = sessionStorage.getItem("returnTo");
        if (returnTo) {
          sessionStorage.removeItem("returnTo");
          navigate(returnTo, { replace: true });
          return;
        }

        const data = await fetchWithAuth("/profile");
        const profile = data.profile ?? data;

        if (profile?.onboarded) {
          navigate("/app", { replace: true });
        } else {
          navigate("/onboarding", { replace: true });
        }
      } catch (e) {
        setMsg(`Post-auth failed: ${e?.message || String(e)}`);
      }
    })();
  }, [navigate]);

  return <div style={{ padding: 24 }}>{msg}</div>;
}

