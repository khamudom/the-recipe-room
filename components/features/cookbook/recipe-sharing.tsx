"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Dialog } from "@khamudom/lumen-ui-react";
import {
  Share,
  Copy,
  Link2,
  Download,
  LockKeyhole,
  BookOpen,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import type { Recipe } from "@/types/recipe";
import { publicRecipeUrl, recipeText } from "@/lib/recipe-share";
import { FavoriteButton } from "./organizer-controls";
import { Sprig } from "./masthead";
import styles from "./recipe-sharing.module.css";
import { useTranslations } from "next-intl";

export function RecipeSharing({ recipe }: { recipe: Recipe }) {
  const t = useTranslations("RecipeSharing");
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const url = publicRecipeUrl(recipe);
  const allowed = !!url || (!!user && user.id === recipe.userId);
  return (
    <div className={styles.tools} role="group" aria-label={t("recipeActions")}>
      <FavoriteButton recipe={recipe} compact />
      {allowed && (
        <button
          aria-label={t("shareRecipe")}
          title={t("shareRecipe")}
          aria-haspopup="dialog"
          type="button"
          onClick={() => setOpen(true)}
        >
          <Share size={21} aria-hidden />
        </button>
      )}
      {allowed && open && (
        <ShareDialog
          key={url ?? "private"}
          recipe={recipe}
          url={url}
          close={() => setOpen(false)}
        />
      )}
    </div>
  );
}

function ShareDialog({
  recipe,
  url,
  close,
}: {
  recipe: Recipe;
  url: string | null;
  close: () => void;
}) {
  const t = useTranslations("RecipeSharing");
  const [link, setLink] = useState(!!url);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const preview = useRef<HTMLTextAreaElement>(null);
  const content = link && url ? url : recipeText(recipe, {
    serves: t("text.serves"),
    prep: t("text.prep"),
    cook: t("text.cook"),
    ingredients: t("text.ingredients"),
    instructions: t("text.instructions"),
    recipeNotes: t("text.recipeNotes"),
    originalInstagramPost: t("text.originalInstagramPost"),
    originalRecipe: t("text.originalRecipe"),
  });
  const payload: ShareData = link
    ? { title: recipe.title, url: content }
    : { title: recipe.title, text: content };
  const native =
    typeof navigator.share === "function" &&
    (!navigator.canShare || navigator.canShare(payload));
  async function copy() {
    setBusy(true);
    try {
      await navigator.clipboard.writeText(content);
      setMessage(link ? t("linkCopied") : t("recipeCopied"));
    } catch {
      preview.current?.focus();
      preview.current?.select();
      setMessage(t("copySelected"));
    } finally {
      setBusy(false);
    }
  }
  async function send() {
    setBusy(true);
    setMessage("");
    try {
      await navigator.share(payload);
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        setMessage(t("shareError"));
    } finally {
      setBusy(false);
    }
  }
  function download() {
    const file = URL.createObjectURL(
      new Blob([content], { type: "text/plain;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = file;
    anchor.download =
      (recipe.title
        .replace(/[^\p{L}\p{N} -]/gu, "")
        .trim()
        .slice(0, 80) || t("fileName")) + ".txt";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(file), 1000);
  }
  return (
    <Dialog
      open
      heading={t("shareRecipe")}
      onOpenChange={(value) => {
        if (!value) close();
      }}
    >
      <div className={styles.dialog}>
        <div className={styles.cover}>
          <Image
            src={recipe.image || "/assets/cookbook/room.webp"}
            alt=""
            loading="eager"
            width={90}
            height={90}
          />
          <div>
            <strong>{recipe.title}</strong>
            <Sprig />
          </div>
        </div>
        {url ? (
          <div
            className={styles.switcher}
            role="group"
            aria-label={t("shareFormat")}
          >
            <button
              type="button"
              disabled={busy}
              aria-pressed={link}
              onClick={() => {
                setLink(true);
                setMessage("");
              }}
            >
              <Link2 size={18} />
              {t("link")}
            </button>
            <button
              type="button"
              disabled={busy}
              aria-pressed={!link}
              onClick={() => {
                setLink(false);
                setMessage("");
              }}
            >
              <BookOpen size={18} />
              {t("recipeText")}
            </button>
          </div>
        ) : (
          <p className={styles.private}>
            <LockKeyhole size={19} aria-hidden />
            {t("privateCopy")}
          </p>
        )}
        {url && (
          <p>
            {link
              ? t("publicLink")
              : t("sendCopy")}
          </p>
        )}
        <textarea
          key={String(link)}
          ref={preview}
          readOnly
          rows={link ? 2 : 7}
          value={content}
          aria-label={link ? t("recipeLink") : t("recipeText")}
          onFocus={(event) => event.target.select()}
        />
        <small>
          {t("privateData")}
        </small>
        <div className={styles.buttons}>
          {native && (
            <button
              type="button"
              className="book-action"
              disabled={busy}
              onClick={send}
            >
              <Share size={18} />
              {t("share")}
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            className={native ? undefined : "book-action"}
            onClick={copy}
          >
            <Copy size={18} />
            {link ? t("copyLink") : t("copyRecipe")}
          </button>
          {!link && (
            <button type="button" disabled={busy} onClick={download}>
              <Download size={18} />
              {t("downloadText")}
            </button>
          )}
        </div>
        <div role="status">{message}</div>
      </div>
    </Dialog>
  );
}
