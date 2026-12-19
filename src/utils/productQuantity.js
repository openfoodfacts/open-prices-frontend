/**
 * Parse a free-form quantity string (e.g. "500 g", "1.5 L", "2 kg", "250 ml")
 * into `{ quantity, unit }` matching Open Prices product quantity fields.
 * Returns `null` if the string cannot be parsed into a positive number.
 */
export function parseQuantityInput(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^(\d+(?:[.,]\d+)?)\s*([a-zA-Z]+)?$/);
  if (!match) return null;

  const numericValue = Number.parseFloat(match[1].replace(",", "."));
  if (!Number.isFinite(numericValue) || numericValue <= 0) return null;

  const rawUnit = (match[2] || "").toLowerCase();
  if (rawUnit === "kg") {
    return {
      quantity: numericValue * 1000,
      unit: "g",
    };
  }
  if (rawUnit === "l" || rawUnit === "lt") {
    return {
      quantity: numericValue * 1000,
      unit: "ml",
    };
  }
  if (rawUnit === "ml") {
    return {
      quantity: numericValue,
      unit: "ml",
    };
  }
  return {
    quantity: numericValue,
    unit: "g",
  };
}
