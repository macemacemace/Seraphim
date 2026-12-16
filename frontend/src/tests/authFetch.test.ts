import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { authFetch } from "../authFetch";

function fakeFetch(url: string, options: RequestInit = {}) {
  if (url === "/api/auth/refresh") {
    return Promise.resolve(
      Response.json({ token: "new-access", refreshToken: "new-refresh" }),
    );
  }

  const auth = new Headers(options.headers).get("Authorization");
  if (auth === "Bearer new-access") {
    return Promise.resolve(new Response("ok", { status: 200 }));
  }
  return Promise.resolve(new Response("expired", { status: 401 }));
}

describe("authFetch", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.setItem("token", "old-access");
    localStorage.setItem("refreshToken", "old-refresh");
    fetchMock = vi.fn(fakeFetch);
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("refreshes the token after a 401 and retries the request", async () => {
    const res = await authFetch("/api/me");

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(localStorage.getItem("token")).toBe("new-access");
  });

  it("refreshes only once when several requests fail at the same time", async () => {
    await Promise.all([
      authFetch("/api/me"),
      authFetch("/api/conversations"),
      authFetch("/api/me/saved"),
    ]);

    const refreshCalls = fetchMock.mock.calls.filter(
      (call) => call[0] === "/api/auth/refresh",
    );
    expect(refreshCalls.length).toBe(1);
  });

  it("gives back the 401 when the refresh token is gone", async () => {
    localStorage.removeItem("refreshToken");

    const res = await authFetch("/api/me");

    expect(res.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
