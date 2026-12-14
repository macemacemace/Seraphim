import { Link } from "react-router";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <nav aria-label="Footer">
        <Link to="/about">About</Link>
        <Link to="/terms">Terms</Link>
        <Link to="/privacy">Privacy</Link>
      </nav>
      <p>© {year} Martin Jakovoski</p>
    </footer>
  );
}
