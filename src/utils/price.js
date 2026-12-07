import i18n from "@/i18n";
import constants from "../constants";

/**
 * Formats a price with currency symbol according to locale.
 *
 * Examples:
 * - price: 4, currency: 'EUR' => "4,00 €" (fr) or "€4.00" (en-US)
 * - price: 4, currency: null => "4.00" (fallback without currency symbol)
 */
function prettyPrice(price, currency) {
  if (!currency) {
    // Fallback to plain number formatting without currency
    return price.toLocaleString(navigator.language, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  return price.toLocaleString(navigator.language, {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Quantity should be in grams or milliliters.
 *
 * Examples:
 * - price: 2.5 €, quantity: 500 ml => 5 €/L
 * - price: 3 €, quantity: 250 g => 12 €/kg
 */
function pricePerQuantity(price, quantity) {
  if (!quantity || quantity === 0) {
    return price;
  }
  return (price / quantity) * 1000;
}

/**
 *
 */
function priceProductPerUnit(
  price,
  currency,
  product_quantity,
  product_quantity_unit,
) {
  const price_per_quantity = pricePerQuantity(price, product_quantity);
  if (product_quantity_unit === constants.PRODUCT_QUANTITY_UNIT_ML) {
    return i18n.global.t("PriceCard.PriceValueDisplayLitre", [
      prettyPrice(price_per_quantity, currency),
    ]);
  }
  return i18n.global.t("PriceCard.PriceValueDisplayKilogram", [
    prettyPrice(price_per_quantity, currency),
  ]);
}

/**
 *
 */
function priceCategoryPerUnit(price, currency, price_per) {
  if (price_per === "UNIT") {
    return i18n.global.t("PriceCard.PriceValueDisplayUnit", [
      prettyPrice(price, currency),
    ]);
  }
  if (price_per === "LITER") {
    return i18n.global.t("PriceCard.PriceValueDisplayLitre", [
      prettyPrice(price, currency),
    ]);
  }
  // default to 'KILOGRAM'
  return i18n.global.t("PriceCard.PriceValueDisplayKilogram", [
    prettyPrice(price, currency),
  ]);
}

function priceSum(priceList) {
  return priceList.reduce((acc, price) => {
    return (
      acc +
      parseFloat(price.price) *
        (price.receipt_quantity ? parseFloat(price.receipt_quantity) : 1)
    );
  }, 0);
}

function findPriceWithProductName(prices) {
  return prices.find((price) => price.product_name?.trim());
}

function getPriceTypeIcon(priceType) {
  return constants[`PRICE_TYPE_${priceType}_ICON`] || constants.PRICE_ICON;
}

export default {
  prettyPrice,
  pricePerQuantity,
  priceProductPerUnit,
  priceCategoryPerUnit,
  priceSum,
  getPriceTypeIcon,
  findPriceWithProductName,
};
