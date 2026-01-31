import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabase";
import { useAuth } from "../auth/useAuth";

function parseHashParams() {
  const hash = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  const params = new URLSearchParams(hash);
  return {
    access_token: params.get("access_token"),
    refresh_token: params.get("refresh_token"),
    type: params.get("type"),
    error: params.get("error"),
    error_description: params.get("error_description"),
  };
}

export default function ResetPassword() {
  const navigate = useNavigate();
  const { updatePassword } = useAuth();

  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState("Preparing password reset...");

  const [pw1, setPw1] = useState("");
  const [pw2, setPw2] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { access_token, refresh_token, type, error, error_description } = parseHashParams();

      if (error) {
        setMsg(`Reset link error: ${error_description || error}`);
        return;
      }

      // Most Supabase reset links arrive as hash tokens with type=recovery.
      if (access_token && refresh_token) {
        const { error: setErr } = await supabase.auth.setSession({
          access_token,
          refresh_token,
        });
        if (setErr) {
          setMsg(`Reset session failed: ${setErr.message}`);
          return;
        }
      }

      // If it wasn't a recovery link, still allow if a session already exists.
      const { data, error: sessionErr } = await supabase.auth.getSession();
      if (sessionErr) {
        setMsg(`Session check failed: ${sessionErr.message}`);
        return;
      }

      if (!data.session) {
        setMsg("No recovery session found. Request a new reset link.");
        return;
      }

      if (type && type !== "recovery") {
        // Not fatal, but helps debugging if someone reuses callback URLs.
        setMsg("Session ready. Set a new password.");
      } else {
        setMsg("Session ready. Set a new password.");
      }

      setReady(true);
    })();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setMsg("");

    if (pw1.length < 6) {
      setMsg("Password must be at least 6 characters.");
      return;
    }
    if (pw1 !== pw2) {
      setMsg("Passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      await updatePassword(pw1);
      setMsg("Password updated. Redirecting...");
      window.location.hash = "";
      navigate("/login", { replace: true });
    } catch (err) {
      setMsg(err?.message || String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container">
      <div className="card stack">
        <div className="stack" style={{ gap: 6 }}>
          <h1>Choose a new password</h1>
          <p className="muted">{msg}</p>
        </div>

        {ready && (
          <form onSubmit={submit} className="stack" style={{ maxWidth: 480 }}>
            <label className="label">
              New password
              <input
                className="input"
                value={pw1}
                onChange={(e) => setPw1(e.target.value)}
                type="password"
                autoComplete="new-password"
                required
              />
            </label>
            <label className="label">
              Confirm new password
              <input
                className="input"
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
                type="password"
                autoComplete="new-password"
                required
              />
            </label>

            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? "Saving..." : "Update password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

