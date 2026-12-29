import { ChatConversation, ChatMessage } from "../types";
import { MOCK_CONVERSATIONS, MOCK_MESSAGES } from "../constants/mockData";
import { apiClient } from "./client";
import { USE_MOCKS } from "../config";
import { useAuthStore } from "../stores/useAuthStore";

const delay = (ms = 300) => new Promise<void>((res) => setTimeout(res, ms));

const mockChatApi = {
  getConversations: async (): Promise<ChatConversation[]> => {
    await delay();
    const userId = useAuthStore.getState().user?.id;
    return MOCK_CONVERSATIONS.filter(
      (c) => !userId || c.participants.some((p) => p.id === userId),
    ).sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  },

  getMessages: async (conversationId: string): Promise<ChatMessage[]> => {
    await delay();
    return MOCK_MESSAGES[conversationId] || [];
  },

  sendMessage: async (
    conversationId: string,
    text: string,
  ): Promise<ChatMessage> => {
    await delay(200);
    const senderId = useAuthStore.getState().user?.id;
    if (!senderId) throw new Error("Not authenticated");
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      conversationId,
      senderId,
      text,
      timestamp: new Date().toISOString(),
      status: "sent",
    };
    if (!MOCK_MESSAGES[conversationId]) {
      MOCK_MESSAGES[conversationId] = [];
    }
    MOCK_MESSAGES[conversationId].push(newMsg);

    const conv = MOCK_CONVERSATIONS.find((c) => c.id === conversationId);
    if (conv) {
      conv.lastMessage = { text, timestamp: newMsg.timestamp, senderId };
      conv.updatedAt = newMsg.timestamp;
    }
    return newMsg;
  },

  /** Find or create the conversation between the current user and another user for a listing. */
  findOrCreateConversation: async (
    listingId: string,
    otherUser: { id: string; name: string },
  ): Promise<{ id: string }> => {
    await delay(200);
    const me = useAuthStore.getState().user;
    if (!me) throw new Error("Not authenticated");
    const existing = MOCK_CONVERSATIONS.find(
      (c) =>
        c.listingId === listingId &&
        c.participants.some((p) => p.id === me.id) &&
        c.participants.some((p) => p.id === otherUser.id),
    );
    if (existing) return { id: existing.id };
    const now = new Date().toISOString();
    const conv: ChatConversation = {
      id: `conv-${Date.now()}`,
      participants: [
        { id: me.id, name: me.name, role: me.role, isOnline: true },
        { id: otherUser.id, name: otherUser.name, role: me.role === "farmer" ? "buyer" : "farmer", isOnline: false },
      ],
      lastMessage: null,
      unreadCount: 0,
      listingId,
      updatedAt: now,
    };
    MOCK_CONVERSATIONS.unshift(conv);
    return { id: conv.id };
  },
};

const realChatApi: typeof mockChatApi = {
  getConversations: async () => {
    const { data } = await apiClient.get<ChatConversation[]>("/chat/conversations");
    return data;
  },
  getMessages: async (conversationId: string) => {
    const { data } = await apiClient.get<ChatMessage[]>(
      `/chat/conversations/${conversationId}/messages`,
    );
    return data;
  },
  sendMessage: async (conversationId: string, text: string) => {
    const { data } = await apiClient.post<ChatMessage>("/chat/messages", {
      conversationId,
      text,
    });
    return data;
  },
  findOrCreateConversation: async (listingId, otherUser) => {
    // Backend returns the existing conversation or creates one.
    const { data } = await apiClient.post<{ id: string }>("/chat/conversations", {
      listingId,
      otherUserId: otherUser.id,
    });
    return data;
  },
};

export const chatApi = USE_MOCKS ? mockChatApi : realChatApi;
