async function refreshTokens(): Promise<boolean> {
  const refreshToken = localStorage.getItem("refreshToken");
  if (!refreshToken) {
    return false;
  }

  const res = await fetch("/api/auth/refresh", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: refreshToken }),
  });

  if (!res.ok) {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    return false;
  }

  const data = await res.json();
  localStorage.setItem("token", data.token);
  localStorage.setItem("refreshToken", data.refreshToken);
  return true;
}

let refreshing: Promise<boolean> | null = null;

function withToken(option: RequestInit): RequestInit {
  const headers = new Headers(option.headers);
  const token = localStorage.getItem("token");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return { ...option, headers: headers };
}

export async function authFetch(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const res = await fetch(url, withToken(options));
  if (res.status !== 401) {
    return res;
  }

  if (!refreshing) {
    refreshing = refreshTokens().finally(() => {
      refreshing = null;
    });
  }

  const ok = await refreshing;
  if (!ok) {
    return res;
  }

  return fetch(url, withToken(options));
}
