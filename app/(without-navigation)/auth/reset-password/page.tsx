"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Alert,
  AlertDescription,
  Button,
  Input,
} from "@khamudom/lumen-ui-react";
import { supabase } from "../../../../lib/supabase";
import styles from "../auth.module.css";

export default function ResetPasswordPage() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    if (password !== confirmPassword) {
      setError(t("passwordMismatch"));
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError(t("passwordMinimum"));
      setLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) throw error;

      setMessage(t("passwordUpdated"));
      setTimeout(() => {
        router.push("/auth/signin");
      }, 2000);
    } catch (error: unknown) {
      if (error instanceof Error) setError(error.message);
      else setError(t("unknownError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className={styles.content}>
        <h1 className={`${styles.header} auth-header`}>{t("setNewPassword")}</h1>
        <p className={styles.subtitle}>{t("newPasswordSubtitle")}</p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <Input
              id="password"
              label={t("newPassword")}
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className={styles.passwordInput}
              placeholder="••••••••"
              minLength={6}
            />
            <button
              type="button"
              className={styles.eyeButton}
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? t("hidePassword") : t("showPassword")}
            >
              {showPassword ? t("hide") : t("show")}
            </button>
          </div>

          <div className={styles.field}>
            <Input
              id="confirmPassword"
              label={t("confirmNewPassword")}
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className={styles.passwordInput}
              placeholder="••••••••"
              minLength={6}
            />
            <button
              type="button"
              className={styles.eyeButton}
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={
                showConfirmPassword ? t("hidePassword") : t("showPassword")
              }
            >
              {showConfirmPassword ? t("hide") : t("show")}
            </button>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {message && (
            <Alert variant="default">
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          )}

          <Button
            type="submit"
            loading={loading}
            fullWidth
            className={styles.button}
          >
            {loading ? t("updating") : t("updatePassword")}
          </Button>
        </form>

        <div className={styles.links}>
          <Button
            type="button"
            variant="ghost"
            className={styles.linkButton}
            onClick={() => router.push("/auth/signin")}
          >
            {t("backToSignIn")}
          </Button>
        </div>
      </div>
    </div>
  );
}
