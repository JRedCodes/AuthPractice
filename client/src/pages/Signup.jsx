import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

function scorePassword(pw) {
  const p = pw || "";
  let score = 0;
  if (p.length >= 8) score += 1;
  if (p.length >= 12) score += 1;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score += 1;
  if (/\d/.test(p)) score += 1;
  if (/[^A-Za-z0-9]/.test(p)) score += 1;
  // Cap at 5
  return Math.min(score, 5);
}

function strengthLabel(score) {
  switch (score) {
    case 0:
    case 1:
      return "Weak";
    case 2:
      return "Fair";
    case 3:
      return "Good";
    case 4:
      return "Strong";
    case 5:
      return "Very strong";
    default:
      return "Weak";
  }
}

export default function Signup() {
  const { user, loading, signUpWithEmail } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [msg, setMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const pwScore = scorePassword(password);
  const pwLabel = strengthLabel(pwScore);
  const passwordsMatch = password === confirmPassword;
  const canSubmit =
    !submitting &&
    email.trim() &&
    password.length >= 6 &&
    confirmPassword.length >= 6 &&
    passwordsMatch;

  useEffect(() => {
    if (!loading && user) navigate("/post-auth", { replace: true });
  }, [loading, user, navigate]);

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    if (!passwordsMatch) {
      setMsg("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const data = await signUpWithEmail(email, password);

      // If email confirmations are ON, Supabase may not create a session immediately.
      if (data?.session) {
        navigate("/post-auth", { replace: true });
      } else {
        setMsg("Signup successful. Check your email to confirm, then log in.");
      }
    } catch (err) {
      setMsg(err?.message || String(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <div className="card stack">
        <div className="stack" style={{ gap: 6 }}>
          <h1>Sign up</h1>
          <p className="muted">Create an account with email and password.</p>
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

          <label className="label">
            Password
            <div className="row" style={{ alignItems: "stretch" }}>
              <input
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={6}
                required
              />
              <button
                type="button"
                className="btn"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <div className="stack" style={{ gap: 6 }}>
              <div
                aria-hidden="true"
                style={{
                  height: 8,
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.10)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${(pwScore / 5) * 100}%`,
                    background:
                      pwScore >= 4
                        ? "rgba(45,212,191,0.9)"
                        : pwScore >= 3
                          ? "rgba(124,92,255,0.95)"
                          : pwScore >= 2
                            ? "rgba(251,191,36,0.85)"
                            : "rgba(239,68,68,0.85)",
                    transition: "width 150ms ease",
                  }}
                />
              </div>
              <p className="muted2">
                Strength: <b>{pwLabel}</b> (use 12+ chars, numbers, and symbols)
              </p>
            </div>
          </label>

          <label className="label">
            Confirm password
            <input
              className="input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={6}
              required
            />
            {confirmPassword.length > 0 && !passwordsMatch && (
              <p className="muted2">Passwords do not match.</p>
            )}
          </label>

          <button className="btn btn-primary" type="submit" disabled={!canSubmit}>
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="muted">
          Already have an account? <Link to="/login">Log in</Link>
        </p>

        {msg && <p className="muted">{msg}</p>}
      </div>
    </div>
  );
}

