import NavBar from "./NavBar";
import { useEffect, useState, useRef } from "react";
import type { Conversation, LiveEvent } from "../types";
import { Outlet, useNavigate } from "react-router";
import { authFetch } from "../authFetch";
import Footer from "./Footer";

export default function Layout() {
  const [conversations, setConversations] = useState<Conversation[] | null>(
    null,
  );
  const [refresh, setRefresh] = useState(0);
  const listeners = useRef(new Set<(event: LiveEvent) => void>());
  const socket = useRef<WebSocket | null>(null);
  const [conversationsError, setConversationsError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      return;
    }
    authFetch("/api/conversations")
      .then((res) => {
        if (res.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("refreshToken");
          navigate("/login");
          return null;
        }
        if (!res.ok) {
          throw new Error("bad response");
        }
        return res.json();
      })
      .then((data) => {
        if (data) {
          setConversations(data);
          setConversationsError("");
        }
      })
      .catch(() => {
        setConversationsError(
          "Couldn't load your messages. Check your connection and try again.",
        );
      });
  }, [refresh, navigate]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      return;
    }

    let ws: WebSocket;
    let stopped = false;
    let retryTimer: number | undefined;

    function connect() {
      const currentToken = localStorage.getItem("token");
      let protocol = "ws";
      if (window.location.protocol === "https:") {
        protocol = "wss";
      }
      ws = new WebSocket(
        `${protocol}://${window.location.host}/api/ws?token=${currentToken}`,
      );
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
    <div className="app-shell">
      <a href="#content" className="skip-link">
        Skip to content
      </a>
      <NavBar unreadCount={unreadCount} />
      <div className="app-content" id="content" tabIndex={-1}>
        <Outlet
          context={{ conversations, subscribe, sendTyping, conversationsError }}
        />
      </div>
      <Footer />
    </div>
  );
}
