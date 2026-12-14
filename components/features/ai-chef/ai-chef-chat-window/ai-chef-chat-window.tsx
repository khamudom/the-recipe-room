import React, { useState, useRef, useEffect, RefObject } from "react";
import {
  X,
  Maximize2,
  Minimize2,
  History,
  SquarePen,
  Trash2,
  ArrowLeft,
} from "lucide-react";
import { AIChefMessage } from "../ai-chef-message/ai-chef-message";
import { LoadingSpinner } from "../../../ui/loading-spinner/loading-spinner";
import { Button, Textarea } from "@khamudom/lumen-ui-react";
import { sendMessageToAIStream } from "../utils/openai";
import {
  loadHistory,
  saveGuestChat,
  appendMessages,
  listChats,
  readChat,
  summarize,
  type Chat,
  type Summary,
  deleteChat,
  type Message,
} from "./chat-history";

import styles from "./ai-chef-chat-window.module.css";

function dateGroup(timestamp: number) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (timestamp >= today.getTime()) return "Today";
  if (timestamp >= today.setDate(today.getDate() - 1)) return "Yesterday";
  if (timestamp >= today.setDate(today.getDate() - 6)) return "Previous 7 days";
  return "Older";
}

interface Props {
  owner: string;
  open: boolean;
  onClose: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

export function AIChefChatWindow({ owner, open, onClose, buttonRef }: Props) {
  const guest = owner === "guest";
  const [chats, setChats] = useState<Summary[]>([]);
  const [active, setActive] = useState<Chat>();
  const activeId = active?.id;
  const saved = useRef(0);
  const [busy, setBusy] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [warning, setWarning] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState("");
  const chatWindowRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const messages = active?.messages ?? [];

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      try {
        const history = await loadHistory(owner);
        if (cancelled) return;
        setChats(history.chats);
        const latest =
          history.chats[0] && (await readChat(owner, history.chats[0]));
        if (cancelled) return;
        setActive(latest);
        saved.current = latest?.messages.length ?? 0;
        if (history.failed)
          setWarning("Some browser chats could not be loaded or imported.");
      } catch {
        if (!cancelled)
          setWarning("Couldn’t load chat history. Open History to retry.");
      } finally {
        if (!cancelled) setBusy(false);
      }
    }
    initialize();
    return () => {
      cancelled = true;
    };
  }, [owner]);

  async function updateChat(id: string, messages: Message[]) {
    const chat = { id, updatedAt: Date.now(), messages };
    setActive(chat);
    try {
      if (guest) saveGuestChat(chat);
      else await appendMessages(owner, chat, saved.current);
      saved.current = messages.length;
      setChats((previous) => [
        summarize(chat),
        ...previous.filter((item) => item.id !== id),
      ]);
      setWarning("");
    } catch {
      setWarning(
        guest
          ? "Couldn’t save this chat. Check your browser storage."
          : "Changes haven’t been saved to your account. Check your connection or reopen the chat from History."
      );
    }
  }

  async function openHistory() {
    setShowHistory(true);
    setBusy(true);
    try {
      setChats(await listChats(owner));
      if (saved.current === messages.length) setWarning("");
    } catch {
      setWarning("Couldn’t refresh history. Close History and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function selectChat(summary?: Summary) {
    if (
      saved.current !== messages.length &&
      !window.confirm("Discard unsaved messages?")
    )
      return;
    setBusy(true);
    try {
      const chat = summary && (await readChat(owner, summary));
      if (!chat || chat.id !== activeId) setInput("");
      setActive(chat);
      saved.current = chat?.messages.length ?? 0;
      setShowHistory(false);
      setWarning("");
    } catch {
      setWarning("Couldn’t open this chat. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeChat(id: string) {
    if (
      !window.confirm(
        guest
          ? "Delete this chat from this browser?"
          : "Delete this chat from your account on all devices?"
      )
    )
      return;
    setBusy(true);
    try {
      await deleteChat(owner, id);
      setChats((previous) => previous.filter((chat) => chat.id !== id));
      if (id === activeId) {
        setActive(undefined);
        saved.current = 0;
        setInput("");
        setWarning("");
      }
    } catch {
      setWarning("Couldn’t delete this chat. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  // Auto-expand textarea based on content
  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      // Reset height to auto to get the correct scrollHeight
      textarea.style.height = "auto";
      // Calculate the new height based on scrollHeight
      const newHeight = Math.min(textarea.scrollHeight, 200); // Max 200px
      textarea.style.height = `${newHeight}px`;
    }
  };

  // Adjust textarea height when input changes
  useEffect(() => {
    adjustTextareaHeight();
  }, [input, open, showHistory]);

  useEffect(() => {
    if (!open) {
      setShowHistory(false);
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (
        chatWindowRef.current &&
        !chatWindowRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, onClose, buttonRef]);

  // Auto-scroll to bottom when messages change or loading starts, but not during streaming
  useEffect(() => {
    // Only auto-scroll for new messages or when loading starts, not during streaming
    if (!streamingMessage) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeId, open, showHistory, loading, streamingMessage]);

  const handleSend = async () => {
    if (busy || loading || !input.trim()) return;

    const userMessage: Message = { sender: "user", text: input };
    const id = activeId ?? crypto.getRandomValues(new Uint32Array(4)).join("-");
    const pending = [...messages, userMessage];

    setInput("");
    setLoading(true);
    setStreamingMessage("");

    // Reset textarea height after sending
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    try {
      await updateChat(id, pending);
      // Pass the current conversation history (excluding the user message we just added)
      const conversationHistory = messages;
      const stream = await sendMessageToAIStream(input, conversationHistory);
      const reader = stream.getReader();
      const decoder = new TextDecoder();

      let fullResponse = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        fullResponse += chunk;
        setStreamingMessage(fullResponse);
      }

      await updateChat(id, [...pending, { sender: "ai", text: fullResponse }]);
    } catch (error) {
      console.error("Error sending message:", error);
      setWarning("Chef Gusto couldn’t reply. Please try again.");
    } finally {
      setStreamingMessage("");
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const toggleMaximize = () => {
    setIsMaximized(!isMaximized);
  };

  if (!open) return null;

  return (
    <div
      className={`${styles.chatWindow} ${isMaximized ? styles.maximized : ""}`}
      ref={chatWindowRef}
    >
      <div className={styles.header}>
        <h3>Chef Gusto&apos;s Kitchen Chat</h3>
        <div className={styles.headerActions}>
          <Button
            variant="ghost"
            onClick={toggleMaximize}
            className={styles.maximizeButton}
            aria-label={isMaximized ? "Restore chat size" : "Maximize chat"}
            icon={
              isMaximized ? <Minimize2 size={18} /> : <Maximize2 size={18} />
            }
          />
          <Button
            variant="ghost"
            onClick={onClose}
            className={styles.closeButton}
            aria-label="Close chat"
            icon={<X size={18} />}
          />
        </div>
      </div>
      {warning && (
        <p role="alert" className={styles.notice}>
          <span>{warning}</span>
          {active && !loading && !busy && saved.current < messages.length && (
            <Button
              variant="ghost"
              onClick={async () => {
                setBusy(true);
                try {
                  await updateChat(active.id, messages);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Retry save
            </Button>
          )}
        </p>
      )}
      {busy ? (
        <p role="status" className={styles.notice}>
          Loading chats…
        </p>
      ) : showHistory ? (
        <section className={styles.history} aria-label="Chat history">
          <div className={styles.actions}>
            <Button variant="ghost" onClick={() => setShowHistory(false)}>
              <ArrowLeft size={16} /> Back
            </Button>
            <h4>Chat history</h4>
          </div>
          <p className={styles.notice}>
            {chats.length
              ? guest
                ? "Saved in this browser"
                : "Saved to your account"
              : "Your chats will appear here after you send a message."}
          </p>
          <div className={styles.list}>
            {chats.map((chat, index) => {
              const group = dateGroup(chat.updatedAt);
              const title = chat.title;
              return (
                <React.Fragment key={chat.id}>
                  {(index === 0 ||
                    dateGroup(chats[index - 1].updatedAt) !== group) && (
                    <h5 className={styles.notice}>{group}</h5>
                  )}
                  <div className={styles.row}>
                    <button
                      className={styles.resume}
                      aria-current={chat.id === activeId || undefined}
                      onClick={() => selectChat(chat)}
                    >
                      <strong>{title}</strong>
                      <time dateTime={new Date(chat.updatedAt).toISOString()}>
                        {new Date(chat.updatedAt).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </time>
                    </button>
                    <Button
                      variant="ghost"
                      aria-label={`Delete chat: ${title}`}
                      onClick={() => removeChat(chat.id)}
                      icon={<Trash2 size={16} />}
                    />
                  </div>
                </React.Fragment>
              );
            })}
          </div>
          <Button onClick={() => selectChat()}>
            <SquarePen size={16} /> New chat
          </Button>
        </section>
      ) : (
        <>
          <div className={styles.messages}>
            {messages.map((msg, index) => (
              <AIChefMessage key={index} sender={msg.sender} text={msg.text} />
            ))}
            {streamingMessage && (
              <AIChefMessage
                sender="ai"
                text={streamingMessage}
                isTyping={true}
              />
            )}
            {loading && !streamingMessage && (
              <div className={styles.loadingContainer}>
                <LoadingSpinner
                  size="medium"
                  text="Chef is thinking..."
                  centered={false}
                  animationPath="/assets/lottie/chat-bubble/Animation - 1751394047556.json"
                />
              </div>
            )}
            {loading && streamingMessage && (
              <div className={styles.typingIndicator}>
                <span className={styles.typingText}>Chef is typing...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <div className={styles.inputArea}>
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="How can I help?"
              className={styles.input}
              rows={1}
              aria-label="Message Chef Gusto"
            />
            <div className={styles.actions}>
              <Button variant="ghost" disabled={loading} onClick={openHistory}>
                <History size={16} /> History
              </Button>
              <Button
                variant="ghost"
                disabled={loading}
                onClick={() => selectChat()}
              >
                <SquarePen size={16} /> New chat
              </Button>
              <Button
                onClick={handleSend}
                disabled={loading}
                loading={loading}
                className={styles.sendButton}
              >
                Send
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
