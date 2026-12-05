import { useEffect } from "react";
import { useNavigate, Outlet, useParams, useOutletContext } from "react-router";
import type { LayoutContext } from "../types";
import LoadingDots from "../components/LoadingDots";
import InboxList from "../components/InboxList";

export default function InboxPage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { conversations, subscribe, sendTyping } =
    useOutletContext<LayoutContext>();

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
    }
  }, [navigate]);

  if (conversations === null) {
    return (
      <main>
        <LoadingDots />
      </main>
    );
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
