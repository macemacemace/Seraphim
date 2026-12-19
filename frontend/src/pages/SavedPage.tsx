import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Listing } from "../types";
import { authFetch } from "../authFetch";
import ListingCard from "../components/ListingCard";
import LoadingDots from "../components/LoadingDots";
import ErrorMessage from "../components/ErrorMessage";

export default function SavedPage() {
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    authFetch("/api/me/saved")
      .then((res) => {
        if (res.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("refreshToken");
          navigate("/login");
          return null;
        }
        if (!res.ok) {
          throw new Error("bad response");
        }
        return res.json();
      })
      .then((data) => {
        if (data) {
          setListings(data);
        }
      })
      .catch(() => {
        setError("Couldn't load your saved listings. Try again.");
      });
  }, [navigate]);

  if (error !== "") {
    return (
      <main>
        <ErrorMessage message={error} />
        <div className="error-actions">
          <Link to="/" className="home-button">
            Go back home
          </Link>
        </div>
      </main>
    );
  }

  if (listings === null) {
    return (
      <main>
        <LoadingDots />
      </main>
    );
  }

  return (
    <main>
      <h1>Saved</h1>
      {listings.length === 0 && (
        <p>
          You haven't saved anything yet. <Link to="/">Browse listings</Link>
        </p>
      )}
      <div className="feed-grid">
        {listings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>
    </main>
  );
}
