"use client";

import Image from "next/image";
import {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  CookingPot,
  ShoppingBasket,
  X,
  Check,
  ListOrdered,
} from "lucide-react";
import type { Recipe } from "@/types/recipe";
import { useChangeCook } from "@/hooks/use-cooking-history";
import { CookForm } from "../../cookbook/cooking-history";
import { Masthead, Sprig } from "../../cookbook/masthead";
import styles from "./cooking-mode.module.css";
import { useTranslations } from "next-intl";

interface Props {
  recipe: Recipe;
  yieldLabel: string;
  signedIn: boolean;
  steps: { group: string; text: string }[];
  index: number;
  go: (step: number) => void;
  checklist: ReactNode;
  checked: number;
  total: number;
  pause: () => void;
  finish: (saved: boolean) => void;
}

export function CookingMode({
  recipe,
  yieldLabel,
  signedIn,
  steps,
  index,
  go,
  checklist,
  checked,
  total,
  pause,
  finish,
}: Props) {
  const t = useTranslations("CookingMode");
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [showList, setShowList] = useState(
    () => window.matchMedia("(min-width:760px)").matches,
  );
  const [phase, setPhase] = useState<"steps" | "finish" | "review">("steps");
  const done = phase === "finish";
  const change = useChangeCook();
  const current = steps[index];
  const last = index === steps.length - 1;
  const next = steps[index + 1];
  useLayoutEffect(() => {
    const node = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  useEffect(() => {
    if (content.current) content.current.scrollTop = 0;
    title.current?.focus({ preventScroll: true });
  }, [index, done]);

  return (
    <dialog
      ref={dialog}
      aria-label={t("label", { title: recipe.title })}
      className={styles.mode}
      onCancel={(event) => {
        event.preventDefault();
        if (!change.isPending) pause();
      }}
      onKeyDown={(event) => {
        if (
          done ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          event.target instanceof HTMLSelectElement
        )
          return;
        if (event.key === "ArrowRight" && !last) {
          event.preventDefault();
          go(index + 1);
        }
        if (event.key === "ArrowLeft" && index > 0) {
          event.preventDefault();
          go(index - 1);
        }
      }}
    >
      <header className={styles.bar}>
        <Masthead compact />
        <button
          type="button"
          aria-label={t("pauseAndExit")}
          onClick={pause}
          disabled={change.isPending}
        >
          <X />
        </button>
      </header>
      <div className={styles.scroll} ref={content}>
        <div className={styles.banner}>
          <Image
            src={recipe.image || "/assets/cookbook/room.webp"}
            fill
            sizes="(min-width:1000px) 1000px,100vw"
            alt=""
            priority
          />
          <Image
            src="/assets/cookbook/presenting.webp"
            width={740}
            height={572}
            alt=""
            className={styles.milo}
          />
          <div>
            <h2>{recipe.title}</h2>
            <span>{yieldLabel}</span>
          </div>
        </div>
        <div className={styles.paper}>
          {/* Keep the date and note mounted while reviewing the last step. */}
          {phase !== "steps" && (
            <section hidden={!done} className={styles.done}>
              <Sprig />
              <h2 ref={done ? title : null} tabIndex={-1}>
                {t("bonAppetit")}
              </h2>
              {signedIn ? (
                <>
                  <p>{t("saveHistoryPrompt")}</p>
                  <CookForm
                    action={{ kind: "add", recipe }}
                    change={change}
                    close={() => setPhase("review")}
                    finish={() => finish(true)}
                  />
                  <button
                    type="button"
                    disabled={change.isPending}
                    onClick={() => finish(false)}
                  >
                    {t("finishWithoutSaving")}
                  </button>
                </>
              ) : (
                <>
                  <p>
                    {t("guestNotSaved")}
                  </p>
                  <button className="book-action" onClick={() => finish(false)}>
                    {t("backToRecipe")}
                  </button>
                </>
              )}
            </section>
          )}
          {!done && (
            <>
              <div className={styles.progress}>
                <h2 ref={title} tabIndex={-1}>
                  {t("stepProgress", { current: index + 1, total: steps.length })}
                </h2>
                <label>
                  <ListOrdered size={19} /> {t("allSteps")}
                  <select
                    aria-label={t("jumpToStep")}
                    value={index}
                    onChange={(event) => go(Number(event.target.value))}
                  >
                    {steps.map((step, i) => (
                      <option key={i} value={i}>
                        {i + 1}. {step.group && step.group + " — "}
                        {step.text.slice(0, 65)}
                        {step.text.length > 65 ? "…" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <progress
                aria-label={t("cookingProgress")}
                max={steps.length}
                value={index + 1}
              />
              <div className={styles.pages}>
                <section
                  className={"book-panel " + styles.step}
                  aria-live="polite"
                  aria-atomic="true"
                >
                  <h3>
                    <CookingPot aria-hidden />
                    {current.group || t("instructions")}
                  </h3>
                  <p>{current.text}</p>
                  {next && (
                    <div className={styles.next}>
                      <strong>{t("upNext")}</strong>{" "}
                      {next.group && next.group !== current.group
                        ? next.group + " — "
                        : ""}
                      {next.text}
                    </div>
                  )}
                </section>
                {checklist && (
                  <details
                    open={showList}
                    onToggle={(e) => setShowList(e.currentTarget.open)}
                    className={"book-panel " + styles.list}
                  >
                    <summary>
                      <ShoppingBasket aria-hidden size={20} /> {t("ingredients")}{" "}
                      <span>
                        {checked}/{total}
                      </span>
                    </summary>
                    {checklist}
                  </details>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <footer className={styles.footer}>
        <button
          type="button"
          disabled={change.isPending || (!done && index === 0)}
          onClick={() => (done ? setPhase("review") : go(index - 1))}
        >
          <ChevronLeft size={20} />
          {done ? t("lastStep") : t("previous")}
        </button>
        {!done && (
          <button
            type="button"
            className="book-action"
            onClick={() => (last ? setPhase("finish") : go(index + 1))}
          >
            {last ? t("finishCooking") : t("nextStep")}
            {last ? <Check size={20} /> : <ChevronRight size={20} />}
          </button>
        )}
      </footer>
    </dialog>
  );
}
