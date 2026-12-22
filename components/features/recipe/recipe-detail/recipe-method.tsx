"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  CookingPot,
  ShoppingBasket,
  NotebookPen,
  Feather,
  Star,
} from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@khamudom/lumen-ui-react";
import { useShoppingAmounts } from "@/hooks/use-shopping-list";
import { servingBase, scaleIngredient, scaleInstruction, shoppingAmounts } from "@/lib/recipe-scaling";
import { RecipeFacts } from "./recipe-facts";
import { recipeMethod } from "@/lib/recipe-method";
import type { Recipe } from "@/types/recipe";
import { AddToList } from "../../cookbook/add-to-list";
import { Sprig } from "../../cookbook/masthead";
import { RecipeNotes } from "../../cookbook/recipe-notes";
import { MarkAsCooked } from "../../cookbook/cooking-history";
import { CookingMode } from "./cooking-mode";
import styles from "./recipe-detail.module.css";

const sections = [
  { id: "ingredients", label: "Ingredients", Icon: ShoppingBasket },
  { id: "instructions", label: "Instructions", Icon: NotebookPen },
  { id: "notes", label: "Notes", Icon: Feather },
  { id: "reviews", label: "Reviews", Icon: Star },
] as const;
const guestSections = sections.filter(({ id }) => id !== "notes");
type Section = (typeof sections)[number]["id"];

type Progress = {
  step: number;
  started: boolean;
  checked: string[];
  portions?: number;
};
const initial: Progress = { step: 0, started: false, checked: [] };

