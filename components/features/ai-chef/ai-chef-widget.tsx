"use client";

import React, { useCallback, useRef } from "react";
import { useAuth } from "@/lib/auth-context";
import { usePathname } from "next/navigation";
import { useChef } from "./chef-context";
import dynamic from "next/dynamic";
import { isStandalonePage } from "../cookbook/chapter";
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
  const showButton = isStandalonePage(path) && !path.startsWith("/auth/");
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleCloseChat = useCallback(() => setOpen(false), [setOpen]);
  const canShowChat = isChatOpen && !loading && !!user && !user.is_anonymous;

  return (
    <>
      {showButton && (
        <AIChefButton
          ref={buttonRef}
          onClick={(event) => setOpen(!isChatOpen, event.currentTarget)}
          disabled={loading}
        />
      )}
      {canShowChat && (
        <div
          className="ai-chef-overlay"
          onClick={handleCloseChat}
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
      {canShowChat && (
        <AIChefChatWindow
          key={user.id}
          owner={user.id}
          onClose={handleCloseChat}
          buttonRef={buttonRef}
        />
      )}
    </>
  );
}
