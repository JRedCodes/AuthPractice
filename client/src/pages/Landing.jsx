import { Link } from "react-router-dom";

export default function Landing() {
  return (
    <div className="container">
      <div className="card stack">
        <div className="stack" style={{ gap: 6 }}>
          <h1>Supa PERN Flow</h1>
          <p className="muted">A minimal auth → onboarding → notes flow.</p>
        </div>
      <Link to="/login">
          <button className="btn btn-primary">Continue</button>
      </Link>
        <p className="muted2">
          Tip: try Google OAuth or email/password, then create a note.
        </p>
      </div>
    </div>
  );
}

