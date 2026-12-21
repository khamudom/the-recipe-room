/**
 * RecipeForm Component
 *
 * A comprehensive form component for creating and editing recipes. Features include:
 * - Manual recipe entry with all standard fields (title, ingredients, instructions, etc.)
 * - AI-powered recipe extraction from images
 * - Image upload and preview functionality
 * - Dynamic ingredient and instruction management (add/remove fields)
 * - Ingredient grouping functionality
 * - Admin-only featured recipe toggle
 * - Form validation and submission handling
 */

"use client";

import { noteLimit } from "@/hooks/use-recipe-notes";
import { Chapter } from "../../cookbook/chapter";
import type React from "react";
import { useState, useRef, useEffect } from "react";
import {
  Plus,
  X,
  ScanLine,
  Instagram,
  Globe,
  Feather,
  ShoppingBasket,
  NotebookPen,
  Save,
  FolderPlus,
  Users,
  ChefHat,
  CookingPot,
} from "lucide-react";
import type {
  Recipe,
  AIRecipeAnalysisResult,
  IngredientGroup,
  InstructionGroup,
} from "@/types/recipe";
import { AIRecipeAnalyzer } from "@/components/features/ai-recipe-analyzer/ai-recipe-analyzer";
import { InstagramRecipeImporter } from "@/components/features/instagram-recipe-importer/instagram-recipe-importer";
import { normalizeInstagramUrl } from "@/lib/instagram-url";
import { normalizeRecipeWebsiteUrl } from "@/lib/recipe-website-url";
import { MAX_RECIPE_NOTES_LENGTH, normalizeRecipeNotes } from "@/lib/recipe-notes";
import { URLRecipeExtractor } from "@/components/features/url-recipe-extractor/url-recipe-extractor";
import { isRecipeAdministrator } from "@/lib/admin-access";
import { useAuth } from "@/lib/auth-context";
import styles from "./recipe-form.module.css";
import { PhotoUploader } from "@/components/ui/photo-uploader/photo-uploader";
import type { ImageSource } from "@/lib/image-intake";
import { prepareCapturedPhoto } from "@/lib/recipe-photo";
import {
  Button,
  Input,
  Label,
  Select,
  Switch,
  Textarea,
} from "@khamudom/lumen-ui-react";
import {
  uploadImageToSupabase,
  deleteImageFromSupabase,
  isBase64Image,
} from "@/lib/image-upload";

const CATEGORY_OPTIONS = [
  { value: "Appetizer", label: "Appetizer" },
  { value: "Breakfast", label: "Breakfast" },
  { value: "Lunch", label: "Lunch" },
  { value: "Dinner", label: "Dinner" },
  { value: "Side Dish", label: "Side Dish" },
  { value: "Dessert", label: "Dessert" },
  { value: "Snack", label: "Snack" },
  { value: "Beverage", label: "Beverage" },
];

interface RecipeFormProps {
  recipe?: Recipe | null;
  onSubmit: (
    recipe: Omit<Recipe, "id" | "createdAt" | "userId" | "slug">,
    privateNote?: string,
  ) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
  saveFailed?: boolean;
  catalogMode?: boolean;
}

