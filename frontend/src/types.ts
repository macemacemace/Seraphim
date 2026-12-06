export type Photo = {
  id: string;
  url: string;
  position: number;
};




export type Listing = {
  id: string;
  title: string;
  price: number;
  sellerId: string;
  type: string;
  description: string;
  lat: number;
  lng: number;
  photos?: Photo[];
  coverUrl?: string;
  createdAt: string;
  status?: string;
  sellerName?: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
}

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
};

export type ConversationDetails = {
  id: string;
  listingId: string;
  listingTitle: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  buyerLastReadAt: string | null;
  sellerLastReadAt: string | null;
};

export type Conversation = {
  id: string;
  listingId: string;
  listingTitle: string;
  otherUserName: string;
  lastMessage: string;
  lastMessageAt: string;
  unread: boolean;
};


export type LiveEvent =
  | { type: "message"; message: Message }
  | { type: "read"; conversationId: string; readerId: string; readAt: string }
   | { type: "typing"; conversationId: string; userId: string };

export type Subscribe = (listener: (event: LiveEvent) => void) => () => void
export type LiveContext = {
  subscribe: Subscribe;
  sendTyping: (ConversationId: string) => void;
}

export type LayoutContext = LiveContext & {
  conversations: Conversation[] | null;
    conversationsError: string;
};
