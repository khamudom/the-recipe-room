import Image from "next/image";
import { useTranslations } from "next-intl";
import styles from "./masthead.module.css";

export function Sprig() {
  return (
    <svg viewBox="0 0 96 36" fill="currentColor" aria-hidden="true">
      <path
        d="M94 32Q57 9 8 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M31 17Q16 6 1 21Q16 25 31 17M53 17Q46 3 28 4Q40 17 53 17M53 18Q39 18 29 32Q46 30 53 18M76 24Q73 9 56 2Q60 17 76 24M80 26Q65 20 52 32Q70 33 80 26" />
    </svg>
  );
}

export function Masthead({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("Masthead");
  const Title = compact ? "div" : "h1";
  const [firstLine, secondLine] = t("tagline").split("\n");
  return (
    <div className={styles.brand}>
      <Title className={styles.name}>
        <Image
          src="/assets/cookbook/recipe-room.svg"
          width={1046}
          height={530}
          alt="The Recipe Room"
          priority
          unoptimized
        />
      </Title>
      {!compact && (
        <p>
          {firstLine}
          <br /> {secondLine}
        </p>
      )}
    </div>
  );
}
