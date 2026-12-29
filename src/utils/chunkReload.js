/**
 * When a new version is deployed, hashed JS chunks from the previous version
 * disappear from the server. Dynamic imports then fail to load until the user
 * performs a full page reload.
 *
 * The sessionStorage key avoids a reload loop if a chunk is still missing
 * after the reload.
 */
export const CHUNK_LOAD_ERROR_RELOAD_KEY = "chunk-load-error-reload";
export const PRELOAD_ERROR_RELOAD_KEY = "preload-error-reload";

export const CHUNK_LOAD_ERROR_REGEX =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed/i;

let pendingNavigationPath = null;

export function setPendingNavigationPath(path) {
  pendingNavigationPath = path || null;
}

export function getPendingNavigationPath() {
  return pendingNavigationPath;
}

export function clearPendingNavigationPath(expectedPath) {
  if (expectedPath === undefined || pendingNavigationPath === expectedPath) {
    pendingNavigationPath = null;
  }
}

export function getCurrentUrlPath() {
  return (
    window.location.pathname + window.location.search + window.location.hash
  );
}

export function isChunkLoadError(error) {
  return CHUNK_LOAD_ERROR_REGEX.test(error?.message);
}

export function reloadOnChunkLoadError(
  targetPath,
  storage,
  navigate = (url) => {
    if (url === getCurrentUrlPath()) {
      window.location.reload();
    } else {
      window.location.assign(url);
    }
  },
  storageKey = CHUNK_LOAD_ERROR_RELOAD_KEY,
) {
  if (!targetPath) {
    return false;
  }

  try {
    const retryStorage =
      storage === undefined ? window.sessionStorage : storage;
    if (!retryStorage || retryStorage.getItem(storageKey) === targetPath) {
      return false;
    }
    retryStorage.setItem(storageKey, targetPath);
  } catch {
    return false;
  }

  navigate(targetPath);
  return true;
}

export function clearChunkLoadReload(
  storage = window.sessionStorage,
  storageKey = CHUNK_LOAD_ERROR_RELOAD_KEY,
) {
  if (storage) {
    storage.removeItem(storageKey);
  }
}
