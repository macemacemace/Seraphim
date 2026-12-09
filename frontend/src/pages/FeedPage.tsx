import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import type { Listing } from "../types";
import ListingCard from "../components/ListingCard";
import LoadingDots from "../components/LoadingDots";
import ErrorMessage from "../components/ErrorMessage";
import { authFetch } from "../authFetch";

export default function FeedPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get("q") || "";
  const type = searchParams.get("type") || "";

  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");

  const query = searchParams.toString();

  const sort = searchParams.get("sort") || "";

  useEffect(() => {
    function load(url: string) {
      authFetch(url)
        .then((res) => {
          if (!res.ok) {
            throw new Error("bad response");
          }
          return res.json();
        })
        .then((data: Listing[]) => {
          setListings(data);
          setError("");
          setLoading(false);
        })
        .catch(() => {
          setListings([]);
          setError(
            "Couldn't load listings. Check your connection and try again.",
          );
          setLoading(false);
        });
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        load(
          `/api/listings?${query}&lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`,
        );
      },
      () => {
        load(`/api/listings?${query}`);
      },
    );
  }, [query]);

  function changeType(value: string) {
    const next = new URLSearchParams(searchParams);

    if (value === "") {
      next.delete("type");
    } else {
      next.set("type", value);
    }
    setSearchParams(next);
  }

  function typeClass(value: string) {
    if (value === type) {
      return "filter-option selected";
    }
    return "filter-option";
  }

  function changeSort(value: string) {
    const next = new URLSearchParams(searchParams);

    if (value === "") {
      next.delete("sort");
    } else {
      next.set("sort", value);
    }

    setSearchParams(next);
  }

  function handlePrice(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const next = new URLSearchParams(searchParams);

    if (minPrice === "") {
      next.delete("minPrice");
    } else {
      next.set("minPrice", minPrice);
    }

    if (maxPrice === "") {
      next.delete("maxPrice");
    } else {
      next.set("maxPrice", maxPrice);
    }

    setSearchParams(next);
  }

  return (
    <main>
      <h1 className="visually-hidden">Listings</h1>

      <div className="filters-sorts">
        <div className="filter-row">
          <button
            type="button"
            className={typeClass("")}
            onClick={() => changeType("")}
          >
            All
          </button>
          <button
            type="button"
            className={typeClass("ITEM")}
            onClick={() => changeType("ITEM")}
          >
            Item
          </button>
          <button
            type="button"
            className={typeClass("SERVICE")}
            onClick={() => changeType("SERVICE")}
          >
            Service
          </button>
        </div>

        <form id="price-form" className="price-filter" onSubmit={handlePrice}>
          <input
            type="number"
            min="0"
            placeholder="Min price"
            aria-label="Minimum price"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
          />

          <input
            type="number"
            min="0"
            placeholder="Max price"
            aria-label="Maximum price"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </form>

        <select
          aria-label="Sort listings"
          value={sort}
          onChange={(e) => changeSort(e.target.value)}
        >
          <option value="">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="price_desc">Price: high to low</option>
          <option value="price_asc">Price: low to high</option>
        </select>

        <button className="apply-button" type="submit" form="price-form">
          Apply
        </button>
      </div>
      {loading && <LoadingDots message="Finding listings near you..." />}
      {error !== "" && <ErrorMessage message={error} />}
      {!loading && error === "" && listings.length === 0 && q === "" && (
        <p className="feed-message">
          No listings nearby yet. Be the first to sell something!
        </p>
      )}

      {!loading && error === "" && listings.length === 0 && q !== "" && (
        <p className="feed-message">No listings match "{q}"</p>
      )}
      <div className="feed-grid">
        {listings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>
    </main>
  );
}
