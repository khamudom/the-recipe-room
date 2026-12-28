"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { usePathname } from "next/navigation";
import { useChef } from "./chef-context";
import dynamic from "next/dynamic";
import { isLegalPage } from "@/lib/legal-pages";
import { AIChefButton } from "./ai-chef-button/ai-chef-button";

const AIChefChatWindow = dynamic(
  () =>
    import("./ai-chef-chat-window/ai-chef-chat-window").then(
      (mod) => mod.AIChefChatWindow,
    ),
  { ssr: false },
);

export function AIChefWidget() {
  const { user, loading } = useAuth();
  const { open: isChatOpen, setOpen } = useChef();
  const path = usePathname();
  const showButton = path === "/offline";
  const buttonRef = useRef<HTMLButtonElement>(null);

  const canShowChat = !isLegalPage(path) && isChatOpen && !loading && !!user && !user.is_anonymous;
  const canAnimateChat = !isLegalPage(path) && !loading && !!user && !user.is_anonymous;
  const [chatMounted, setChatMounted] = useState(canShowChat);
  const [isClosing, setIsClosing] = useState(false);
  const handleCloseChat = useCallback(() => {
    setIsClosing(true);
    setOpen(false);
  }, [setOpen]);

  useEffect(() => {
    if (canShowChat) {
      setChatMounted(true);
      setIsClosing(false);
    } else if (chatMounted && canAnimateChat) {
      setIsClosing(true);
    } else {
      setChatMounted(false);
    }
  }, [canAnimateChat, canShowChat, chatMounted]);

  const handleCloseAnimationEnd = useCallback(() => {
    if (isClosing) setChatMounted(false);
  }, [isClosing]);

  useEffect(() => {
    if (!isClosing) return;

    const timeout = window.setTimeout(handleCloseAnimationEnd, 450);
    return () => window.clearTimeout(timeout);
  }, [handleCloseAnimationEnd, isClosing]);

  return (
    <>
      {showButton && (
        <AIChefButton
          ref={buttonRef}
          onClick={(event) => setOpen(!isChatOpen, event.currentTarget)}
          disabled={loading}
        />
      )}
      {chatMounted && (
        <div
          className="ai-chef-overlay"
          onPointerDown={(event) => {
            event.stopPropagation();
          }}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            handleCloseChat();
          }}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.3)",
            backdropFilter: "blur(2px)",
            zIndex: 999,
            animation: "fadeIn 0.2s ease-out",
          }}
        />
      )}
      {/* Each opening gets fresh state while pending replies save to their original chat. */}
      {chatMounted && user && !user.is_anonymous && (
        <AIChefChatWindow
          key={user.id}
          owner={user.id}
          onClose={handleCloseChat}
          isClosing={isClosing}
          onCloseAnimationEnd={handleCloseAnimationEnd}
        />
      )}
    </>
  );
}
