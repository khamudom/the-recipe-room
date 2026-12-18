"use client";
import { Notice } from "@/components/features/cookbook/notice";

export default function OfflinePage() {
  return (
    <Notice title="You’re offline" retry={() => window.location.reload()}>
      Reconnect to load your latest recipes and save changes.
    </Notice>
  );
}