export function RecipeForm({
  recipe,
  onSubmit,
  onCancel,
  isSubmitting = false,
  saveFailed,
  catalogMode = false,
}: RecipeFormProps) {
  const { user } = useAuth();
  const [privateNote, setPrivateNote] = useState("");
  const isAdmin = isRecipeAdministrator(user);

  // Initialize ingredient groups from existing recipe or create default structure
  const initializeIngredientGroups = (): IngredientGroup[] => {
    if (recipe?.ingredientGroups && recipe.ingredientGroups.length > 0) {
      return recipe.ingredientGroups;
    }

    // If recipe has old ingredients array, convert to a default group
    if (recipe?.ingredients && recipe.ingredients.length > 0) {
      return [
        {
          name: "Ingredients",
          ingredients: recipe.ingredients.filter((ing) => ing.trim()),
          sortOrder: 0,
        },
      ];
    }

    // Default empty group
    return [
      {
        name: "Ingredients",
        ingredients: [""],
        sortOrder: 0,
      },
    ];
  };

  // Initialize instruction groups from existing recipe or create default structure
  const initializeInstructionGroups = (): InstructionGroup[] => {
    if (recipe?.instructionGroups && recipe.instructionGroups.length > 0) {
      return recipe.instructionGroups;
    }

    // If recipe has old instructions array, convert to a default group
    if (recipe?.instructions && recipe.instructions.length > 0) {
      return [
        {
          name: "Instructions",
          instructions: recipe.instructions.filter((inst) => inst.trim()),
          sortOrder: 0,
        },
      ];
    }

    // Default empty group
    return [
      {
        name: "Instructions",
        instructions: [""],
        sortOrder: 0,
      },
    ];
  };

  const [formData, setFormData] = useState({
    title: recipe?.title || "",
    description: recipe?.description || "",
    notes: recipe?.notes || "",
    instagramUrl: recipe?.instagramUrl,
    sourceUrl: recipe?.sourceUrl,
    ingredients: recipe?.ingredients || [""], // Keep for backward compatibility
    ingredientGroups: initializeIngredientGroups(),
    instructions: recipe?.instructions || [""], // Keep for backward compatibility
    instructionGroups: initializeInstructionGroups(),
    prepTime: recipe?.prepTime || "",
    cookTime: recipe?.cookTime || "",
    servings: recipe?.servings || "",
    category: recipe?.category || "",
    image: recipe?.image || "",
    imagePath: recipe?.imagePath || "",
    isPublic: catalogMode || !!recipe?.isPublic,
    featured: recipe?.featured || false,
    featuredOrder: recipe?.featuredOrder || undefined,
  });

  const [showAIAnalyzer, setShowAIAnalyzer] = useState(false);
  const [showInstagramImporter, setShowInstagramImporter] = useState(false);
  const [showWebsiteImporter, setShowWebsiteImporter] = useState(false);
  const [importNotice, setImportNotice] = useState("");
  const [instagramSourceError, setInstagramSourceError] = useState("");
  const [websiteSourceError, setWebsiteSourceError] = useState("");
  const returnFocusRef = useRef<"title" | "instagram-import-button" | "website-import-button" | null>(null);

  useEffect(() => {
    if (!showInstagramImporter && !showWebsiteImporter && returnFocusRef.current) {
      document.getElementById(returnFocusRef.current)?.focus();
      returnFocusRef.current = null;
    }
  }, [showInstagramImporter, showWebsiteImporter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingImage || isSubmitting) return;
    if (!formData.title.trim() || !formData.category) {
      document
        .getElementById(formData.title.trim() ? "category" : "title")
        ?.focus();
      return;
    }

    const instagramUrl = formData.instagramUrl?.trim();
    const normalizedSource = instagramUrl
      ? normalizeInstagramUrl(instagramUrl)
      : null;
    if (instagramUrl && !normalizedSource) {
      setInstagramSourceError(
        "Enter a valid Instagram post or Reel link, or clear this field.",
      );
      document.getElementById("instagram-recipe-source")?.focus();
      return;
    }

    const websiteUrl = formData.sourceUrl?.trim();
    const normalizedWebsite = websiteUrl ? normalizeRecipeWebsiteUrl(websiteUrl) : null;
    if (websiteUrl && !normalizedWebsite) {
      setWebsiteSourceError("Enter a valid HTTPS recipe link, or clear this field.");
      document.getElementById("website-recipe-source")?.focus();
      return;
    }

    // Filter out empty ingredients from all groups
    const filteredGroups = formData.ingredientGroups
      .map((group) => ({
        ...group,
        ingredients: group.ingredients.filter((ing) => ing.trim()),
      }))
      .filter((group) => group.ingredients.length > 0);

    // Filter out empty instructions from all groups
    const filteredInstructionGroups = formData.instructionGroups
      .map((group) => ({
        ...group,
        instructions: group.instructions.filter((inst) => inst.trim()),
      }))
      .filter((group) => group.instructions.length > 0);

    // Flatten ingredients for backward compatibility
    const flattenedIngredients = filteredGroups.flatMap(
      (group) => group.ingredients,
    );

    // Flatten instructions for backward compatibility
    const flattenedInstructions = filteredInstructionGroups.flatMap(
      (group) => group.instructions,
    );

    onSubmit(
      {
        ...formData,
        isPublic: catalogMode || formData.isPublic,
        notes: normalizeRecipeNotes(formData.notes) || (recipe?.notes ? "" : undefined),
        instagramUrl: normalizedSource || (recipe?.instagramUrl ? "" : undefined),
        sourceUrl: normalizedWebsite || (recipe?.sourceUrl ? "" : undefined),
        imagePath: formData.imagePath || (recipe?.imagePath ? "" : undefined),
        ingredients: flattenedIngredients,
        ingredientGroups: filteredGroups,
        instructions: flattenedInstructions,
        instructionGroups: filteredInstructionGroups,
      },
      catalogMode ? "" : privateNote.trim(),
    );
  };

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const handleImageUpload = async (file: File, source: ImageSource) => {
    // Camera originals may use device-specific formats. Convert them before
    // uploading so the stored cover can be displayed cross-browser.
    if (source === "camera") {
      const data = await prepareCapturedPhoto(file);
      const blob = await (await fetch(data)).blob();
      file = new File([blob], "recipe-photo.jpg", { type: "image/jpeg" });
    }
    const uploadResult = await uploadImageToSupabase(file);
    if (uploadResult.error) {
      throw new Error("Failed to upload image. Please try again.");
    }

    // Only discard an unsaved upload. The persisted cover belongs to the
    // original recipe until the edit mutation succeeds.
    if (
      formData.imagePath &&
      formData.imagePath !== recipe?.imagePath &&
      !isBase64Image(formData.image)
    ) {
      await deleteImageFromSupabase(formData.imagePath);
    }
    setFormData((prev) => ({
      ...prev,
      image: uploadResult.url,
      imagePath: uploadResult.path,
    }));
  };

  const removeImage = async () => {
    // Only discard an unsaved upload; persisted photos are removed on save.
    if (
      formData.imagePath &&
      formData.imagePath !== recipe?.imagePath &&
      !isBase64Image(formData.image)
    ) {
      await deleteImageFromSupabase(formData.imagePath);
    }
    setFormData((prev) => ({ ...prev, image: "", imagePath: "" }));
  };

  // Ingredient group management
  const addIngredientGroup = () => {
    setFormData((prev) => ({
      ...prev,
      ingredientGroups: [
        ...prev.ingredientGroups,
        {
          name: `Group ${prev.ingredientGroups.length + 1}`,
          ingredients: [""],
          sortOrder: prev.ingredientGroups.length,
        },
      ],
    }));
  };

  const removeIngredientGroup = (groupIndex: number) => {
    setFormData((prev) => ({
      ...prev,
      ingredientGroups: prev.ingredientGroups.filter(
        (_, i) => i !== groupIndex,
      ),
    }));
  };

  const updateIngredientGroupName = (groupIndex: number, name: string) => {
    setFormData((prev) => ({
      ...prev,
      ingredientGroups: prev.ingredientGroups.map((group, i) =>
        i === groupIndex ? { ...group, name } : group,
      ),
    }));
  };

  const addIngredientToGroup = (groupIndex: number) => {
    setFormData((prev) => ({
      ...prev,
      ingredientGroups: prev.ingredientGroups.map((group, i) =>
        i === groupIndex
          ? { ...group, ingredients: [...group.ingredients, ""] }
          : group,
      ),
    }));
  };

  const removeIngredientFromGroup = (
    groupIndex: number,
    ingredientIndex: number,
  ) => {
    setFormData((prev) => ({
      ...prev,
      ingredientGroups: prev.ingredientGroups.map((group, i) =>
        i === groupIndex
          ? {
              ...group,
              ingredients: group.ingredients.filter(
                (_, j) => j !== ingredientIndex,
              ),
            }
          : group,
      ),
    }));
  };

  const updateIngredientInGroup = (
    groupIndex: number,
    ingredientIndex: number,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      ingredientGroups: prev.ingredientGroups.map((group, i) =>
        i === groupIndex
          ? {
              ...group,
              ingredients: group.ingredients.map((ing, j) =>
                j === ingredientIndex ? value : ing,
              ),
            }
          : group,
      ),
    }));
  };

  // Instruction group management
  const addInstructionGroup = () => {
    setFormData((prev) => ({
      ...prev,
      instructionGroups: [
        ...prev.instructionGroups,
        {
          name: `Group ${prev.instructionGroups.length + 1}`,
          instructions: [""],
          sortOrder: prev.instructionGroups.length,
        },
      ],
    }));
  };

  const removeInstructionGroup = (groupIndex: number) => {
    setFormData((prev) => ({
      ...prev,
      instructionGroups: prev.instructionGroups.filter(
        (_, i) => i !== groupIndex,
      ),
    }));
  };

  const updateInstructionGroupName = (groupIndex: number, name: string) => {
    setFormData((prev) => ({
      ...prev,
      instructionGroups: prev.instructionGroups.map((group, i) =>
        i === groupIndex ? { ...group, name } : group,
      ),
    }));
  };

  const addInstructionToGroup = (groupIndex: number) => {
    setFormData((prev) => ({
      ...prev,
      instructionGroups: prev.instructionGroups.map((group, i) =>
        i === groupIndex
          ? { ...group, instructions: [...group.instructions, ""] }
          : group,
      ),
    }));
  };

  const removeInstructionFromGroup = (
    groupIndex: number,
    instructionIndex: number,
  ) => {
    setFormData((prev) => ({
      ...prev,
      instructionGroups: prev.instructionGroups.map((group, i) =>
        i === groupIndex
          ? {
              ...group,
              instructions: group.instructions.filter(
                (_, j) => j !== instructionIndex,
              ),
            }
          : group,
      ),
    }));
  };

  const updateInstructionInGroup = (
    groupIndex: number,
    instructionIndex: number,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      instructionGroups: prev.instructionGroups.map((group, i) =>
        i === groupIndex
          ? {
              ...group,
              instructions: group.instructions.map((inst, j) =>
                j === instructionIndex ? value : inst,
              ),
            }
          : group,
      ),
    }));
  };

  const handleAIAnalysisComplete = (recipeData: AIRecipeAnalysisResult) => {
    // Handle both old ingredients array and new ingredient groups
    let ingredientGroups: IngredientGroup[] = [];

    if (recipeData.ingredientGroups && recipeData.ingredientGroups.length > 0) {
      ingredientGroups = recipeData.ingredientGroups;
    } else if (recipeData.ingredients && recipeData.ingredients.length > 0) {
      // Convert old ingredients array to a default group
      const dedupedIngredients = deduplicateIngredients(recipeData.ingredients);
      ingredientGroups = [
        {
          name: "Ingredients",
          ingredients: dedupedIngredients,
          sortOrder: 0,
        },
      ];
    } else {
      ingredientGroups = [
        {
          name: "Ingredients",
          ingredients: [""],
          sortOrder: 0,
        },
      ];
    }

    // Handle both old instructions array and new instruction groups
    let instructionGroups: InstructionGroup[] = [];

    if (
      recipeData.instructionGroups &&
      recipeData.instructionGroups.length > 0
    ) {
      instructionGroups = recipeData.instructionGroups;
    } else if (recipeData.instructions && recipeData.instructions.length > 0) {
      // Convert old instructions array to a default group
      instructionGroups = [
        {
          name: "Instructions",
          instructions: recipeData.instructions.filter((inst) => inst.trim()),
          sortOrder: 0,
        },
      ];
    } else {
      instructionGroups = [
        {
          name: "Instructions",
          instructions: [""],
          sortOrder: 0,
        },
      ];
    }

    setFormData({
      title: recipeData.title || "",
      description: recipeData.description || "",
      notes: normalizeRecipeNotes(recipeData.notes),
      instagramUrl: recipeData.instagramUrl,
      sourceUrl: recipeData.sourceUrl,
      ingredients: recipeData.ingredients || [""],
      ingredientGroups,
      instructions: recipeData.instructions || [""],
      instructionGroups,
      prepTime: recipeData.prepTime || "",
      cookTime: recipeData.cookTime || "",
      servings: recipeData.servings || "",
      category: recipeData.category || "",
      image: recipeData.image || formData.image,
      imagePath: recipeData.imagePath || formData.imagePath, // Use AI result or preserve existing
      isPublic: formData.isPublic,
      featured: formData.featured, // Preserve the featured setting
      featuredOrder: formData.featuredOrder, // Preserve the featured order
    });
    setShowAIAnalyzer(false);
    setInstagramSourceError("");
    setWebsiteSourceError("");
    if (recipeData.instagramUrl || recipeData.sourceUrl) {
      const missing = [
        !recipeData.ingredients?.length && "ingredients",
        !recipeData.instructions?.length && "instructions",
        !recipeData.category && "category",
        !recipeData.servings && "servings",
        !recipeData.prepTime && "prep time",
        !recipeData.cookTime && "cook time",
      ].filter(Boolean);
      setImportNotice(
        `Recipe imported from ${recipeData.instagramUrl ? "Instagram" : "a website"}. Review the details before saving.` +
          (recipeData.notes ? " Supplemental recipe notes are ready to review below the description." : "") +
          (missing.length ? ` Check these missing details: ${missing.join(", ")}.` : ""),
      );
      returnFocusRef.current = "title";
      setShowInstagramImporter(false);
      setShowWebsiteImporter(false);
    } else {
      setImportNotice("");
    }
  };

  const deduplicateIngredients = (ingredients: string[]): string[] => {
    // Deduplicate ingredients (case-insensitive, preserves first occurrence's original casing)
    const seen = new Map<string, string>();
    ingredients.forEach((ing) => {
      const key = ing.trim().toLowerCase();
      if (key && !seen.has(key)) {
        seen.set(key, ing.trim());
      }
    });
    let dedupedIngredients = Array.from(seen.values());

    // Remove ingredients that are substrings of other ingredients (case-insensitive, with a small length buffer)
    dedupedIngredients = dedupedIngredients.filter((ing, idx, arr) => {
      const ingLower = ing.toLowerCase();
      return !arr.some(
        (other, otherIdx) =>
          otherIdx !== idx &&
          other.toLowerCase().includes(ingLower) &&
          other.length > ing.length + 3, // allow for "olive oil" vs "4 tablespoons olive oil"
      );
    });

    return dedupedIngredients;
  };

  const handleAIAnalyzerCancel = () => {
    setShowAIAnalyzer(false);
  };

  // Show AI analyzer if enabled
  if (showAIAnalyzer) {
    return (
      <div className="book-page">
        <Chapter />
        <AIRecipeAnalyzer
          onAnalysisComplete={handleAIAnalysisComplete}
          onCancel={handleAIAnalyzerCancel}
        />
      </div>
    );
  }

  if (showInstagramImporter) {
    return (
      <div className="book-page">
        <Chapter />
        <InstagramRecipeImporter
          onImportComplete={handleAIAnalysisComplete}
          onCancel={() => {
            returnFocusRef.current = "instagram-import-button";
            setShowInstagramImporter(false);
          }}
        />
      </div>
    );
  }

  if (showWebsiteImporter) {
    return (
      <div className="book-page">
        <Chapter />
        <URLRecipeExtractor
          onExtractionComplete={handleAIAnalysisComplete}
          onCancel={() => {
            returnFocusRef.current = "website-import-button";
            setShowWebsiteImporter(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className={`book-page ${styles.editor}`}>
      <div className="book-width">
        <Chapter onBack={recipe || catalogMode ? onCancel : undefined} />
        <section className="book-sheet">
          <header className={styles.heading}>
            <h1>
              <Feather aria-hidden="true" />
              {catalogMode ? (recipe ? "Edit Public Recipe" : "Create Public Recipe") : (recipe ? "Edit Recipe" : "Create Recipe")}
            </h1>
            <p>
              {recipe
                ? "Make this recipe your own."
                : "Add a new recipe to your personal collection."}
            </p>
          </header>
          <form onSubmit={handleSubmit} className={styles.form}>
            {importNotice && (
              <p role="status" className={styles.importNotice}>
                {importNotice}
              </p>
            )}
            <div className={styles.intro}>
              <PhotoUploader
                image={formData.image}
                disabled={isSubmitting}
                onPhoto={handleImageUpload}
                onRemove={removeImage}
                onBusyChange={setIsUploadingImage}
              />
              <div className={styles.fields}>
                <div className={styles.inputGrid}>
                  <Input
                    id="title"
                    label="Recipe Title"
                    pattern={String.raw`.*\S.*`}
                    title="Enter a recipe title"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                    placeholder="e.g., Chicken Alfredo"
                    className={styles.inputGroup}
                    required
                  />
                  <Select
                    id="category"
                    label="Category"
                    value={formData.category}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                    placeholder="Select category"
                    options={CATEGORY_OPTIONS}
                    className={styles.inputGroup}
                    required
                  />
                </div>

                {catalogMode ? (
                  <p>Public recipe — visible to everyone, including guests.</p>
                ) : isAdmin ? (
                  <Switch
                    id="isPublic"
                    checked={formData.isPublic}
                    onChange={(e) => setFormData((prev) => ({
                      ...prev,
                      isPublic: e.target.checked,
                      featured: e.target.checked && prev.featured,
                      featuredOrder: e.target.checked ? prev.featuredOrder : undefined,
                    }))}
                    label="Public recipe"
                    helperText="Everyone can see this recipe, including guests. Turn off to keep it private."
                    className={styles.inputGroup}
                  />
                ) : (
                  <p>Private recipe — only you can see it.</p>
                )}
                {/* Admin-only featured recipe toggle */}
                {isAdmin && formData.isPublic && (
                  <Switch
                    id="featured"
                    checked={formData.featured}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        featured: e.target.checked,
                      }))
                    }
                    label={formData.featured ? "Featured" : "Mark as featured"}
                    helperText="Featured recipes appear on the homepage"
                    className={styles.inputGroup}
                  />
                )}

                {/* Admin-only featured order input */}
                {isAdmin && formData.isPublic && formData.featured && (
                  <Input
                    id="featuredOrder"
                    type="number"
                    min={1}
                    label="Featured Order"
                    value={formData.featuredOrder || ""}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        featuredOrder: e.target.value
                          ? parseInt(e.target.value)
                          : undefined,
                      }))
                    }
                    placeholder="e.g., 1 (first), 2 (second), etc."
                    helperText="Lower numbers appear first. Leave empty for default order."
                    className={styles.inputGroup}
                  />
                )}

                <div className={styles.metaGrid}>
                  <div className={styles.metaField}>
                    <Label htmlFor="servings" className={styles.metaLabel}>
                      <Users aria-hidden="true" /> Servings
                    </Label>
                    <Input
                      id="servings"
                      type="text"
                      value={formData.servings}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          servings: e.target.value,
                        }))
                      }
                      placeholder="4–6"
                      className={styles.inputGroup}
                    />
                  </div>

                  <div className={styles.metaField}>
                    <Label htmlFor="prepTime" className={styles.metaLabel}>
                      <ChefHat aria-hidden="true" /> Prep Time
                    </Label>
                    <Input
                      id="prepTime"
                      value={formData.prepTime}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          prepTime: e.target.value,
                        }))
                      }
                      placeholder="30 min"
                      className={styles.inputGroup}
                    />
                  </div>
                  <div className={styles.metaField}>
                    <Label htmlFor="cookTime" className={styles.metaLabel}>
                      <CookingPot aria-hidden="true" /> Cook Time
                    </Label>
                    <Input
                      id="cookTime"
                      value={formData.cookTime}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          cookTime: e.target.value,
                        }))
                      }
                      placeholder="45 min"
                      className={styles.inputGroup}
                    />
                  </div>
                </div>
              </div>
            </div>
            {!recipe && (
              <div className={styles.importActions}>
                <button
                  type="button"
                  className={styles.scan}
                  disabled={isUploadingImage || isSubmitting}
                  onClick={() => {
                    setShowAIAnalyzer(true);
                    window.scrollTo(0, 0);
                  }}
                >
                  <ScanLine aria-hidden="true" /> Import a recipe from photos
                </button>
                <button
                  id="instagram-import-button"
                  type="button"
                  className={styles.scan}
                  disabled={isUploadingImage || isSubmitting}
                  onClick={() => {
                    setShowInstagramImporter(true);
                    window.scrollTo(0, 0);
                  }}
                >
                  <Instagram aria-hidden="true" /> Import from Instagram
                </button>
                <button
                  id="website-import-button"
                  type="button"
                  className={styles.scan}
                  disabled={isUploadingImage || isSubmitting}
                  onClick={() => {
                    setShowWebsiteImporter(true);
                    window.scrollTo(0, 0);
                  }}
                >
                  <Globe aria-hidden="true" /> Import from a website
                </button>
              </div>
            )}
            {formData.instagramUrl !== undefined && (
              <Input
                id="instagram-recipe-source"
                type="url"
                label="Original Instagram post (optional)"
                value={formData.instagramUrl}
                onChange={(e) => {
                  setInstagramSourceError("");
                  setFormData((prev) => ({ ...prev, instagramUrl: e.target.value }));
                }}
                error={instagramSourceError || undefined}
                maxLength={2048}
                className={styles.inputGroup}
              />
            )}
            {formData.sourceUrl !== undefined && (
              <Input
                id="website-recipe-source"
                type="url"
                label="Original recipe website (optional)"
                value={formData.sourceUrl}
                onChange={(e) => {
                  setWebsiteSourceError("");
                  setFormData((prev) => ({ ...prev, sourceUrl: e.target.value }));
                }}
                error={websiteSourceError || undefined}
                maxLength={2048}
                className={styles.inputGroup}
              />
            )}
            <div className={styles.columns}>
              {/* Ingredients - Grouped with add/remove functionality */}
              <div className="book-panel">
                <div className={styles.cardHeader}>
                  <h2>
                    <ShoppingBasket /> Ingredients
                  </h2>
                </div>
                <div className={styles.cardContent}>
                  {formData.ingredientGroups.map((group, groupIndex) => (
                    <div key={groupIndex} className={styles.ingredientGroup}>
                      <div className={styles.groupHeader}>
                        <input
                          aria-label={`Ingredient group ${groupIndex + 1} name`}
                          value={group.name}
                          onChange={(e) =>
                            updateIngredientGroupName(
                              groupIndex,
                              e.target.value,
                            )
                          }
                          placeholder="Group name (e.g., 'Avocado Topping')"
                          className={styles.groupNameInput}
                        />
                        {formData.ingredientGroups.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Remove ingredient group ${groupIndex + 1}`}
                            onClick={() => removeIngredientGroup(groupIndex)}
                            className={styles.removeGroupButton}
                          >
                            <X className={styles.buttonIcon} />
                          </button>
                        )}
                      </div>

                      {group.ingredients.map((ingredient, ingredientIndex) => (
                        <div key={ingredientIndex} className={styles.listItem}>
                          <input
                            aria-label={`Ingredient ${ingredientIndex + 1} in group ${groupIndex + 1}`}
                            value={ingredient}
                            onChange={(e) =>
                              updateIngredientInGroup(
                                groupIndex,
                                ingredientIndex,
                                e.target.value,
                              )
                            }
                            placeholder={`Ingredient ${ingredientIndex + 1}...`}
                            className={styles.input}
                          />
                          {group.ingredients.length > 1 && (
                            <button
                              type="button"
                              aria-label={`Remove ingredient ${ingredientIndex + 1} in group ${groupIndex + 1}`}
                              onClick={() =>
                                removeIngredientFromGroup(
                                  groupIndex,
                                  ingredientIndex,
                                )
                              }
                              className={styles.removeButton}
                            >
                              <X className={styles.buttonIcon} />
                            </button>
                          )}
                        </div>
                      ))}

                      <Button
                        type="button"
                        onClick={() => addIngredientToGroup(groupIndex)}
                        variant="outline"
                        className={styles.addIngredientButton}
                        icon={<Plus className={styles.buttonIcon} />}
                      >
                        Add Ingredient
                      </Button>
                    </div>
                  ))}

                  <Button
                    type="button"
                    onClick={addIngredientGroup}
                    variant="outline"
                    className={styles.addGroupButton}
                    icon={<FolderPlus className={styles.buttonIcon} />}
                  >
                    Add Ingredient Group
                  </Button>
                </div>
              </div>

              {/* Instructions - Grouped with add/remove functionality */}
              <div className="book-panel">
                <div className={styles.cardHeader}>
                  <h2>
                    <NotebookPen /> Instructions
                  </h2>
                </div>
                <div className={styles.cardContent}>
                  {formData.instructionGroups.map((group, groupIndex) => (
                    <div key={groupIndex} className={styles.ingredientGroup}>
                      <div className={styles.groupHeader}>
                        <input
                          aria-label={`Instruction group ${groupIndex + 1} name`}
                          value={group.name}
                          onChange={(e) =>
                            updateInstructionGroupName(
                              groupIndex,
                              e.target.value,
                            )
                          }
                          placeholder="Group name (e.g., 'Preheat & Prep')"
                          className={styles.groupNameInput}
                        />
                        {formData.instructionGroups.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Remove instruction group ${groupIndex + 1}`}
                            onClick={() => removeInstructionGroup(groupIndex)}
                            className={styles.removeGroupButton}
                          >
                            <X className={styles.buttonIcon} />
                          </button>
                        )}
                      </div>

                      {group.instructions.map(
                        (instruction, instructionIndex) => (
                          <div
                            key={instructionIndex}
                            className={styles.listItem}
                          >
                            <div className={styles.stepNumber}>
                              {instructionIndex + 1}
                            </div>
                            <textarea
                              aria-label={`Step ${instructionIndex + 1} in group ${groupIndex + 1}`}
                              value={instruction}
                              onChange={(e) =>
                                updateInstructionInGroup(
                                  groupIndex,
                                  instructionIndex,
                                  e.target.value,
                                )
                              }
                              placeholder={`Step ${instructionIndex + 1}...`}
                              className={styles.textarea}
                            />
                            {group.instructions.length > 1 && (
                              <button
                                type="button"
                                aria-label={`Remove step ${instructionIndex + 1} in group ${groupIndex + 1}`}
                                onClick={() =>
                                  removeInstructionFromGroup(
                                    groupIndex,
                                    instructionIndex,
                                  )
                                }
                                className={styles.removeButton}
                              >
                                <X className={styles.buttonIcon} />
                              </button>
                            )}
                          </div>
                        ),
                      )}

                      <Button
                        type="button"
                        onClick={() => addInstructionToGroup(groupIndex)}
                        variant="outline"
                        className={styles.addIngredientButton}
                        icon={<Plus className={styles.buttonIcon} />}
                      >
                        Add Step
                      </Button>
                    </div>
                  ))}

                  <Button
                    type="button"
                    onClick={addInstructionGroup}
                    variant="outline"
                    className={styles.addGroupButton}
                    icon={<FolderPlus className={styles.buttonIcon} />}
                  >
                    Add Instruction Group
                  </Button>
                </div>
              </div>
            </div>
            <details className="book-panel" open={!!formData.description}>
              <summary>
                <NotebookPen /> Recipe Description <em>(optional)</em>
              </summary>
              <Textarea
                id="description"
                label="Description"
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Describe your recipe..."
                className={styles.inputGroup}
              />
            </details>
            <details className="book-panel" open={!!formData.notes}>
              <summary>
                <Feather aria-hidden="true" /> Recipe Notes <em>(optional)</em>
              </summary>
              <Textarea
                id="recipe-notes"
                label="Notes"
                value={formData.notes}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, notes: e.target.value }))
                }
                rows={6}
                maxLength={MAX_RECIPE_NOTES_LENGTH}
                placeholder="Chef's tips, editor notes, substitutions, or nutrition facts…"
                helperText="Visible to anyone who can view this recipe."
                className={styles.inputGroup}
              />
            </details>
            {!recipe && !catalogMode && (
              <details className="book-panel">
                <summary>
                  <Feather aria-hidden="true" /> Private Journal Note <em>(optional)</em>
                </summary>
                <label>
                  Private note
                  <textarea
                    rows={4}
                    value={privateNote}
                    maxLength={noteLimit}
                    placeholder="Add a tip, memory, or variation…"
                    onChange={(e) => setPrivateNote(e.target.value)}
                  />
                </label>
                <p>Only you can see this note in your recipe journal.</p>
              </details>
            )}
            {saveFailed && (
              <p role="alert">
                We couldn’t save this recipe. Your entries are still here.
                Please try again.
              </p>
            )}
            <div className={styles.submitButtons}>
              <button type="button" onClick={onCancel} disabled={isSubmitting}>
                Cancel
              </button>
              <button type="submit" disabled={isSubmitting || isUploadingImage}>
                <Save /> {isSubmitting ? "Saving…" : "Save Recipe"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
