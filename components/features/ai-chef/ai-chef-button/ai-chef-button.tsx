import React, { forwardRef } from "react";
import Image from "next/image";
import styles from "./ai-chef-button.module.css";

interface Props {
  onClick: () => void;
}

export const AIChefButton = forwardRef<HTMLButtonElement, Props>(
  ({ onClick }, ref) => {
    return (
      <button
        ref={ref}
        onClick={onClick}
        className={styles.chefButton}
        aria-label="Chat with Chef Milo"
        title="Chat with Chef Milo"
      >
        <Image src="/assets/cookbook/milo.webp" alt="" width={70} height={70} />
      </button>
    );
  }
);

AIChefButton.displayName = "AIChefButton";
