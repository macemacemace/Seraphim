import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import type { Listing, User } from "../types";
import ListingCard from "../components/ListingCard";
import LoadingDots from "../components/LoadingDots";
import ErrorMessage from "../components/ErrorMessage";
import { authFetch } from "../authFetch";

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [listingsError, setListingsError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    authFetch("/api/me")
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
          setUser(data);
        }
      })
      .catch(() => {
        setError(
          "Couldn't load your profile. Check your connection and try again.",
        );
      });

    authFetch("/api/me/listings")
      .then((res) => {
        if (!res.ok) {
          throw new Error("bad response");
        }
        return res.json();
      })
      .then((data: Listing[]) => setListings(data))
      .catch(() => {
        setListingsError("Couldn't load your listings. Try again.");
      });
  }, [navigate]);

  function handleLogout() {
    const refreshToken = localStorage.getItem("refreshToken");
    if (refreshToken) {
      fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: refreshToken }),
      });
    }

    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    window.location.href = "/";
  }
  if (error !== "") {
    return (
      <main>
        <ErrorMessage message={error} />
      </main>
    );
  }

  if (user === null) {
    return (
      <main>
        <LoadingDots />
      </main>
    );
  }

  return (
    <main>
      <section className="profile-page">
        <div className="avatar profile-avatar">
          {user.name[0].toUpperCase()}
        </div>
        <h1>{user.name}</h1>
        <p className="profile-email">{user.email}</p>

        <button type="button" className="logout-button" onClick={handleLogout}>
          Log out
        </button>
      </section>

      <h2 className="my-listings-title">My listings</h2>

      {listingsError !== "" && <ErrorMessage message={listingsError} />}
      {listings.length === 0 && listingsError === "" && (
        <p className="feed-message">You haven't posted anything yet.</p>
      )}

      <div className="feed-grid">
        {listings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>
    </main>
  );
}
