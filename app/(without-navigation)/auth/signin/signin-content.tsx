"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthForm } from "@/components/features/auth/auth-form/auth-form";
import styles from "../auth.module.css";

type AuthMode = "signin" | "signup" | "forgot-password";

// Constants for better maintainability and performance
const AUTH_CONTENT = {
  signup: {
    title: "Join The Recipe Room",
    subtitle: "Create a personal cookbook for your favorite recipes",
  },
  "forgot-password": {
    title: "Reset Your Password",
    subtitle: "Enter your email to receive a password reset link",
  },
  signin: {
    title: "Welcome Back",
    subtitle: "Sign in to create and access your recipes",
  },
} as const;

export function SignInContent({ initialError }: { initialError?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");

  const handleSuccess = () => {
    router.push("/");
  };

  const handleModeChange = (newMode: AuthMode) => {
    setMode(newMode);
  };

  const currentContent = AUTH_CONTENT[mode];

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
