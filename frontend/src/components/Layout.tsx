import { Outlet } from "react-router";
import NavBar from "./NavBar";
import { useEffect, useState, useRef } from "react";
import type { Conversation, LiveEvent } from "../types";

export default function Layout() {
  const [conversations, setConversations] = useState<Conversation[] | null>(
    null,
  );
  const [refresh, setRefresh] = useState(0);
  const listeners = useRef(new Set<(event: LiveEvent) => void>());
  const socket = useRef<WebSocket | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      return;
    }
    fetch("/api/conversations", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) {
          return [];
        }
        return res.json();
      })
      .then((data: Conversation[]) => {
        setConversations(data);
      });
  }, [refresh]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      return;
    }

    let ws: WebSocket;
    let stopped = false;
    let retryTimer: number | undefined;

    function connect() {
      ws = new WebSocket(`ws://${window.location.host}/api/ws?token=${token}`);
      socket.current = ws;

      ws.onopen = () => {
        setRefresh((n) => n + 1);
      };

      ws.onmessage = (event) => {
        const data: LiveEvent = JSON.parse(event.data);
        listeners.current.forEach((listener) => listener(data));
        if (data.type !== "typing") {
          setRefresh((n) => n + 1);
        }
      };

      ws.onclose = () => {
        if (stopped) {
          return;
        }
        retryTimer = window.setTimeout(connect, 2000);
      };
    }

    connect();

    return () => {
      stopped = true;
      clearTimeout(retryTimer);
      ws.close();
    };
  }, []);

  function subscribe(listener: (event: LiveEvent) => void) {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }

  function sendTyping(conversationId: string) {
    const ws = socket.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({ type: "typing", conversationId: conversationId }),
      );
    }
  }

  let unreadCount = 0;
  if (conversations) {
    unreadCount = conversations.filter((c) => c.unread).length;
  }

  return (
    <>
      <NavBar unreadCount={unreadCount} />
      <Outlet context={{ conversations, subscribe, sendTyping }} />
    </>
  );
}
