import { test } from "node:test";
import assert from "node:assert/strict";
import { imageFilesFromClipboard, MAX_IMAGE_BYTES, readClipboardImages, validateImageSelection } from "../lib/image-intake.ts";

const png = new File(["image"], "photo.png", { type: "image/png" });
const jpeg = new File(["image"], "photo.jpg", { type: "image/jpeg" });
const text = new File(["text"], "recipe.txt", { type: "text/plain" });

test("all intake methods share single/multiple image and size validation", () => {
  assert.equal(validateImageSelection([png], false), null);
  assert.equal(validateImageSelection([png, jpeg], true), null);
  assert.match(validateImageSelection([png, jpeg], false), /one photo/);
  assert.match(validateImageSelection([png, text], true), /valid image/);
  assert.match(validateImageSelection([], true), /valid image/);
  assert.match(validateImageSelection([new File([], "empty.png", { type: "image/png" })], true), /valid image/);
  assert.match(validateImageSelection([{ type: "image/png", size: MAX_IMAGE_BYTES + 1 }], false), /20 MB/);
  assert.equal(validateImageSelection([{ type: "image/png", size: MAX_IMAGE_BYTES }], false), null);
});

test("clipboard paste uses image files without duplicating clipboard items", () => {
  assert.deepEqual(imageFilesFromClipboard({ files: [png, text], items: [{ kind: "file", type: "image/png", getAsFile: () => png }] }), [png]);
});

test("clipboard event can recover file data from items and ignores text and null entries", () => {
  assert.deepEqual(imageFilesFromClipboard({ files: [], items: [
    { kind: "string", type: "text/html", getAsFile: () => { throw new Error("read text"); } },
    { kind: "file", type: "image/png", getAsFile: () => png },
    { kind: "file", type: "image/png", getAsFile: () => null },
    { kind: "file", type: "text/plain", getAsFile: () => text },
  ] }), [png]);
  assert.deepEqual(imageFilesFromClipboard({ files: [text], items: [] }), []);
});

test("explicit clipboard read selects one image representation per item, not text or HTML", async () => {
  const typesRead = [];
  const clipboard = { read: async () => [
    { types: ["text/html"], getType: () => { throw new Error("read text"); } },
    { types: ["image/jpeg", "image/png"], getType: async (type) => { typesRead.push(type); return new Blob(["png"], { type }); } },
    { types: ["image/jpeg"], getType: async (type) => { typesRead.push(type); return new Blob(["jpeg"], { type }); } },
  ] };
  const files = await readClipboardImages(clipboard);
  assert.deepEqual(typesRead, ["image/png", "image/jpeg"]);
  assert.deepEqual(files.map((file) => [file.name, file.type]), [["clipboard-1.png", "image/png"], ["clipboard-2.jpg", "image/jpeg"]]);
  assert.equal(await files[0].text(), "png");
});

test("clipboard permission rejection is propagated and text-only clipboard produces no files", async () => {
  await assert.rejects(readClipboardImages({ read: async () => { throw new Error("denied"); } }), /denied/);
  assert.deepEqual(await readClipboardImages({ read: async () => [{ types: ["text/plain"] }] }), []);
});
