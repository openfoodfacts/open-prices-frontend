/**
 * Check whether a price tag has an extraction prediction ready for validation.
 */
export function hasExtractionPrediction(priceTag) {
  return (
    Array.isArray(priceTag?.predictions) &&
    priceTag.predictions.some(
      (prediction) => prediction.type === "PRICE_TAG_EXTRACTION",
    )
  );
}

/**
 * Group pending validation price tags by `proof_id`.
 * Returns a plain object mapping `proof_id` -> opportunity count.
 */
export function countValidationOpportunitiesByProof(priceTags) {
  if (!Array.isArray(priceTags)) return {};
  const counts = {};
  for (const priceTag of priceTags) {
    if (!priceTag || !priceTag.proof_id) continue;
    if (!hasExtractionPrediction(priceTag)) continue;
    counts[priceTag.proof_id] = (counts[priceTag.proof_id] || 0) + 1;
  }
  return counts;
}
