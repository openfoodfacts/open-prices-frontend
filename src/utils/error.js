import i18n from "@/i18n";
import { OpenPricesApiError } from "../services/openPricesApi";

/**
 * Show the error to the user (browser alert) and log it
 * - API errors (OpenPricesApiError): the message returned by the API
 * - other errors (e.g. network): a generic server error message
 */
function alertApiError(error) {
  alert(
    error instanceof OpenPricesApiError
      ? `Error: ${error.message}`
      : i18n.global.t("Common.ServerError"),
  );
  console.log(error);
}

export default {
  alertApiError,
};
