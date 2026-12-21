import test from "node:test";
import assert from "node:assert/strict";
import {
  CHUNK_LOAD_ERROR_RELOAD_KEY,
  clearChunkLoadReload,
  isChunkLoadError,
  reloadOnChunkLoadError,
} from "./chunkReload.js";

function createMemoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
}

test("isChunkLoadError matches browser dynamic-import error messages", () => {
  assert.equal(
    isChunkLoadError(
      new TypeError(
        "Failed to fetch dynamically imported module: https://prices.openfoodfacts.org/assets/ProductActionMenuButton-36kRFRQD.js",
      ),
    ),
    true,
  );
  assert.equal(
    isChunkLoadError(new Error("error loading dynamically imported module")),
    true,
  );
  assert.equal(
    isChunkLoadError(new Error("Importing a module script failed")),
    true,
  );
  assert.equal(isChunkLoadError(new Error("Network timeout")), false);
  assert.equal(isChunkLoadError(null), false);
});

test("reloadOnChunkLoadError reloads once per target path and avoids loops", () => {
  const storage = createMemoryStorage();
  const navigated = [];

  assert.equal(
    reloadOnChunkLoadError("/products/123", storage, (url) =>
      navigated.push(url),
    ),
    true,
  );
  assert.equal(storage.getItem(CHUNK_LOAD_ERROR_RELOAD_KEY), "/products/123");
  assert.deepEqual(navigated, ["/products/123"]);

  assert.equal(
    reloadOnChunkLoadError("/products/123", storage, (url) =>
      navigated.push(url),
    ),
    false,
  );
  assert.deepEqual(navigated, ["/products/123"]);

  clearChunkLoadReload(storage);
  assert.equal(storage.getItem(CHUNK_LOAD_ERROR_RELOAD_KEY), null);
  assert.equal(
    reloadOnChunkLoadError("/products/123", storage, (url) =>
      navigated.push(url),
    ),
    true,
  );
  assert.deepEqual(navigated, ["/products/123", "/products/123"]);
});
