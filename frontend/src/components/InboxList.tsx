import { NavLink } from "react-router";
import type { Conversation } from "../types";
import { timeAgo } from "../timeAgo";

type InboxListProps = {
  conversations: Conversation[];
};

export default function InboxList({ conversations }: InboxListProps) {
  return (
    <ul className="inbox-list">
      {conversations.map((conversation) => (
        <li key={conversation.id}>
          <NavLink to={`/messages/${conversation.id}`} className="inbox-row">
            <span className="inbox-name">{conversation.otherUserName}</span>
            <span className="inbox-listing">{conversation.listingTitle}</span>
            <span className="inbox-preview">{conversation.lastMessage}</span>
            <span className="inbox-time">
              {timeAgo(conversation.lastMessageAt)}
            </span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}
