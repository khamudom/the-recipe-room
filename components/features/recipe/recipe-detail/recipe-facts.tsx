import { Clock, CookingPot, Minus, Plus, Users } from "lucide-react";
import type { servingBase } from "@/lib/recipe-scaling";
import type { Recipe } from "@/types/recipe";
import styles from "./recipe-detail.module.css";
import { useTranslations } from "next-intl";

interface Props {
  recipe: Recipe;
  base: ReturnType<typeof servingBase>;
  portions: number;
  onChange: (value: number) => void;
}

export function RecipeFacts({ recipe, base, portions, onChange }: Props) {
  const t = useTranslations("RecipeFacts");
  const original = base?.count ?? 1;
  const step = base ? 1 : 0.5;
  const unit = base ? t("servingsLower") : t("batchesLower");
  const adjusted = portions !== original;
  return (
    <>
      <dl className={styles.facts}>
        <div className={styles.yield}>
          <dt>
            <Users size={19} aria-hidden />
            {base ? t("servings") : t("batches")}
          </dt>
          <dd className={styles.stepper}>
            <button
              type="button"
              aria-label={t("decrease", { unit })}
              disabled={portions <= step}
              onClick={() => onChange(portions - step)}
            >
              <Minus aria-hidden size={18} />
            </button>
            <output aria-label={unit}>{portions}</output>
            <button
              type="button"
              aria-label={t("increase", { unit })}
              onClick={() => onChange(portions + step)}
            >
              <Plus aria-hidden size={18} />
            </button>
          </dd>
        </div>
        {recipe.prepTime && (
          <div>
            <dt><Clock size={19} aria-hidden /> {t("prep")}</dt>
            <dd>{recipe.prepTime}</dd>
          </div>
        )}
        {recipe.cookTime && (
          <div>
            <dt><CookingPot size={19} aria-hidden /> {t("cook")}</dt>
            <dd>{recipe.cookTime}</dd>
          </div>
        )}
      </dl>
      {(adjusted || base?.range || (!base && recipe.servings)) && (
        <div className={styles.scaling}>
          {base?.range && <span>{t("range", { count: original, servings: recipe.servings })}</span>}
          {!base && recipe.servings && <span>{t("batchMakes", { servings: recipe.servings })}</span>}
          {adjusted && (
            <>
              <span>{t("timesUnchanged")}</span>
              <button type="button" onClick={() => onChange(original)}>
                {base
                  ? t("resetServings", { count: original })
                  : t("resetBatch", { count: original })}
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
