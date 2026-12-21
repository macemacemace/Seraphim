import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import ListingCard from "../components/ListingCard";
import type { Listing } from "../types";

const listing: Listing = {
  id: "abc",
  title: "Calculus book",
  price: 500,
  sellerId: "seller-1",
  type: "ITEM",
  description: "Like new",
  lat: 42,
  lng: 21.4,
  createdAt: "2026-12-01T12:00:00Z",
  status: "ACTIVE",
};

function renderCard(card: Listing) {
  render(
    <MemoryRouter>
      <ListingCard listing={card} />
    </MemoryRouter>,
  );
}

describe("ListingCard", () => {
  afterEach(cleanup);

  it("shows the price and links to the listing", () => {
    renderCard(listing);

    expect(screen.getByText("500 den")).toBeTruthy();
    expect(screen.getByRole("link").getAttribute("href")).toBe("/listings/abc");
    expect(screen.queryByText("Sold")).toBeNull();
  });

  it("shows Free for price 0 and a badge when sold", () => {
    renderCard({ ...listing, price: 0, status: "SOLD" });

    expect(screen.getByText("Free")).toBeTruthy();
    expect(screen.getByText("Sold")).toBeTruthy();
  });
});
