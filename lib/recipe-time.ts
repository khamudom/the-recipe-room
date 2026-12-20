/** Compact display for free-text prep and cook times on recipe cards. */
export function formatShortRecipeTime(value?: string | null): string {
  const time = value?.trim() ?? "";
  if (/^\d+(?:\.\d+)?(?:\s*[-–—]\s*\d+(?:\.\d+)?)?$/.test(time)) {
    return `${time} min`;
  }

  // Preserve hours, ranges and other descriptive text without changing the
  // stored recipe or converting durations into a different unit.
  return time.replace(/(\d)\s*(?:minutes?|mins?)\b\.?/gi, "$1 min");
}
