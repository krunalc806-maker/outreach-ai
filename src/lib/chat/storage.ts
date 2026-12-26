import { createClient } from "@/lib/supabase/server";
import type { ChatConversation, ChatMessage } from "@/types/chat";

function sortConversations(conversations: ChatConversation[]) {
  return [...conversations].sort(
    (left, right) =>
      Number(right.pinned) - Number(left.pinned) ||
      new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
  );
}

export async function listConversations(userId: string): Promise<ChatConversation[]> {
  if (!userId) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("chat_conversations")
      .select("id,title,created_at,updated_at,pinned")
      .eq("user_id", userId)
      .order("pinned", { ascending: false })
      .order("updated_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return [];
    }

    const conversationIds = data.map((item) => item.id as string);
    const { data: messagesData } = await supabase
      .from("chat_messages")
      .select("id,conversation_id,role,content,created_at,attachments,status,usage")
      .in("conversation_id", conversationIds);

    const messagesByConversation = new Map<string, ChatMessage[]>();
    for (const message of messagesData ?? []) {
      const conversationId = message.conversation_id as string;
      const existing = messagesByConversation.get(conversationId) ?? [];
      existing.push({
        id: (message.id as string) || `${conversationId}-${existing.length}`,
        role: message.role as ChatMessage["role"],
        content: message.content as string,
        createdAt: message.created_at as string,
        attachments: Array.isArray(message.attachments) ? (message.attachments as ChatMessage["attachments"]) : [],
        status: (message.status as ChatMessage["status"]) ?? "complete",
        usage: message.usage as ChatMessage["usage"],
      });
      messagesByConversation.set(conversationId, existing);
    }

    return sortConversations(
      data.map((item) => ({
        id: item.id as string,
        title: item.title as string,
        createdAt: item.created_at as string,
        updatedAt: item.updated_at as string,
        pinned: Boolean(item.pinned),
        messages: messagesByConversation.get(item.id as string) ?? [],
      }))
    );
  } catch {
    return [];
  }
}

export async function getConversationById(id: string, userId: string): Promise<ChatConversation | null> {
  if (!userId || !id) return null;
  const conversations = await listConversations(userId);
  return conversations.find((conversation) => conversation.id === id) ?? null;
}

export async function saveConversation(conversation: ChatConversation, userId: string): Promise<ChatConversation> {
  if (!userId) {
    throw new Error("Authenticated user ID is required to save conversation.");
  }

  const supabase = await createClient();
  const { error: convError } = await supabase.from("chat_conversations").upsert(
    {
      id: conversation.id,
      user_id: userId,
      title: conversation.title,
      created_at: conversation.createdAt,
      updated_at: conversation.updatedAt,
      pinned: conversation.pinned,
    },
    { onConflict: "id" }
  );

  if (convError) {
    throw new Error("Database unavailable while saving conversation.");
  }

  await supabase.from("chat_messages").delete().eq("conversation_id", conversation.id);
  if (conversation.messages.length > 0) {
    const { error: msgError } = await supabase.from("chat_messages").insert(
      conversation.messages.map((message) => ({
        id: message.id,
        conversation_id: conversation.id,
        role: message.role,
        content: message.content,
        created_at: message.createdAt,
        attachments: message.attachments ?? [],
        status: message.status ?? "complete",
        usage: message.usage ?? null,
      }))
    );
    if (msgError) {
      throw new Error("Database unavailable while saving chat messages.");
    }
  }

  return conversation;
}

export async function deleteConversation(id: string, userId: string): Promise<boolean> {
  if (!userId || !id) return false;

  const supabase = await createClient();
  const { data: owned } = await supabase
    .from("chat_conversations")
    .select("id")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (!owned) return false;

  await supabase.from("chat_messages").delete().eq("conversation_id", id);
  const { error } = await supabase
    .from("chat_conversations")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  return !error;
}

export async function searchConversations(query: string, userId: string): Promise<ChatConversation[]> {
  const conversations = await listConversations(userId);
  const term = query.trim().toLowerCase();
  if (!term) return conversations;
  return conversations.filter(
    (conversation) =>
      conversation.title.toLowerCase().includes(term) ||
      conversation.messages.some((message) => message.content.toLowerCase().includes(term))
  );
}
