const MAX_PHOTO_EDGE = 2400;
// Leave room for several photos in the JSON analysis request.
const MAX_PHOTO_DATA_LENGTH = 1_200_000;

export function readRecipeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read the image. Please try again."));
      }
    };
    reader.onerror = () =>
      reject(new Error("Could not read the image. Please try again."));
    reader.readAsDataURL(file);
  });
}

// Camera originals can be very large or use a device-specific format. Convert
// them to JPEG in the browser while retaining enough detail for recipe text.
export async function prepareCapturedPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context || !image.naturalWidth || !image.naturalHeight) {
      throw new Error("Could not process photo");
    }

    let scale = Math.min(
      1,
      MAX_PHOTO_EDGE / Math.max(image.naturalWidth, image.naturalHeight),
    );

    for (let attempt = 0; attempt < 6; attempt++) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      const data = canvas.toDataURL("image/jpeg", attempt === 0 ? 0.85 : 0.75);
      if (
        data.startsWith("data:image/jpeg;") &&
        data.length <= MAX_PHOTO_DATA_LENGTH
      ) {
        return data;
      }
      scale *= 0.8;
    }

    throw new Error("Could not create a JPEG photo");
  } catch {
    throw new Error(
      "Could not prepare the photo. Try again or choose a JPG or PNG image.",
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
