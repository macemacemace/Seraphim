import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import LoginPage from "../pages/LoginPage";

function logInWith(response: Response) {
  const fetchMock = vi.fn(async () => response);
  vi.stubGlobal("fetch", fetchMock);

  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<p>Feed page</p>} />
      </Routes>
    </MemoryRouter>,
  );

  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "ana@example.test" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "test-password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Log in" }));

  return fetchMock;
}

describe("LoginPage", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("saves both tokens and goes to the feed", async () => {
    const fetchMock = logInWith(
      Response.json({ token: "access", refreshToken: "refresh" }),
    );

    expect(await screen.findByText("Feed page")).toBeTruthy();
    expect(localStorage.getItem("token")).toBe("access");
    expect(localStorage.getItem("refreshToken")).toBe("refresh");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/login",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          email: "ana@example.test",
          password: "test-password",
        }),
      }),
    );
  });

  it("shows the server's error and saves nothing", async () => {
    logInWith(
      Response.json({ error: "invalid email or password" }, { status: 401 }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("invalid email or password");
    expect(localStorage.getItem("token")).toBeNull();
  });
});
