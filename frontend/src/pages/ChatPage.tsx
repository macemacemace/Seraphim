import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams, useOutletContext } from "react-router";
import type { Message, ConversationDetails, LiveContext } from "../types";
import LoadingDots from "../components/LoadingDots";
import { useCurrentUser } from "../useCurrentUser";
import ErrorMessage from "../components/ErrorMessage";
import { Link } from "react-router";

export default function ChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [details, setDetails] = useState<ConversationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const user = useCurrentUser();
  const [otherTyping, setOtherTyping] = useState(false);
  const [sendError, setSendError] = useState("");

  const lastTypingSent = useRef(0);
  const { subscribe, sendTyping } = useOutletContext<LiveContext>();
  const typingTimer = useRef<number | undefined>(undefined);
  const [error, setError] = useState("");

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
          throw new Error("bad response");
        }
        return res.json();
      })
      .then((data: Message[]) => {
        setMessages(data);
        setLoading(false);
      })
      .catch(() => {
        setError(
          "Couldn't load this chat. Check your connection and try again.",
        );
        setLoading(false);
      });

    fetch(`/api/conversations/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error("bad response");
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
    return subscribe((data) => {
      if (data.type === "read") {
        if (data.conversationId !== id) {
          return;
        }
        setDetails((current) => {
          if (!current) {
            return current;
          }
          if (data.readerId === current.buyerId) {
            return { ...current, buyerLastReadAt: data.readAt };
          }
          return { ...current, sellerLastReadAt: data.readAt };
        });
        return;
      }

      if (data.type === "typing") {
        if (data.conversationId !== id) {
          return;
        }
        setOtherTyping(true);
        clearTimeout(typingTimer.current);
        typingTimer.current = window.setTimeout(() => {
          setOtherTyping(false);
        }, 3000);
        return;
      }

      if (data.type !== "message" || data.message.conversationId !== id) {
        return;
      }
      setOtherTyping(false);

      setMessages((current) => {
        const alreadyThere = current.some((m) => m.id === data.message.id);
        if (alreadyThere) {
          return current;
        }
        return [...current, data.message];
      });

      fetch(`/api/conversations/${id}/read`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
    });
  }, [subscribe, id]);
  function handleTyping(value: string) {
    setText(value);

    const now = Date.now();
    if (id && now - lastTypingSent.current > 2000) {
      sendTyping(id);
      lastTypingSent.current = now;
    }
  }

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
          throw new Error("bad response");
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
          setSendError("");
        }
      })
      .catch(() => {
        setSendError("Message not sent. Try again.");
      });
  }

  if (loading) {
    return (
      <main>
        <LoadingDots />
      </main>
    );
  }
  if (error !== "") {
    return (
      <main>
        <ErrorMessage message={error} />
      </main>
    );
  }

  let otherName = "";
  let otherReadAt: string | null = null;
  if (details && user) {
    if (user.id === details.buyerId) {
      otherName = details.sellerName;
      otherReadAt = details.sellerLastReadAt;
    } else {
      otherName = details.buyerName;
      otherReadAt = details.buyerLastReadAt;
    }
  }

  let lastMine: Message | null = null;
  for (const message of messages) {
    if (user && message.senderId === user.id) {
      lastMine = message;
    }
  }

  let seenId = "";
  if (lastMine && otherReadAt) {
    if (new Date(otherReadAt) >= new Date(lastMine.createdAt)) {
      seenId = lastMine.id;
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
              {message.id === seenId && (
                <span className="seen-label">Seen</span>
              )}
            </div>
          );
        })}
      </div>
      {otherTyping && <p className="typing-label">{otherName} is typing...</p>}
      {sendError !== "" && <ErrorMessage message={sendError} />}
      <form className="chat-form" onSubmit={handleSend}>
        <input
          type="text"
          placeholder="Write a message"
          aria-label="Message"
          value={text}
          onChange={(e) => handleTyping(e.target.value)}
        />
        <button type="submit">Send</button>
      </form>
    </main>
  );
}
