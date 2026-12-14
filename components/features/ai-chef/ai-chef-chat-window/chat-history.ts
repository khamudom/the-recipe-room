import { supabase } from "@/lib/supabase";

export type Message = {
  sender: "user" | "ai";
  text: string;
};

export type Chat = {
  id: string;
  updatedAt: number;
  messages: Message[];
};

function prefix(owner: string) {
  return `chef-gusto:v1:${owner}:`;
}

// Store conversations independently so another tab saving a different chat
// cannot overwrite the entire history.
function localHistory(owner: string) {
  const chats: Chat[] = [];
  let failed = false;
  try {
    const namespace = prefix(owner);
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(namespace)) continue;
      try {
        const chat: Chat = JSON.parse(localStorage.getItem(key) ?? "null");
        if (
          typeof chat.id === "string" &&
          key === namespace + chat.id &&
          Number.isFinite(new Date(chat.updatedAt).getTime()) &&
          Array.isArray(chat.messages) &&
          chat.messages[0]?.sender === "user" &&
          chat.messages.every(
            (msg) =>
              (msg.sender === "user" || msg.sender === "ai") &&
              typeof msg.text === "string"
          )
        ) {
          chats.push(chat);
        } else {
          failed = true;
        }
      } catch {
        failed = true;
      }
    }
  } catch {
    failed = true;
  }
  chats.sort((a, b) => b.updatedAt - a.updatedAt);
  return { chats, failed };
}

export function saveGuestChat(chat: Chat) {
  localStorage.setItem(prefix("guest") + chat.id, JSON.stringify(chat));
}

function removeLocalChat(owner: string, id: string) {
  localStorage.removeItem(prefix(owner) + id);
}

export function summarize(chat: Chat) {
  return {
    id: chat.id,
    title: chat.messages[0].text.trim().slice(0, 100),
    updatedAt: chat.updatedAt,
  };
}
export type Summary = ReturnType<typeof summarize>;

export async function appendMessages(
  owner: string,
  chat: Chat,
  saved: number,
  importing = false
) {
  const { error } = await supabase.rpc("append_chef_messages", {
    p_user_id: owner,
    p_id: chat.id,
    p_expected: saved,
    p_messages: chat.messages.slice(saved),
    ...(importing && { p_imported_at: new Date(chat.updatedAt).toISOString() }),
  });
  if (error) throw error;
}

const pageSize = 100;
export async function readChat(owner: string, summary: Summary): Promise<Chat> {
  if (owner === "guest") {
    const chat = localHistory(owner).chats.find(
      (item) => item.id === summary.id
    );
    if (!chat) throw new Error("Chat unavailable");
    return chat;
  }

  const messages: Message[] = [];
  while (true) {
    const { data, error } = await supabase
      .from("chat_messages")
      .select("role, content")
      .eq("user_id", owner)
      .eq("session_id", summary.id)
      .order("position")
      .range(messages.length, messages.length + pageSize - 1);
    if (error) throw error;
    for (const row of data) {
      messages.push({
        sender: row.role === "assistant" ? "ai" : "user",
        text: row.content,
      });
    }
    if (data.length < pageSize) break;
  }
  if (!messages.length) throw new Error("Chat unavailable");
  return { id: summary.id, updatedAt: summary.updatedAt, messages };
}

export async function listChats(owner: string): Promise<Summary[]> {
  if (owner === "guest") return localHistory(owner).chats.map(summarize);
  const chats: Summary[] = [];
  while (true) {
    const { data, error } = await supabase
      .from("chat_sessions")
      .select("id,title,updated_at")
      .eq("user_id", owner)
      .order("updated_at", { ascending: false })
      .order("id")
      .range(chats.length, chats.length + pageSize - 1);
    if (error) throw error;
    for (const row of data) {
      chats.push({
        id: row.id,
        title: row.title,
        updatedAt: Date.parse(row.updated_at),
      });
    }
    if (data.length < pageSize) return chats;
  }
}

export async function loadHistory(owner: string) {
  const local = localHistory(owner);
  if (owner === "guest")
    return { chats: local.chats.map(summarize), failed: local.failed };
  let failed = local.failed;
  for (const chat of local.chats) {
    try {
      try {
        await appendMessages(owner, chat, 0, true);
      } catch (error) {
        // A second tab or an interrupted import may have saved it already.
        if ((error as { code?: string }).code !== "23505") throw error;
        const existing = await readChat(owner, summarize(chat));
        if (
          !chat.messages.every(
            (msg, i) =>
              msg.sender === existing.messages[i]?.sender &&
              msg.text === existing.messages[i]?.text
          )
        )
          throw error;
      }
      removeLocalChat(owner, chat.id);
    } catch {
      failed = true;
    }
  }
  return { chats: await listChats(owner), failed };
}

export async function deleteChat(owner: string, id: string) {
  if (owner === "guest") return removeLocalChat(owner, id);
  const { error } = await supabase
    .from("chat_sessions")
    .delete()
    .eq("user_id", owner)
    .eq("id", id)
    .select("id")
    .single();
  if (error) throw error;
}
