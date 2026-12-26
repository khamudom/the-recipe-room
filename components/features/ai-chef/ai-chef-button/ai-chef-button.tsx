import React, { forwardRef } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import styles from "./ai-chef-button.module.css";

interface Props {
  onClick: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
}

export const AIChefButton = forwardRef<HTMLButtonElement, Props>(
  ({ onClick, disabled }, ref) => {
    const t = useTranslations("AIChef");

    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={styles.chefButton}
        aria-label={t("openChat")}
        title={t("openChat")}
      >
        <Image src="/assets/cookbook/milo.webp" alt="" width={70} height={70} />
      </button>
    );
  }
);

AIChefButton.displayName = "AIChefButton";
