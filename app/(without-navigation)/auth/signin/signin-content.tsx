"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AuthForm } from "@/components/features/auth/auth-form/auth-form";
import styles from "../auth.module.css";

type AuthMode = "signin" | "signup" | "forgot-password";

export function SignInContent({ initialError }: { initialError?: string }) {
  const t = useTranslations("Auth");
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");

  const handleSuccess = () => {
    router.push("/");
  };

  const handleModeChange = (newMode: AuthMode) => {
    setMode(newMode);
  };

  const currentContent = {
    signup: {
      title: t("joinTitle"),
      subtitle: t("joinSubtitle"),
    },
    "forgot-password": {
      title: t("resetTitle"),
      subtitle: t("resetSubtitle"),
    },
    signin: {
      title: t("welcomeBackTitle"),
      subtitle: t("welcomeBackSubtitle"),
    },
  }[mode];

  return (
    <div>
      <div className={styles.content}>
        <h1 className={`${styles.header} auth-header`}>
          {currentContent.title}
        </h1>
        <p className={styles.subtitle}>{currentContent.subtitle}</p>
        <AuthForm
          mode={mode}
          initialError={initialError}
          onSuccess={handleSuccess}
          onModeChange={handleModeChange}
        />
      </div>
    </div>
  );
}
