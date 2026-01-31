import { useEffect, useState } from "react";
import { supabase } from "../supabase";

function parseHashParams() {
  // window.location.hash looks like:
  // "#access_token=...&expires_in=3600&refresh_token=...&token_type=bearer"
  const hash = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;

  const params = new URLSearchParams(hash);
  return {
    access_token: params.get("access_token"),
    refresh_token: params.get("refresh_token"),
    error: params.get("error"),
    error_description: params.get("error_description"),
  };
}

export default function AuthCallback() {
  const [msg, setMsg] = useState("Finishing sign-in...");

  useEffect(() => {
    (async () => {
      const url = new URL(window.location.href);

      // PKCE code flow
      const code = url.searchParams.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setMsg(`Exchange failed: ${error.message}`);
          return;
        }
        window.location.replace("/post-auth");
        return;
      }

      // Implicit hash flow
      const { access_token, refresh_token, error, error_description } = parseHashParams();

      if (error) {
        setMsg(`OAuth error: ${error_description || error}`);
        return;
      }

      if (access_token && refresh_token) {
        const { error: setErr } = await supabase.auth.setSession({
          access_token,
          refresh_token,
        });

        if (setErr) {
          setMsg(`setSession failed: ${setErr.message}`);
          return;
        }

        window.location.replace("/post-auth");
        return;
      }

      // Fallback: session check
      const { data, error: sessionErr } = await supabase.auth.getSession();
      if (sessionErr) {
        setMsg(`Session check failed: ${sessionErr.message}`);
        return;
      }
      if (!data.session) {
        setMsg("No code, no tokens, and no session. Something is misconfigured.");
        return;
      }

      window.location.replace("/post-auth");
    })();
  }, []);

  return <div style={{ padding: 24 }}>{msg}</div>;
}