export function RecipeMethod({
  recipe,
  owner,
  reviews,
}: {
  recipe: Recipe;
  owner?: string;
  reviews: ReactNode;
}) {
  const router = useRouter();
  const hasRecipeNotes = !!recipe.notes?.trim();
  const tabs = owner || hasRecipeNotes ? sections : guestSections;
  const tabList = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Section>("ingredients");

  const cookingTab = active === "ingredients" || active === "instructions";

  useEffect(() => {
    function readHash() {
      if (owner && location.hash === "#history") {
        router.replace("/history?recipe=" + encodeURIComponent(recipe.id));
        return;
      }
      const hash =
        location.hash === "#public-reviews" ? "#reviews" : location.hash;
      const tab = tabs.find(({ id }) => hash === "#" + id);
      if (tab) {
        setActive(tab.id);
        tabList.current?.scrollIntoView({ block: "start" });
      } else if (!location.hash) {
        setActive("ingredients");
      }
    }
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, [tabs, router, owner, recipe.id]);

  function selectTab(id: Section) {
    setActive(id);
    window.history.replaceState(null, "", "#" + id);
  }

  function isSection(value: string): value is Section {
    return tabs.some(({ id }) => id === value);
  }

  const [progress, setProgress] = useState(initial);
  const base = servingBase(recipe.servings);
  const original = base?.count ?? 1;
  const portions = progress.portions ?? original;
  const factor = portions / original;
  const { ingredients: groups, instructions: directions } = recipeMethod(recipe);
  const shopping = useShoppingAmounts(owner, recipe.id);
  const lines = groups.flatMap((group) => group.ingredients);
  const instructions = directions.map((group) => ({
    ...group,
    instructions: group.instructions.map((text) =>
      scaleInstruction(text, factor, lines)
    ),
  }));
  const ingredients = groups.map((group) => ({
    ...group,
    ingredients: group.ingredients.map((line) => scaleIngredient(line, factor)),
  }));
  const steps = instructions.flatMap((group) =>
    group.instructions.map((text) => ({
      group: group.name === "Instructions" ? "" : group.name,
      text,
    }))
  );
  const total = ingredients.reduce(
    (n, group) => n + group.ingredients.length,
    0
  );
  const storageKey =
    "cook:" +
    JSON.stringify([owner, recipe.id, recipe.updatedAt, steps.length, total]);
  const [open, setOpen] = useState(false);
  const [finished, setFinished] = useState("");
  useEffect(() => {
    try {
      const data = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
      if (
        data &&
        Number.isInteger(data.step) &&
        data.step >= 0 &&
        data.step < Math.max(1, steps.length) &&
        (data.portions === undefined ||
          (Number.isFinite(data.portions) && data.portions > 0)) &&
        typeof data.started === "boolean" &&
        Array.isArray(data.checked) &&
        data.checked.every((id: unknown) => typeof id === "string")
      ) {
        setProgress(data);
      } else setProgress(initial);
    } catch {
      setProgress(initial);
    }
  }, [storageKey, steps.length]);
  function update(next: Progress) {
    setProgress(next);
    setFinished("");
    try {
      if (next.started || next.checked.length || next.portions)
        sessionStorage.setItem(storageKey, JSON.stringify(next));
      else sessionStorage.removeItem(storageKey);
    } catch {
      /* Cooking still works when browser storage is unavailable. */
    }
  }
  const start = () => {
    update({ ...progress, started: true });
    setOpen(true);
  };
  const checklist = ingredients.map((group, i) => (
    <div key={i}>
      {group.name && group.name !== "Ingredients" && <h3>{group.name}</h3>}
      <ul>
        {group.ingredients.map((ingredient, j) => {
          const id = i + "-" + j;
          const checked = progress.checked.includes(id);
          return (
            <li key={id}>
              <label>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    update({
                      ...progress,
                      checked: checked
                        ? progress.checked.filter((value) => value !== id)
                        : [...progress.checked, id],
                    })
                  }
                />
                <span>{ingredient}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  ));
  let number = 0;
  return (
    <>
      <RecipeFacts
        recipe={recipe}
        base={base}
        portions={portions}
        onChange={(value) => {
          update({ ...progress, portions: value === original ? undefined : value });
          shopping.mutate(shoppingAmounts(recipe.id, groups, value / original));
        }}
      />
      {shopping.isError && (
        <p role="alert" className={styles.scaling}>
          Couldn’t update shopping list amounts.
          <button
            type="button"
            onClick={() => shopping.mutate(shoppingAmounts(recipe.id, groups, factor))}
          >
            Retry
          </button>
        </p>
      )}
      {shopping.isSuccess && shopping.data > 0 && (
        <p role="status" className={styles.result}>Shopping list amounts updated.</p>
      )}
      <Tabs
        className={styles.method}
        value={active}
        onValueChange={(value) => {
          if (isSection(value)) selectTab(value);
        }}
      >
        <TabsList
          ref={tabList}
          className={styles.tabs}
          aria-label="Recipe sections"
        >
          {tabs.map(({ id, label, Icon }, index) => (
            <TabsTrigger
              key={id}
              value={id}
              id={"tab-" + id}
              tabIndex={active === id ? 0 : -1}
              onKeyDown={(event) => {
                let next;
                switch (event.key) {
                  case "ArrowRight":
                    next = (index + 1) % tabs.length;
                    break;
                  case "ArrowLeft":
                    next = (index + tabs.length - 1) % tabs.length;
                    break;
                  case "Home":
                    next = 0;
                    break;
                  case "End":
                    next = tabs.length - 1;
                    break;
                  default:
                    return;
                }
                event.preventDefault();
                selectTab(tabs[next].id);
                document
                  .getElementById("tab-" + tabs[next].id)
                  ?.focus({ preventScroll: true });
              }}
            >
              <Icon aria-hidden />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent
          value="ingredients"
          className={`${styles.spread} book-panel`}
          tabIndex={0}
        >
          <div className={styles.ingredientTitle}>
            <h2>Ingredients</h2>
            {!!total && (
              <AddToList
                recipe={recipe}
                groups={ingredients}
                checked={progress.checked}
              />
            )}
          </div>
          {total ? checklist : <p>No ingredients listed.</p>}
        </TabsContent>
        <TabsContent
          value="instructions"
          className={`${styles.spread} book-panel`}
          tabIndex={0}
        >
          <h2>Instructions</h2>
          {!steps.length && <p>No instructions listed.</p>}
          {instructions.map((group, i) => (
            <div key={i}>
              {group.name && group.name !== "Instructions" && (
                <h3>{group.name}</h3>
              )}
              <ol start={number + 1}>
                {group.instructions.map((text, j) => (
                  <li key={j}>
                    <span aria-hidden="true">{++number}</span>
                    {text}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </TabsContent>
        {(owner || hasRecipeNotes) && (
          <TabsContent value="notes" tabIndex={0}>
            <section id="notes" className={styles.recipeNotes}>
              <h2>Recipe Notes</h2>
              {hasRecipeNotes && (
                <div className={`book-panel ${styles.sourceNotes}`}>
                  <p>{recipe.notes}</p>
                </div>
              )}
              {owner && <RecipeNotes recipe={recipe} />}
            </section>
          </TabsContent>
        )}
        <TabsContent value="reviews" tabIndex={0}>
          {reviews}
        </TabsContent>
      </Tabs>
      {cookingTab && (!!steps.length || !!owner) && (
        <div className={styles.start}>
          <Sprig />
          {!!steps.length && (
            <button
              type="button"
              className="book-action"
              onClick={start}
              aria-haspopup="dialog"
            >
              <CookingPot aria-hidden />
              {progress.started ? "Resume Cooking" : "Start Cooking"}
              <ChevronRight aria-hidden />
            </button>
          )}
          {owner && <MarkAsCooked recipe={recipe} />}
          <Sprig />
        </div>
      )}
      {cookingTab && finished && (
        <p role="status" className={styles.result}>
          {finished}
        </p>
      )}
      {open && steps.length > 0 && (
        <CookingMode
          recipe={recipe}
          yieldLabel={base ? `Serves ${portions}` : `${portions} ${portions === 1 ? "batch" : "batches"}`}
          signedIn={!!owner}
          steps={steps}
          index={progress.step}
          go={(step) => update({ ...progress, step })}
          checklist={total ? checklist : null}
          checked={progress.checked.length}
          total={total}
          pause={() => setOpen(false)}
          finish={(saved) => {
            update(initial);
            setOpen(false);
            setFinished(
              saved
                ? "Saved to cooking history."
                : "Cooking complete. Enjoy your meal!"
            );
          }}
        />
      )}
    </>
  );
}
