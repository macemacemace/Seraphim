import { useEffect, useState } from "react";
import type { User } from "./types";
import { authFetch } from "./authFetch";

export function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      return;
    }

    authFetch("/api/me")
      .then((res) => {
        if (!res.ok) {
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) {
          setUser(data);
        }
      });
  }, []);

  return user;
}
