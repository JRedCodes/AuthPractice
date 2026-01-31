import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

export default function ForgotPassword() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    setSending(true);
    try {
      await sendPasswordReset(email);
      setMsg("Password reset email sent. Check your inbox.");
    } catch (err) {
      setMsg(err?.message || String(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="container">
      <div className="card stack">
        <div className="stack" style={{ gap: 6 }}>
          <h1>Reset your password</h1>
          <p className="muted">Enter your email and we’ll send a reset link.</p>
        </div>

        <form onSubmit={submit} className="stack" style={{ maxWidth: 480 }}>
          <label className="label">
            Email
            <input
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="email"
              required
            />
          </label>

          <button className="btn btn-primary" type="submit" disabled={sending}>
            {sending ? "Sending..." : "Send reset link"}
          </button>
        </form>

        <p className="muted">
          <Link to="/login">Back to login</Link>
        </p>

        {msg && <p className="muted">{msg}</p>}
      </div>
    </div>
  );
}

