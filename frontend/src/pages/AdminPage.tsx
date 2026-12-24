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
};

export default function AdminPage() {
  const [listings, setListings] = useState<ReportedListing[] | null>(null);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState("");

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
      {listings.length === 0 && <p>No reports. All good.</p>}
      {listings.map((listing) => (
        <section key={listing.id} className="report-card">
          <h2>
            <Link to={`/listings/${listing.id}`}>{listing.title}</Link>
          </h2>
          <p>
            By {listing.sellerName}, reports: {listing.reportCount}
          </p>
        </section>
      ))}
    </main>
  );
}
