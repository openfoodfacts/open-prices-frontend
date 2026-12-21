/**
 * When a new version is deployed, hashed JS chunks from the previous version
 * disappear from the server. Dynamic imports then fail to load until the user
 * performs a full page reload.
 *
 * The sessionStorage key avoids a reload loop if a chunk is still missing
 * after the reload.
 */
export const CHUNK_LOAD_ERROR_RELOAD_KEY = "chunk-load-error-reload";

export const CHUNK_LOAD_ERROR_REGEX =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed/i;

export function isChunkLoadError(error) {
  return CHUNK_LOAD_ERROR_REGEX.test(error?.message);
}

export function reloadOnChunkLoadError(
  targetPath,
  storage = window.sessionStorage,
  navigate = (url) => window.location.assign(url),
) {
  if (!targetPath || !storage) {
    return false;
  }
  if (storage.getItem(CHUNK_LOAD_ERROR_RELOAD_KEY) === targetPath) {
    return false;
  }
  storage.setItem(CHUNK_LOAD_ERROR_RELOAD_KEY, targetPath);
  navigate(targetPath);
  return true;
}

export function clearChunkLoadReload(storage = window.sessionStorage) {
  if (storage) {
    storage.removeItem(CHUNK_LOAD_ERROR_RELOAD_KEY);
  }
}
