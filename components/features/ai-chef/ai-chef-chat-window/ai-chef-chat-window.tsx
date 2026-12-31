import Image from "next/image";
import React, {
  useCallback,
  useState,
  useRef,
  useEffect,
} from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  X,
  Maximize2,
  Minimize2,
  History,
  SquarePen,
  Trash2,
  ArrowLeft,
  ArrowUp,
  Mic,
  Square,
  Plus,
  Camera,
  ImageIcon,
} from "lucide-react";
import { AIChefMessage } from "../ai-chef-message/ai-chef-message";
import { LoadingSpinner } from "../../../ui/loading-spinner/loading-spinner";
import { Button, Textarea } from "@khamudom/lumen-ui-react";
import { sendMessageToAIStream } from "../utils/openai";
import { useImageIntake } from "@/hooks/use-image-intake";
import { prepareCapturedPhoto } from "@/lib/recipe-photo";
import {
  loadHistory,
  appendMessages,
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
  if (timestamp >= today.getTime()) return "today";
  if (timestamp >= today.setDate(today.getDate() - 1)) return "yesterday";
  if (timestamp >= today.setDate(today.getDate() - 6)) return "previousWeek";
  return "older";
}

interface Props {
  owner: string;
  onClose: () => void;
  isClosing: boolean;
  onCloseAnimationEnd: () => void;
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognition;
}

type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

