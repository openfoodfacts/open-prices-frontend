import i18n from "@/i18n";
import { OpenPricesApiError } from "../services/openPricesApi";

/**
 * The message to show to the user
 * - API errors (OpenPricesApiError): the message returned by the API
 * - other errors (e.g. network): a generic server error message
 */
function getApiErrorMessage(error) {
  return error instanceof OpenPricesApiError
    ? `Error: ${error.message}`
    : i18n.global.t("Common.ServerError");
}

/**
 * Show the error to the user (browser alert) and log it
 */
function alertApiError(error) {
  alert(getApiErrorMessage(error));
  console.log(error);
}

export default {
  getApiErrorMessage,
  alertApiError,
};
