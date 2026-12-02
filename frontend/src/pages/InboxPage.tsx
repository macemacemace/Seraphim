import { useEffect, useState, useRef } from "react";
import { useNavigate, Outlet, useParams } from "react-router";
import type { Conversation, LiveEvent } from "../types";
import LoadingDots from "../components/LoadingDots";
import InboxList from "../components/InboxList";

export default function InboxPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { id } = useParams();
  const [refresh, setRefresh] = useState(0);
  const listeners = useRef(new Set<(event: LiveEvent) => void>());
  const socket = useRef<WebSocket | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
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
        setLoading(false);
      });
  }, [navigate, refresh]);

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
        setRefresh((n) => n + 1);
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

  if (loading) {
    return (
      <main>
        <LoadingDots />
      </main>
    );
  }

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

  let layoutClass = "messages-layout";
  if (id) {
    layoutClass = "messages-layout chat-open";
  }

  return (
    <main className={layoutClass}>
      <aside className="messages-sidebar">
        <h1>Messages</h1>

        {conversations.length === 0 && (
          <p className="feed-message">No messages yet.</p>
        )}

        <InboxList conversations={conversations} />
      </aside>

      <section className="messages-chat">
        <Outlet context={{ subscribe, sendTyping }} />
      </section>
    </main>
  );
}
