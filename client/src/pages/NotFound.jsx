import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="container">
      <div className="card stack">
        <h1>404</h1>
        <p className="muted">That page doesn’t exist.</p>
        <div>
          <Link to="/">
            <button className="btn btn-primary">Go home</button>
          </Link>
        </div>
      </div>
    </div>
  );
}

