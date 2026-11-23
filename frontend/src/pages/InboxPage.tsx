import { useEffect, useState } from "react";
import { useNavigate, Outlet } from "react-router";
import type { Conversation } from "../types";
import LoadingDots from "../components/LoadingDots";
import InboxList from "../components/InboxList";

export default function InboxPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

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
  }, [navigate]);

  if (loading) {
    return (
      <main>
        <LoadingDots />
      </main>
    );
  }

  return (
    <main className="messages-layout">
      <aside className="messages-sidebar">
        <h1>Messages</h1>

        {conversations.length === 0 && (
          <p className="feed-message">No messages yet.</p>
        )}

        <InboxList conversations={conversations} />
      </aside>

      <section className="messages-chat">
        <Outlet />
      </section>
    </main>
  );
}
