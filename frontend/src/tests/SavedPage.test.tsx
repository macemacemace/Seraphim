import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import SavedPage from "../pages/SavedPage";

describe("SavedPage", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("shows an error with a way home when the server fails", async () => {
    localStorage.setItem("token", "access");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 500 })),
    );

    render(
      <MemoryRouter>
        <SavedPage />
      </MemoryRouter>,
    );

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Couldn't load your saved listings");
    expect(
      screen.getByRole("link", { name: "Go back home" }).getAttribute("href"),
    ).toBe("/");
  });
});
