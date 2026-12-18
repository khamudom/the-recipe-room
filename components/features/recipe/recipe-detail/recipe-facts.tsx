import { Clock, CookingPot, Minus, Plus, Users } from "lucide-react";
import type { servingBase } from "@/lib/recipe-scaling";
import type { Recipe } from "@/types/recipe";
import styles from "./recipe-detail.module.css";

interface Props {
  recipe: Recipe;
  base: ReturnType<typeof servingBase>;
  portions: number;
  onChange: (value: number) => void;
}

export function RecipeFacts({ recipe, base, portions, onChange }: Props) {
  const original = base?.count ?? 1;
  const step = base ? 1 : 0.5;
  const unit = base ? "servings" : "batches";
  const adjusted = portions !== original;
  return (
    <>
      <dl className={styles.facts}>
        <div className={styles.yield}>
          <dt>
            <Users size={19} aria-hidden />
            {base ? "Servings" : "Batches"}
          </dt>
          <dd className={styles.stepper}>
            <button
              type="button"
              aria-label={`Decrease ${unit}`}
              disabled={portions <= step}
              onClick={() => onChange(portions - step)}
            >
              <Minus aria-hidden size={18} />
            </button>
            <output aria-label={unit}>{portions}</output>
            <button
              type="button"
              aria-label={`Increase ${unit}`}
              onClick={() => onChange(portions + step)}
            >
              <Plus aria-hidden size={18} />
            </button>
          </dd>
        </div>
        {recipe.prepTime && (
          <div>
            <dt><Clock size={19} aria-hidden /> Prep</dt>
            <dd>{recipe.prepTime}</dd>
          </div>
        )}
        {recipe.cookTime && (
          <div>
            <dt><CookingPot size={19} aria-hidden /> Cook</dt>
            <dd>{recipe.cookTime}</dd>
          </div>
        )}
      </dl>
      {(adjusted || base?.range || (!base && recipe.servings)) && (
        <div className={styles.scaling}>
          {base?.range && <span>Using {original} servings for “{recipe.servings}”.</span>}
          {!base && recipe.servings && <span>One batch makes {recipe.servings}.</span>}
          {adjusted && (
            <>
              <span>Times and temperatures stay the same.</span>
              <button type="button" onClick={() => onChange(original)}>
                Reset to {original} {base ? (original === 1 ? "serving" : "servings") : "batch"}
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
