import test from "node:test";
import assert from "node:assert/strict";
import {
  CHUNK_LOAD_ERROR_RELOAD_KEY,
  PRELOAD_ERROR_RELOAD_KEY,
  clearChunkLoadReload,
  clearPendingNavigationPath,
  getPendingNavigationPath,
  isChunkLoadError,
  reloadOnChunkLoadError,
  setPendingNavigationPath,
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

test("reloadOnChunkLoadError skips navigation when storage cannot save the retry marker", () => {
  const navigated = [];
  const storage = {
    getItem: () => null,
    setItem: () => {
      const error = new Error("Storage quota exceeded");
      error.name = "QuotaExceededError";
      throw error;
    },
  };

  assert.equal(
    reloadOnChunkLoadError("/products/123", storage, (url) =>
      navigated.push(url),
    ),
    false,
  );
  assert.deepEqual(navigated, []);
});

test("preload marker is isolated from route reload cleanup and pending navigation path toggles", () => {
  const storage = createMemoryStorage();
  const navigated = [];

  assert.equal(
    reloadOnChunkLoadError(
      "/products/123#prices",
      storage,
      (url) => navigated.push(url),
      PRELOAD_ERROR_RELOAD_KEY,
    ),
    true,
  );
  clearChunkLoadReload(storage);
  assert.equal(
    storage.getItem(PRELOAD_ERROR_RELOAD_KEY),
    "/products/123#prices",
  );
  assert.equal(
    reloadOnChunkLoadError(
      "/products/123#prices",
      storage,
      (url) => navigated.push(url),
      PRELOAD_ERROR_RELOAD_KEY,
    ),
    false,
  );

  clearChunkLoadReload(storage, PRELOAD_ERROR_RELOAD_KEY);
  assert.equal(storage.getItem(PRELOAD_ERROR_RELOAD_KEY), null);

  setPendingNavigationPath("/products/123");
  assert.equal(getPendingNavigationPath(), "/products/123");
  clearPendingNavigationPath("/other");
  assert.equal(getPendingNavigationPath(), "/products/123");
  clearPendingNavigationPath("/products/123");
  assert.equal(getPendingNavigationPath(), null);
});

test("default navigate uses location.reload for current URL (including hash) and assign otherwise", () => {
  const storage = createMemoryStorage();
  const prevWindow = globalThis.window;
  let reloadCalls = 0;
  const assignCalls = [];

  globalThis.window = {
    location: {
      pathname: "/products/123",
      search: "",
      hash: "#prices",
      reload: () => {
        reloadCalls += 1;
      },
      assign: (url) => {
        assignCalls.push(url);
      },
    },
  };

  try {
    assert.equal(
      reloadOnChunkLoadError(
        "/products/123#prices",
        storage,
        undefined,
        PRELOAD_ERROR_RELOAD_KEY,
      ),
      true,
    );
    assert.equal(reloadCalls, 1);
    assert.deepEqual(assignCalls, []);

    assert.equal(reloadOnChunkLoadError("/products/456", storage), true);
    assert.equal(reloadCalls, 1);
    assert.deepEqual(assignCalls, ["/products/456"]);
  } finally {
    globalThis.window = prevWindow;
  }
});
