import test from "node:test";
import assert from "node:assert/strict";
import {
  countValidationOpportunitiesByProof,
  hasExtractionPrediction,
} from "./proofValidation.js";

test("hasExtractionPrediction detects PRICE_TAG_EXTRACTION predictions", () => {
  assert.equal(
    hasExtractionPrediction({
      predictions: [
        { type: "PRICE_TAG_CLF" },
        { type: "PRICE_TAG_EXTRACTION" },
      ],
    }),
    true,
  );
  assert.equal(
    hasExtractionPrediction({
      predictions: [{ type: "PRICE_TAG_CLF" }],
    }),
    false,
  );
  assert.equal(hasExtractionPrediction(null), false);
});

test("countValidationOpportunitiesByProof groups validatable price tags by proof_id", () => {
  const counts = countValidationOpportunitiesByProof([
    { proof_id: 10, predictions: [{ type: "PRICE_TAG_EXTRACTION" }] },
    { proof_id: 10, predictions: [{ type: "PRICE_TAG_EXTRACTION" }] },
    { proof_id: 10, predictions: [{ type: "PRICE_TAG_CLF" }] },
    { proof_id: 22, predictions: [{ type: "PRICE_TAG_EXTRACTION" }] },
    { proof_id: null, predictions: [{ type: "PRICE_TAG_EXTRACTION" }] },
  ]);
  assert.deepEqual(counts, { 10: 2, 22: 1 });
});

test("countValidationOpportunitiesByProof handles empty or invalid input", () => {
  assert.deepEqual(countValidationOpportunitiesByProof([]), {});
  assert.deepEqual(countValidationOpportunitiesByProof(null), {});
});
