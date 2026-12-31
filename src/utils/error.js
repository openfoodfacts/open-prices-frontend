import i18n from "@/i18n";
import { useAppStore } from "../store";
import { OpenPricesApiError } from "../services/openPricesApi";

/**
 * The localized plain-language message to show to the user
 * - API errors (OpenPricesApiError): localized message mapped from status / network error
 * - network TypeErrors (e.g. external fetch failure): localized network error message
 * - other errors: a generic localized server error message
 */
function getApiErrorMessage(error) {
  if (error instanceof OpenPricesApiError && error.messageKey) {
    return i18n.global.t(error.messageKey);
  }
  if (error instanceof TypeError) {
    return i18n.global.t("Common.ApiError.Network");
  }
  return i18n.global.t("Common.ApiError.Server");
}

/**
 * Show the error to the user via the global non-blocking toast snackbar and log it
 */
function notifyApiError(error, options = {}) {
  console.error(error);
  if (error instanceof OpenPricesApiError && error.handled401) {
    return;
  }
  const store = useAppStore();
  store.pushToast({
    message: getApiErrorMessage(error),
    color: "error",
    ...options,
  });
}

/**
 * Backwards-compatible alias for existing callers (uses non-blocking toast instead of window.alert)
 */
function alertApiError(error) {
  notifyApiError(error);
}

export default {
  getApiErrorMessage,
  notifyApiError,
  alertApiError,
};
