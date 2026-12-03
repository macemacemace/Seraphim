import { useState } from "react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router";

import { useCurrentUser } from "../useCurrentUser";

export default function NavBar() {
  const user = useCurrentUser();

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [text, setText] = useState(searchParams.get("q") || "");

  function handleSearch(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    let next = new URLSearchParams();
    if (location.pathname === "/") {
      next = new URLSearchParams(searchParams);
    }

    const trimmed = text.trim();
    if (trimmed === "") {
      next.delete("q");
    } else {
      next.set("q", trimmed);
    }

    navigate(`/?${next.toString()}`);
  }

  return (
    <header className="nav-bar">
      <nav className="nav-inner" aria-label="Main">
        <Link to="/" className="nav-logo">
          Seraphim
        </Link>

        <form className="nav-search" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search listings"
            aria-label="Search listings"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </form>

        <div className="nav-links">
          <NavLink to="/messages" className="nav-link">
            Messages
          </NavLink>

          <Link to="/sell" className="sell-button">
            Sell
          </Link>

          {!user && (
            <Link to="/login" className="login-link">
              Login
            </Link>
          )}

          {user && (
            <Link to="/me" className="avatar" aria-label="My profile">
              {user.name[0].toUpperCase()}
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
