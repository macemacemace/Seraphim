import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import type { Message, ConversationDetails } from "../types";
import LoadingDots from "../components/LoadingDots";
import { useCurrentUser } from "../useCurrentUser";
import { Link } from "react-router";

export default function ChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [details, setDetails] = useState<ConversationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const user = useCurrentUser();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    fetch(`/api/conversations/${id}/messages`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) {
          return [];
        }
        return res.json();
      })
      .then((data: Message[]) => {
        setMessages(data);
        setLoading(false);
      });

    fetch(`/api/conversations/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) {
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) {
          setDetails(data);
        }
      });
    fetch(`/api/conversations/${id}/read`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  }, [id, navigate]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      return;
    }

    const ws = new WebSocket(
      `ws://${window.location.host}/api/ws?token=${token}`,
    );

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type !== "message" || data.message.conversationId !== id) {
        return;
      }

      setMessages((current) => {
        const alreadyThere = current.some((m) => m.id === data.message.id);
        if (alreadyThere) {
          return current;
        }
        return [...current, data.message];
      });
    };

    return () => {
      ws.close();
    };
  }, [id]);

  function handleSend(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const body = text.trim();
    if (body === "") {
      return;
    }

    fetch(`/api/conversations/${id}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ body: body }),
    })
      .then((res) => {
        if (!res.ok) {
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) {
          setMessages((current) => {
            const alreadyThere = current.some((m) => m.id === data.id);
            if (alreadyThere) {
              return current;
            }
            return [...current, data];
          });
          setText("");
        }
      });
  }

  if (loading) {
    return (
      <main>
        <LoadingDots />
      </main>
    );
  }

  let otherName = "";
  if (details && user) {
    if (user.id === details.buyerId) {
      otherName = details.sellerName;
    } else {
      otherName = details.buyerName;
    }
  }

  return (
    <main className="chat-page">
      {details && (
        <header className="chat-header">
          <Link to="/messages" className="back-link chat-back">
            ← Chats
          </Link>
          <h1>{otherName}</h1>
          <Link
            to={`/listings/${details.listingId}`}
            className="chat-listing-link"
          >
            {details.listingTitle}
          </Link>
        </header>
      )}
      <div className="chat-messages">
        {messages.map((message) => {
          let bubbleClass = "bubble theirs";
          if (user && message.senderId === user.id) {
            bubbleClass = "bubble mine";
          }
          let senderName = "";
          if (details) {
            if (message.senderId === details.buyerId) {
              senderName = details.buyerName;
            } else {
              senderName = details.sellerName;
            }
          }
          let rowClass = "message-row theirs";
          if (user && message.senderId === user.id) {
            rowClass = "message-row mine";
          }

          return (
            <div key={message.id} className={rowClass}>
              <span className="bubble-name">{senderName}</span>
              <p className={bubbleClass}>{message.body}</p>
            </div>
          );
        })}
      </div>

      <form className="chat-form" onSubmit={handleSend}>
        <input
          type="text"
          placeholder="Write a message"
          aria-label="Message"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit">Send</button>
      </form>
    </main>
  );
}