export function AIChefChatWindow({
  owner,
  onClose,
  isClosing,
  onCloseAnimationEnd,
}: Props) {
  const t = useTranslations("AIChef");
  const format = useFormatter();
  const [chats, setChats] = useState<Summary[]>([]);
  const [active, setActive] = useState<Chat>();
  const activeId = active?.id;
  const saved = useRef(0);
  const [busy, setBusy] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [warning, setWarning] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState("");
  const [composerFocused, setComposerFocused] = useState(false);
  const [requestingMicrophone, setRequestingMicrophone] = useState(false);
  const [recording, setRecording] = useState(false);
  const [stoppingRecording, setStoppingRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string>();
  const chatWindowRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const stopButtonRef = useRef<HTMLButtonElement>(null);
  const attachmentControlRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const initialDictationInputRef = useRef("");
  const recordingStartedAtRef = useRef(0);
  const focusedViewportHeightRef = useRef<number | null>(null);
  const focusedPanelBottomInsetRef = useRef(0);
  const keyboardOpenRef = useRef(false);
  const mountedRef = useRef(true);
  const imageIntake = useImageIntake({
    disabled: loading || recording,
    onFiles: async ([file]) => {
      setAttachedImage(await prepareCapturedPhoto(file));
      setAttachmentMenuOpen(false);
    },
    onError: setWarning,
    messages: {
      invalidImage: t("imageErrors.invalid"),
      singlePhoto: t("imageErrors.single"),
      imageTooLarge: t("imageErrors.tooLarge"),
      addError: t("imageErrors.add"),
      clipboardUnavailable: t("imageErrors.clipboardUnavailable"),
      clipboardEmpty: t("imageErrors.clipboardEmpty"),
    },
  });

  const clearKeyboardLayout = useCallback(() => {
    chatWindowRef.current?.style.removeProperty("--keyboard-inset");
    chatWindowRef.current?.style.removeProperty("--keyboard-viewport-offset");
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const previous = document.activeElement;
    return () => {
      mountedRef.current = false;
      recognitionRef.current?.abort();
      if (previous instanceof HTMLElement)
        previous.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (!recording) return;

    recordingStartedAtRef.current = Date.now();
    setRecordingSeconds(0);
    stopButtonRef.current?.focus();
    const timer = window.setInterval(() => {
      setRecordingSeconds(
        Math.floor((Date.now() - recordingStartedAtRef.current) / 1000),
      );
    }, 250);

    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    if (!attachmentMenuOpen) return;

    const closeMenu = (event: PointerEvent) => {
      if (!attachmentControlRef.current?.contains(event.target as Node)) {
        setAttachmentMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeMenu);
    return () => document.removeEventListener("pointerdown", closeMenu);
  }, [attachmentMenuOpen]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const handleViewportChange = () => {
      const textarea = textareaRef.current;
      if (!textarea || document.activeElement !== textarea) return;

      const focusedHeight = focusedViewportHeightRef.current;
      if (focusedHeight === null) return;

      const keyboardInset = Math.max(0, focusedHeight - viewport.height);
      if (keyboardInset > 100) {
        const composerOffset = Math.max(
          0,
          keyboardInset - focusedPanelBottomInsetRef.current,
        );
        keyboardOpenRef.current = true;
        chatWindowRef.current?.style.setProperty(
          "--keyboard-inset",
          `${composerOffset}px`,
        );
        chatWindowRef.current?.style.setProperty(
          "--keyboard-viewport-offset",
          `${viewport.offsetTop}px`,
        );
      } else if (keyboardOpenRef.current) {
        clearKeyboardLayout();
        textarea.blur();
      }
    };

    viewport.addEventListener("resize", handleViewportChange);
    viewport.addEventListener("scroll", handleViewportChange);
    return () => {
      viewport.removeEventListener("resize", handleViewportChange);
      viewport.removeEventListener("scroll", handleViewportChange);
    };
  }, [clearKeyboardLayout]);

  const messages = active?.messages ?? [];

  const handleComposerFocus = () => {
    setComposerFocused(true);
    const viewport = window.visualViewport;
    focusedViewportHeightRef.current = viewport?.height ?? null;
    focusedPanelBottomInsetRef.current =
      viewport && chatWindowRef.current
        ? Math.max(
            0,
            viewport.height -
              chatWindowRef.current.getBoundingClientRect().bottom,
          )
        : 0;
    keyboardOpenRef.current = false;
  };

  const handleComposerBlur = () => {
    setComposerFocused(false);
    focusedViewportHeightRef.current = null;
    focusedPanelBottomInsetRef.current = 0;
    keyboardOpenRef.current = false;
    clearKeyboardLayout();
  };

  async function updateChat(id: string, messages: Message[]) {
    const chat = { id, updatedAt: Date.now(), messages };
    setActive(chat);
    try {
      await appendMessages(owner, chat, saved.current);
      saved.current = messages.length;
      setChats((previous) => [
        summarize(chat),
        ...previous.filter((item) => item.id !== id),
      ]);
      setWarning("");
    } catch {
      setWarning(t("saveWarning"));
    }
  }

  async function openHistory() {
    setShowHistory(true);
    setBusy(true);
    try {
      const history = await loadHistory(owner);
      setChats(history.chats);
      if (saved.current === messages.length) {
        setWarning(
          history.failed
            ? t("historyImportWarning")
            : "",
        );
      }
    } catch {
      setWarning(t("historyRefreshError"));
    } finally {
      setBusy(false);
    }
  }

  async function selectChat(summary?: Summary) {
    if (
      saved.current !== messages.length &&
      !window.confirm(t("discardConfirm"))
    )
      return;
    setBusy(true);
    try {
      const chat = summary && (await readChat(owner, summary));
      if (!chat || chat.id !== activeId) {
        setInput("");
        setAttachedImage(undefined);
        setAttachmentMenuOpen(false);
      }
      setActive(chat);
      saved.current = chat?.messages.length ?? 0;
      setShowHistory(false);
      setWarning("");
    } catch {
      setWarning(t("openError"));
    } finally {
      setBusy(false);
    }
  }

  async function removeChat(id: string) {
    if (
      !window.confirm(t("deleteConfirm"))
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
        setAttachedImage(undefined);
        setAttachmentMenuOpen(false);
        setWarning("");
      }
    } catch {
      setWarning(t("deleteError"));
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
  }, [input, showHistory]);

  // Auto-scroll to bottom when messages change or loading starts, but not during streaming
  useEffect(() => {
    // Only auto-scroll for new messages or when loading starts, not during streaming
    if (!streamingMessage) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeId, showHistory, loading, streamingMessage]);

  const handleSend = async () => {
    const message = input.trim() || (attachedImage ? t("imageOnlyMessage") : "");
    if (busy || loading || !message) return;

    const image = attachedImage;
    const userMessage: Message = { sender: "user", text: message, image };
    const id = activeId ?? crypto.getRandomValues(new Uint32Array(4)).join("-");
    const pending = [...messages, userMessage];

    setInput("");
    setAttachedImage(undefined);
    setAttachmentMenuOpen(false);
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
      const stream = await sendMessageToAIStream(
        message,
        conversationHistory,
        image,
      );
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

      setStreamingMessage("");
      await updateChat(id, [...pending, { sender: "ai", text: fullResponse }]);
    } catch (error) {
      console.error("Error sending message:", error);
      setWarning(t("replyError"));
    } finally {
      setStreamingMessage("");
      setLoading(false);
    }
  };

  const finishDictation = () => {
    if (!mountedRef.current) return;
    setRecording(false);
    setStoppingRecording(false);
    recognitionRef.current = null;
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const startDictation = async () => {
    const SpeechRecognition =
      (window as SpeechRecognitionWindow).SpeechRecognition ??
      (window as SpeechRecognitionWindow).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setWarning(t("dictationUnsupported"));
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setWarning(t("microphoneUnsupported"));
      return;
    }

    setRequestingMicrophone(true);
    setWarning("");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      if (!mountedRef.current) return;

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = document.documentElement.lang || navigator.language;
      initialDictationInputRef.current = input;

      recognition.onresult = (event) => {
        let transcript = "";
        for (let index = 0; index < event.results.length; index += 1) {
          transcript += event.results[index][0].transcript;
        }
        const existing = initialDictationInputRef.current.trimEnd();
        setInput(existing ? `${existing} ${transcript}` : transcript);
      };
      recognition.onerror = (event) => {
        if (event.error === "aborted") return;
        setWarning(
          event.error === "not-allowed" || event.error === "service-not-allowed"
            ? t("microphoneDenied")
            : t("dictationError"),
        );
      };
      recognition.onend = finishDictation;
      recognitionRef.current = recognition;
      recognition.start();
      setRecording(true);
    } catch (error) {
      recognitionRef.current = null;
      const denied =
        error instanceof DOMException &&
        (error.name === "NotAllowedError" ||
          error.name === "PermissionDeniedError");
      setWarning(denied ? t("microphoneDenied") : t("dictationError"));
    } finally {
      if (mountedRef.current) setRequestingMicrophone(false);
    }
  };

  const stopDictation = () => {
    if (!recognitionRef.current || stoppingRecording) return;
    setStoppingRecording(true);
    recognitionRef.current.stop();
  };

  const formattedRecordingTime = `${Math.floor(recordingSeconds / 60)}:${String(
    recordingSeconds % 60,
  ).padStart(2, "0")}`;

  const toggleMaximize = () => {
    setIsMaximized(!isMaximized);
  };

  return (
    <div
      className={`${styles.chatWindow} ${isMaximized ? styles.maximized : ""} ${
        isClosing ? styles.closing : styles.opening
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={t("dialogLabel")}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && isClosing) {
          onCloseAnimationEnd();
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          if (attachmentMenuOpen) {
            event.stopPropagation();
            setAttachmentMenuOpen(false);
          } else {
            onClose();
          }
        }
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>(
          "button:enabled, textarea:enabled, a[href]",
        );
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && event.target === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && event.target === last) {
          event.preventDefault();
          first.focus();
        }
      }}
      ref={chatWindowRef}
    >
      <div className={styles.header}>
        <h3>{t("title")}</h3>
        <div className={styles.headerActions}>
          <Button
            variant="ghost"
            onClick={toggleMaximize}
            className={styles.maximizeButton}
            aria-label={isMaximized ? t("restore") : t("maximize")}
            icon={
              isMaximized ? <Minimize2 size={18} /> : <Maximize2 size={18} />
            }
          />
          <Button
            variant="ghost"
            onClick={onClose}
            className={styles.closeButton}
            aria-label={t("close")}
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
              {t("retrySave")}
            </Button>
          )}
        </p>
      )}
      {busy ? (
        <LoadingSpinner label={t("loadingChats")} />
      ) : showHistory ? (
        <section className={styles.history} aria-label={t("history")}>
          <div className={styles.actions}>
            <Button variant="ghost" onClick={() => setShowHistory(false)}>
              <ArrowLeft size={16} /> {t("back")}
            </Button>
            <h4>{t("history")}</h4>
          </div>
          <p className={styles.notice}>
            {chats.length
              ? t("savedToAccount")
              : t("emptyHistory")}
          </p>
          <div className={styles.list}>
            {chats.map((chat, index) => {
              const group = dateGroup(chat.updatedAt);
              const title = chat.title;
              return (
                <React.Fragment key={chat.id}>
                  {(index === 0 ||
                    dateGroup(chats[index - 1].updatedAt) !== group) && (
                    <h5 className={styles.notice}>
                      {t(`dateGroups.${group}`)}
                    </h5>
                  )}
                  <div className={styles.row}>
                    <button
                      className={styles.resume}
                      aria-current={chat.id === activeId || undefined}
                      onClick={() => selectChat(chat)}
                    >
                      <strong>{title}</strong>
                      <time dateTime={new Date(chat.updatedAt).toISOString()}>
                        {format.dateTime(new Date(chat.updatedAt), {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </time>
                    </button>
                    <Button
                      variant="ghost"
                      aria-label={t("deleteChat", { title })}
                      onClick={() => removeChat(chat.id)}
                      icon={<Trash2 size={16} />}
                    />
                  </div>
                </React.Fragment>
              );
            })}
          </div>
          <Button onClick={() => selectChat()}>
            <SquarePen size={16} /> {t("newChat")}
          </Button>
        </section>
      ) : (
        <>
          <div className={styles.messages}>
            {!messages.length && (
              <div className={styles.introduction}>
                <Image
                  src="/assets/cookbook/milo.webp"
                  width={84}
                  height={84}
                  alt=""
                />
                <p>{t("welcome")}</p>
                <div className={styles.prompts}>
                  {[
                    t("prompts.dinner"),
                    t("prompts.substitution"),
                    t("prompts.technique"),
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => {
                        setInput(prompt + ": ");
                        textareaRef.current?.focus();
                      }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((msg, index) => (
              <AIChefMessage
                key={index}
                sender={msg.sender}
                text={msg.text}
                image={msg.image}
                imageAlt={t("sentImageAlt")}
              />
            ))}
            {streamingMessage && (
              <AIChefMessage
                sender="ai"
                text={streamingMessage}
                isTyping={true}
              />
            )}
            {loading &&
              !streamingMessage &&
              messages.at(-1)?.sender !== "ai" && (
                <div className={styles.loadingContainer}>
                  <LoadingSpinner
                    size="medium"
                    label={t("thinking")}
                    centered={false}
                    animationPath="/assets/lottie/chat-bubble/Animation - 1751394047556.json"
                  />
                </div>
              )}
            {loading && streamingMessage && (
              <div className={styles.typingIndicator}>
                <span className={styles.typingText}>{t("typing")}</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <div className={styles.inputArea}>
            {attachedImage && (
              <div className={styles.attachmentPreview}>
                <Image
                  src={attachedImage}
                  width={72}
                  height={72}
                  unoptimized
                  alt={t("attachedImageAlt")}
                />
                <Button
                  variant="ghost"
                  onClick={() => setAttachedImage(undefined)}
                  disabled={loading}
                  className={styles.removeAttachment}
                  aria-label={t("removeImage")}
                  icon={<X size={16} />}
                />
              </div>
            )}
            <div
              className={`${styles.composer} ${recording ? styles.recordingComposer : ""}`}
            >
              {!recording && (
                <div
                  className={styles.attachmentControl}
                  ref={attachmentControlRef}
                >
                  <input
                    hidden
                    ref={imageIntake.fileInputRef}
                    type="file"
                    accept="image/*"
                    disabled={loading || imageIntake.isBusy}
                    onChange={imageIntake.onInputChange}
                  />
                  <input
                    hidden
                    ref={imageIntake.cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    disabled={loading || imageIntake.isBusy}
                    onChange={imageIntake.onInputChange}
                  />
                  <Button
                    variant="ghost"
                    onClick={() => setAttachmentMenuOpen((open) => !open)}
                    disabled={loading || imageIntake.isBusy}
                    loading={imageIntake.isBusy}
                    className={`${styles.composerButton} ${styles.attachmentButton}`}
                    aria-label={t("addImage")}
                    aria-expanded={attachmentMenuOpen}
                    aria-haspopup="menu"
                    aria-controls="chef-attachment-menu"
                    icon={<Plus size={21} />}
                  />
                  {attachmentMenuOpen && (
                    <div
                      id="chef-attachment-menu"
                      className={styles.attachmentMenu}
                      role="menu"
                      aria-label={t("attachmentMenu")}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAttachmentMenuOpen(false);
                          imageIntake.takePhoto();
                        }}
                      >
                        <Camera size={19} aria-hidden="true" />
                        {t("camera")}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAttachmentMenuOpen(false);
                          imageIntake.chooseFiles();
                        }}
                      >
                        <ImageIcon size={19} aria-hidden="true" />
                        {t("photos")}
                      </button>
                    </div>
                  )}
                </div>
              )}
              {recording ? (
                <div
                  className={styles.recordingStatus}
                  aria-label={t("recordingStatus", {
                    time: formattedRecordingTime,
                  })}
                >
                  <span className={styles.recordingTime}>
                    {formattedRecordingTime}
                  </span>
                  <span className={styles.soundWave} aria-hidden="true">
                    {Array.from({ length: 11 }, (_, index) => (
                      <span key={index} />
                    ))}
                  </span>
                </div>
              ) : (
                <Textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onFocus={handleComposerFocus}
                  onBlur={handleComposerBlur}
                  placeholder={t("placeholder")}
                  className={styles.input}
                  rows={1}
                  aria-label={t("messageLabel")}
                  disabled={loading}
                />
              )}
              {recording ? (
                <Button
                  ref={stopButtonRef}
                  variant="ghost"
                  onClick={stopDictation}
                  disabled={stoppingRecording}
                  className={`${styles.composerButton} ${styles.stopButton}`}
                  aria-label={t("stopDictation")}
                  icon={<Square size={16} fill="currentColor" />}
                />
              ) : composerFocused || input.trim() || attachedImage ? (
                <Button
                  onClick={(event) => {
                    if (event.detail === 0) void handleSend();
                  }}
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    event.preventDefault();
                    void handleSend();
                  }}
                  disabled={loading || (!input.trim() && !attachedImage)}
                  loading={loading}
                  className={`${styles.composerButton} ${styles.sendButton}`}
                  aria-label={t("send")}
                  icon={<ArrowUp size={21} />}
                />
              ) : (
                <Button
                  variant="ghost"
                  onClick={startDictation}
                  disabled={loading || requestingMicrophone}
                  loading={requestingMicrophone}
                  className={styles.composerButton}
                  aria-label={t("startDictation")}
                  icon={<Mic size={21} />}
                />
              )}
            </div>
            <div className={`${styles.actions} ${styles.conversationActions}`}>
              <Button variant="ghost" disabled={loading || recording} onClick={openHistory}>
                <History size={16} /> {t("history")}
              </Button>
              <Button
                variant="ghost"
                disabled={loading || recording}
                onClick={() => selectChat()}
              >
                <SquarePen size={16} /> {t("newChat")}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
