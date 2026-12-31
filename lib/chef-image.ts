export const MAX_CHEF_IMAGE_DATA_LENGTH = 1_200_000;

const IMAGE_DATA_URL =
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export function isValidChefImage(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= MAX_CHEF_IMAGE_DATA_LENGTH &&
    IMAGE_DATA_URL.test(value)
  );
}
