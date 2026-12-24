import { useEffect, useState } from "react";
import { Link } from "react-router";
import { authFetch } from "../authFetch";
import AccessDenied from "../components/AccessDenied";
import ErrorMessage from "../components/ErrorMessage";
import LoadingDots from "../components/LoadingDots";

type ReportedListing = {
  id: string;
  title: string;
  sellerName: string;
  reportCount: number;
  reasons: string[];
  details: string[];
};

export default function AdminPage() {
  const [listings, setListings] = useState<ReportedListing[] | null>(null);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    authFetch("/api/admin/reports")
      .then((res) => {
        if (res.status === 401 || res.status === 403) {
          setDenied(true);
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
        setError("Couldn't load the reports. Try again.");
      });
  }, []);
  function sendDelete(url: string, listingId: string) {
    setActionError("");

    authFetch(url, { method: "DELETE" })
      .then((res) => {
        if (!res.ok) {
          throw new Error("bad response");
        }
        setListings((current) => {
          if (current === null) {
            return null;
          }
          return current.filter((listing) => listing.id !== listingId);
        });
      })
      .catch(() => {
        setActionError("That didn't work. Try again.");
      });
  }

  function dismissReports(listing: ReportedListing) {
    sendDelete(`/api/admin/listings/${listing.id}/reports`, listing.id);
  }

  function removeListing(listing: ReportedListing) {
    const sure = window.confirm(
      `Remove "${listing.title}"? This can't be undone.`,
    );
    if (!sure) {
      return;
    }
    sendDelete(`/api/admin/listings/${listing.id}`, listing.id);
  }

  if (denied) {
    return <AccessDenied />;
  }

  if (error !== "") {
    return (
      <main>
        <ErrorMessage message={error} />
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
      <h1>Reported listings</h1>
      {actionError !== "" && <ErrorMessage message={actionError} />}
      {listings.length === 0 && <p>No reports. All good.</p>}
      {listings.map((listing) => (
        <section key={listing.id} className="report-card">
          <h2>
            <Link to={`/listings/${listing.id}`}>{listing.title}</Link>
          </h2>
          <p>
            By {listing.sellerName}, reports: {listing.reportCount}
          </p>
          <p>{listing.reasons.join(", ")}</p>
          {listing.details.length > 0 && (
            <ul>
              {listing.details.map((detail, index) => (
                <li key={index}>{detail}</li>
              ))}
            </ul>
          )}
          <div className="report-card-actions">
            <button
              type="button"
              className="delete-button"
              onClick={() => removeListing(listing)}
            >
              Remove listing
            </button>
            <button
              type="button"
              className="logout-button"
              onClick={() => dismissReports(listing)}
            >
              Dismiss
            </button>
          </div>
        </section>
      ))}
    </main>
  );
}
