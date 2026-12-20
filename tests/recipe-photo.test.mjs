import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareCapturedPhoto, readRecipeImage } from "../lib/recipe-photo.ts";

const photo = new File(["photo"], "recipe.heic", { type: "image/heic" });
const jpeg = "data:image/jpeg;base64,abc";

function installCaptureMocks(t, { decodeError = false, outputs = [jpeg] } = {}) {
  const previousImage = globalThis.Image;
  const previousDocument = globalThis.document;
  const draws = [];
  const encodes = [];
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ({
      fillRect() {},
      drawImage(_image, _x, _y, width, height) {
        draws.push([width, height]);
      },
    }),
    toDataURL(type, quality) {
      encodes.push([type, quality]);
      return outputs[Math.min(encodes.length - 1, outputs.length - 1)];
    },
  };
  globalThis.Image = class {
    naturalWidth = 3000;
    naturalHeight = 4000;
    async decode() {
      if (decodeError) throw new Error("Unsupported format");
    }
  };
  globalThis.document = { createElement: () => canvas };
  t.mock.method(URL, "createObjectURL", () => "blob:recipe-photo");
  const revoke = t.mock.method(URL, "revokeObjectURL", () => {});
  t.after(() => {
    if (previousImage === undefined) delete globalThis.Image;
    else globalThis.Image = previousImage;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  });
  return { draws, encodes, revoke };
}

test("camera photos are converted to JPEG, resized proportionally, and cleaned up", async (t) => {
  const { draws, encodes, revoke } = installCaptureMocks(t);
  assert.equal(await prepareCapturedPhoto(photo), jpeg);
  assert.deepEqual(draws, [[1800, 2400]]);
  assert.deepEqual(encodes, [["image/jpeg", 0.85]]);
  assert.deepEqual(revoke.mock.calls[0].arguments, ["blob:recipe-photo"]);
});

test("large camera photos are compressed further before analysis", async (t) => {
  const { draws, encodes } = installCaptureMocks(t, {
    outputs: [`data:image/jpeg;base64,${"a".repeat(1_200_000)}`, jpeg],
  });
  assert.equal(await prepareCapturedPhoto(photo), jpeg);
  assert.deepEqual(draws, [[1800, 2400], [1440, 1920]]);
  assert.deepEqual(encodes, [["image/jpeg", 0.85], ["image/jpeg", 0.75]]);
});

test("unreadable camera photos give a recoverable error and release their object URL", async (t) => {
  const { revoke } = installCaptureMocks(t, { decodeError: true });
  await assert.rejects(prepareCapturedPhoto(photo), /try again or choose a JPG or PNG/i);
  assert.equal(revoke.mock.callCount(), 1);
});

test("ordinary image files keep their original data and report read failures", async (t) => {
  const previous = globalThis.FileReader;
  t.after(() => {
    if (previous === undefined) delete globalThis.FileReader;
    else globalThis.FileReader = previous;
  });
  globalThis.FileReader = class {
    readAsDataURL(file) {
      if (file.name === "broken.png") this.onerror();
      else {
        this.result = "data:image/png;base64,abc";
        this.onload();
      }
    }
  };
  assert.equal(await readRecipeImage(new File(["png"], "recipe.png")), "data:image/png;base64,abc");
  await assert.rejects(readRecipeImage(new File([], "broken.png")), /could not read/i);
});
