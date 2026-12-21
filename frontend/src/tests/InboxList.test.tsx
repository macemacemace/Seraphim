import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import InboxList from "../components/InboxList";
import type { Conversation } from "../types";

function conversation(id: string): Conversation {
  return {
    id: id,
    listingId: "listing-1",
    listingTitle: "Calculus book",
    otherUserName: `User ${id}`,
    lastMessage: "Is it still available?",
    lastMessageAt: "2026-12-01T12:00:00Z",
    unread: true,
  };
}

describe("InboxList", () => {
  afterEach(cleanup);

  it("shows the unread dot, but not on the chat that is open", () => {
    render(
      <MemoryRouter initialEntries={["/messages/open"]}>
        <Routes>
          <Route
            path="/messages/:id"
            element={
              <InboxList
                conversations={[conversation("open"), conversation("other")]}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    const dots = screen.getAllByRole("img", { name: "Unread" });
    expect(dots.length).toBe(1);
    expect(dots[0].closest("a")?.getAttribute("href")).toBe("/messages/other");
  });
});
