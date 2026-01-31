import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

export default function Login() {
  const { user, loading, signInWithGoogle, signInWithEmail, signOut } = useAuth();
  const navigate = useNavigate();
  const [msg, setMsg] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (!loading && user) navigate("/post-auth", { replace: true });
  }, [loading, user, navigate]);

  async function handleGoogle() {
    setMsg("");
    try {
      await signInWithGoogle();
      // Redirect happens offsite; AuthCallback will finish.
    } catch (e) {
      setMsg(e?.message || String(e));
    }
  }

  async function handleSignOut() {
    setMsg("");
    try {
      await signOut();
    } catch (e) {
      setMsg(e?.message || String(e));
    }
  }

  async function handleEmailPassword(e) {
    e.preventDefault();
    setMsg("");
    try {
      await signInWithEmail(email, password);
      navigate("/post-auth", { replace: true });
    } catch (e2) {
      setMsg(e2?.message || String(e2));
    }
  }

  return (
    <div className="container">
      <div className="card stack">
        <div className="stack" style={{ gap: 6 }}>
          <h1>Login</h1>
          <p className="muted">Choose a sign-in method.</p>
        </div>

        {loading ? (
          <p className="muted">Loading...</p>
        ) : user ? (
          <>
            <p>
              Already signed in as <b>{user.email}</b>
            </p>
            <button className="btn" onClick={handleSignOut}>
              Logout
            </button>
          </>
        ) : (
          <>
            <button className="btn btn-primary" onClick={handleGoogle}>
              Continue with Google
            </button>

            <hr />

            <form onSubmit={handleEmailPassword} className="stack" style={{ maxWidth: 480 }}>
              <h2>Or use email</h2>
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
                <input
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <button className="btn" type="submit">
                Log in
              </button>
            </form>

            <div className="stack" style={{ gap: 6 }}>
              <p className="muted">
                Don’t have an account? <Link to="/signup">Sign up</Link>
              </p>
              <p className="muted">
                <Link to="/forgot-password">Forgot password?</Link>
              </p>
            </div>
          </>
        )}

        {msg && <p className="muted" style={{ marginTop: 4 }}>{msg}</p>}
      </div>
    </div>
  );
}

