"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AuthForm } from "@/components/features/auth/auth-form/auth-form";
import styles from "../auth.module.css";

export default function SignUpPage() {
  const t = useTranslations("Auth");
  const router = useRouter();

  const handleSuccess = () => {
    router.push("/");
  };

  return (
    <div>
      <div className={styles.content}>
        <h1 className={`${styles.header} auth-header`}>{t("joinTitle")}</h1>
        <p className={styles.subtitle}>
          {t("joinSubtitle")}
        </p>
        <AuthForm mode="signup" onSuccess={handleSuccess} />
        <p className={styles.footer}>
          {t("signupFooter")}{" "}
          <a href="/auth/signin" className={styles.link}>
            {t("signInHere")}
          </a>
        </p>
      </div>
    </div>
  );
}
