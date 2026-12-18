"use client";
import { Notice } from "@/components/features/cookbook/notice";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <Notice title="This page couldn’t open" retry={reset}>
      Please try loading it again.
    </Notice>
  );
}
