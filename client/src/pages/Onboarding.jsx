import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchWithAuth } from "../api/http";

export default function Onboarding() {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    setSaving(true);
    try {
      await fetchWithAuth("/profile/onboard", {
        method: "POST",
        body: JSON.stringify({ display_name: displayName }),
      });
      navigate("/app", { replace: true });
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
          <h1>Onboarding</h1>
          <p className="muted">Tell us a tiny bit about you.</p>
        </div>

        <form onSubmit={submit} className="stack" style={{ maxWidth: 480 }}>
          <label className="label">
            Display name
            <input
              className="input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Jane Doe"
            />
          </label>

          <button className="btn btn-primary" disabled={saving || !displayName.trim()} type="submit">
            {saving ? "Saving..." : "Finish"}
          </button>
        </form>

        {msg && <p className="muted">{msg}</p>}
      </div>
    </div>
  );
}

