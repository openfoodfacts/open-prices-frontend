import test from "node:test";
import assert from "node:assert/strict";
import { parseQuantityInput } from "./productQuantity.js";

test("parseQuantityInput parses grams and kilograms", () => {
  assert.deepEqual(parseQuantityInput("500 g"), { quantity: 500, unit: "g" });
  assert.deepEqual(parseQuantityInput("1.5 kg"), { quantity: 1500, unit: "g" });
  assert.deepEqual(parseQuantityInput("250"), { quantity: 250, unit: "g" });
});

test("parseQuantityInput parses millilitres and litres", () => {
  assert.deepEqual(parseQuantityInput("330 ml"), { quantity: 330, unit: "ml" });
  assert.deepEqual(parseQuantityInput("1,5 L"), { quantity: 1500, unit: "ml" });
});

test("parseQuantityInput returns null for empty or invalid input", () => {
  assert.equal(parseQuantityInput(""), null);
  assert.equal(parseQuantityInput("   "), null);
  assert.equal(parseQuantityInput("abc"), null);
  assert.equal(parseQuantityInput("0 g"), null);
  assert.equal(parseQuantityInput(null), null);
});
