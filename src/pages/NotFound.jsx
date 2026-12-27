import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="container centered">
      <span className="big-number">404</span>
      <h1>Page not found</h1>
      <p>The page you're looking for doesn't exist.</p>
      <Link className="primary-btn" to="/">
        Back to dashboard
      </Link>
    </div>
  );
}
