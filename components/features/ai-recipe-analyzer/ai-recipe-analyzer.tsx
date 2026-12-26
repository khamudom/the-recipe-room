"use client";

import { useState } from "react";
import {
  Upload,
  Camera,
  ClipboardPaste,
  ImageIcon,
  Loader2,
  Sparkles,
  X,
  AlertCircle,
  Plus,
  ArrowLeft,
} from "lucide-react";
import Image from "next/image";
import styles from "./ai-recipe-analyzer.module.css";
import { Button } from "@khamudom/lumen-ui-react";
import { uploadImageToSupabase } from "@/lib/image-upload";
import { prepareCapturedPhoto, readRecipeImage } from "@/lib/recipe-photo";
import { useImageIntake } from "@/hooks/use-image-intake";
import type { ImageSource } from "@/lib/image-intake";
import { useTranslations } from "next-intl";

interface RecipeAnalysis {
  title: string;
  description: string;
  notes?: string;
  ingredients: string[];
  instructions: string[];
  prepTime: string;
  cookTime: string;
  servings: string;
  category: string;
  image?: string;
  imagePath?: string;
}

interface AIRecipeAnalyzerProps {
  onAnalysisComplete: (recipe: RecipeAnalysis) => void;
  onCancel: () => void;
}

export function AIRecipeAnalyzer({
  onAnalysisComplete,
  onCancel,
}: AIRecipeAnalyzerProps) {
  const t = useTranslations("RecipeAnalyzer");
  const [imageData, setImageData] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string>("");
  const [analysisProgress, setAnalysisProgress] = useState<string>("");
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);
  const addImages = async (files: File[], source: ImageSource) => {
    setAnalysisProgress("");
    const newImages = await Promise.all(
      files.map(source === "camera" ? prepareCapturedPhoto : readRecipeImage),
    );
    setImageData((prev) => [...prev, ...newImages]);
  };
  const intake = useImageIntake({
    multiple: true,
    disabled: isAnalyzing,
    onFiles: addImages,
    onError: setError,
    messages: {
      invalidImage: t("errors.invalidImage"),
      singlePhoto: t("errors.singlePhoto"),
      imageTooLarge: t("errors.imageTooLarge"),
      addError: t("errors.addError"),
      clipboardUnavailable: t("errors.clipboardUnavailable"),
      clipboardEmpty: t("errors.clipboardEmpty"),
    },
  });
  const isPreparingImages = intake.isBusy;
  const isBusy = isPreparingImages || isAnalyzing;

  const removeImage = (index: number) => {
    setImageData((prev) => prev.filter((_, i) => i !== index));
    setError("");
    setAnalysisProgress("");
  };

  const removeAllImages = () => {
    setImageData([]);
    setError("");
    setAnalysisProgress("");
  };

  const analyzeRecipe = async () => {
    if (isBusy) return;
    if (imageData.length === 0) {
      setError(t("uploadFirst"));
      return;
    }

    setIsAnalyzing(true);
    setError("");
    setCurrentImageIndex(0);

    let progressInterval: NodeJS.Timeout | null = null;

    try {
      // Simulate progress updates
      const progressUpdates = [
        t("progress.uploadingImages"),
        t("progress.analyzing"),
        t("progress.extracting"),
        t("progress.processing"),
        t("progress.combining"),
        t("progress.finalizing"),
      ];

      let progressIndex = 0;
      progressInterval = setInterval(() => {
        if (progressIndex < progressUpdates.length - 1) {
          progressIndex++;
          setAnalysisProgress(progressUpdates[progressIndex]);

          // Update current image index for multi-image analysis
          if (imageData.length > 1 && progressIndex === 1) {
            setCurrentImageIndex(0);
          } else if (imageData.length > 1 && progressIndex > 1) {
            const imageProgress = Math.min(
              Math.floor(
                ((progressIndex - 1) / (progressUpdates.length - 2)) *
                  imageData.length,
              ),
              imageData.length - 1,
            );
            setCurrentImageIndex(imageProgress);
          }
        }
      }, 1000);

      const response = await fetch("/api/analyze-recipe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ imageData }),
      });

      if (progressInterval) {
        clearInterval(progressInterval);
      }

      if (!response.ok) {
        // Handle specific HTTP status codes with user-friendly messages
        if (response.status === 413) {
          throw new Error(
            t("imagesTooLarge"),
          );
        }

        throw new Error(
          t("analysisFailed"),
        );
      }

      const data = await response.json();

      if (!data.recipe) {
        throw new Error(t("noRecipeData"));
      }

      setAnalysisProgress(t("progress.uploadingCover"));

      // Upload the first image to Supabase storage if we have images
      let imageUrl = data.recipe.image || "";
      let imagePath = "";

      if (imageData.length > 0) {
        try {
          // Convert base64 to file for upload
          const base64Data = imageData[0];
          const response = await fetch(base64Data);
          const blob = await response.blob();
          const file = new File([blob], `recipe-${Date.now()}.jpg`, {
            type: "image/jpeg",
          });

          const uploadResult = await uploadImageToSupabase(file);

          if (uploadResult.error) {
            console.warn(
              "Failed to upload image to storage:",
              uploadResult.error,
            );
            // Continue with base64 image if upload fails
          } else {
            imageUrl = uploadResult.url;
            imagePath = uploadResult.path;
          }
        } catch (uploadError) {
          console.warn("Error uploading image to storage:", uploadError);
          // Continue with base64 image if upload fails
        }
      }

      setAnalysisProgress(t("progress.complete"));

      // Small delay to show completion message
      setTimeout(() => {
        onAnalysisComplete({
          ...data.recipe,
          image: imageUrl,
          imagePath: imagePath,
        });
      }, 500);
    } catch (err) {
      if (progressInterval) {
        clearInterval(progressInterval);
      }
      const errorMessage =
        err instanceof Error ? err.message : t("analysisFailed");
      setError(errorMessage);
      console.error("Error analyzing recipe:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Button
          variant="outline"
          onClick={onCancel}
          icon={<ArrowLeft />}
          className={styles.cancelButton}
          aria-label={t("backToEditor")}
        />
        <h1 className={`${styles.title} page-header`}>
          <Sparkles className={styles.sparklesIcon} />
          {t("title")}
        </h1>
      </div>

      <div className={styles.content}>
        <div className={styles.description}>
          <p>
            {t("description")}
          </p>
        </div>

        <div className={styles.uploadSection} onPaste={intake.onPaste}>
          {/* Drag and Drop Area */}
          <div
            className={`${styles.dragDropArea} ${
              intake.isDragOver ? styles.dragOver : ""
            }`}
            {...intake.dropZoneProps}
            role="group"
            aria-label={t("recipeImages")}
            tabIndex={0}
          >
            {imageData.length === 0 ? (
              <div className={styles.uploadPlaceholder}>
                <ImageIcon className={styles.uploadIcon} />
                <p>{t("dropPrompt")}</p>
                <span>{t("supportedFiles")}</span>
                <span>{t("multipleImages")}</span>
              </div>
            ) : (
              <div className={styles.imageGrid}>
                {imageData.map((image, index) => (
                  <div key={index} className={styles.imageContainer}>
                    <div className={styles.imageWrapper}>
                      <Image
                        src={image}
                        alt={t("imageAlt", { number: index + 1 })}
                        fill
                        className={styles.previewImage}
                        sizes="(max-width: 768px) 50vw, 200px"
                      />
                      {isAnalyzing && currentImageIndex === index && (
                        <div className={styles.analyzingOverlay}>
                          <Loader2 className={styles.spinning} />
                          <span>{t("analyzingEllipsis")}</span>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={t("removeImage", { number: index + 1 })}
                      onClick={() => removeImage(index)}
                      className={styles.removeButton}
                      disabled={isBusy}
                    >
                      <X className={styles.buttonIcon} />
                    </button>
                    <div className={styles.imageNumber}>{index + 1}</div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={intake.chooseFiles}
                  className={styles.addMoreButton}
                  disabled={isBusy}
                >
                  <Plus className={styles.buttonIcon} />
                  {t("addMore")}
                </button>
              </div>
            )}
          </div>

          <div className={styles.uploadControls}>
            <input
              ref={intake.fileInputRef}
              type="file"
              accept="image/*"
              multiple
              disabled={isBusy}
              onChange={intake.onInputChange}
              className={styles.hiddenInput}
            />
            <input
              ref={intake.cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              disabled={isBusy}
              onChange={intake.onInputChange}
              className={styles.hiddenInput}
            />
            <Button
              onClick={intake.chooseFiles}
              className={styles.uploadButton}
              disabled={isBusy}
              icon={<Upload className={styles.buttonIcon} />}
            >
              {imageData.length > 0 ? t("addMoreImages") : t("chooseImages")}
            </Button>
            <Button
              variant="outline"
              onClick={intake.takePhoto}
              className={styles.cameraButton}
              disabled={isBusy}
              icon={<Camera className={styles.buttonIcon} aria-hidden="true" />}
            >
              {t("takePhoto")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={intake.pastePhoto}
              className={styles.cameraButton}
              disabled={isBusy}
              icon={<ClipboardPaste className={styles.buttonIcon} aria-hidden="true" />}
            >
              {t("pastePhoto")}
            </Button>
            {imageData.length > 0 && (
              <Button
                variant="outline"
                onClick={removeAllImages}
                disabled={isBusy}
                icon={<X className={styles.buttonIcon} />}
              >
                {t("clearAll")}
              </Button>
            )}
          </div>

          {isPreparingImages && (
            <p role="status" className={styles.preparingStatus}>
              {t("preparingImages")}
            </p>
          )}
          {error && (
            <div role="alert" className={styles.error}>
              <AlertCircle className={styles.errorIcon} />
              {error}
            </div>
          )}
        </div>

        <div className={styles.analyzeSection}>
          <Button
            onClick={analyzeRecipe}
            disabled={imageData.length === 0 || isBusy}
            className={styles.analyzeButton}
            loading={isAnalyzing}
            icon={
              !isAnalyzing ? (
                <Sparkles className={styles.buttonIcon} />
              ) : undefined
            }
          >
            {isAnalyzing ? t("analyzingRecipe") : t("analyzeRecipe")}
          </Button>

          {isAnalyzing && (
            <div className={styles.analyzingInfo}>
              <p>{analysisProgress}</p>
              {imageData.length > 1 && (
                <p>
                  {t("processingImage", { current: currentImageIndex + 1, total: imageData.length })}
                </p>
              )}
              <p>
                {t("durationHint")}
              </p>
            </div>
          )}
        </div>

        <div className={styles.tips}>
          <h3>{t("tipsTitle")}</h3>
          <ul>
            <li>{t("tips.visible")}</li>
            <li>{t("tips.multiple")}</li>
            <li>{t("tips.captureAll")}</li>
            <li>{t("tips.handwritten")}</li>
            <li>{t("tips.printed")}</li>
            <li>{t("tips.readable")}</li>
            <li>{t("tips.title")}</li>
            <li>{t("tips.combined")}</li>
          </ul>
        </div>

      </div>
    </div>
  );
}
