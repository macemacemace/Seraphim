import { useEffect, useRef, useState } from "react";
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
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef(0);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const [password, setPassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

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

  function startHold() {
    setHolding(true);
    holdTimer.current = window.setTimeout(() => {
      setHolding(false);
      deleteDialog.current?.showModal();
    }, 1200);
  }

  function cancelHold() {
    setHolding(false);
    window.clearTimeout(holdTimer.current);
  }

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    setDeleteError("");
    setDeleting(true);

    try {
      const res = await authFetch("/api/me", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (res.status === 403) {
        setDeleteError("Wrong password.");
        setDeleting(false);
        return;
      }
      if (!res.ok) {
        throw new Error("bad response");
      }

      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
      window.location.href = "/";
    } catch {
      setDeleteError("Couldn't delete your account. Try again.");
      setDeleting(false);
    }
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

  let holdClass = "delete-button hold-button";
  if (holding) {
    holdClass = "delete-button hold-button holding";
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
      <section className="delete-account">
        <button
          type="button"
          className={holdClass}
          onPointerDown={startHold}
          onPointerUp={cancelHold}
          onPointerLeave={cancelHold}
          onPointerCancel={cancelHold}
          onClick={(e) => {
            if (e.detail === 0) {
              deleteDialog.current?.showModal();
            }
          }}
        >
          Hold to delete account
        </button>

        <dialog
          ref={deleteDialog}
          className="delete-dialog"
          aria-labelledby="delete-title"
          onClose={() => {
            setPassword("");
            setDeleteError("");
          }}
        >
          <form onSubmit={handleDelete}>
            <h2 id="delete-title">Delete your account?</h2>
            <p>
              This removes your listings, photos and messages. It cannot be
              undone.
            </p>
            <label>
              Your password
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {deleteError !== "" && <ErrorMessage message={deleteError} />}
            <div className="delete-actions">
              <button
                type="button"
                className="logout-button"
                onClick={() => deleteDialog.current?.close()}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="delete-button"
                disabled={deleting}
              >
                Delete
              </button>
            </div>
          </form>
        </dialog>
      </section>
    </main>
  );
}
