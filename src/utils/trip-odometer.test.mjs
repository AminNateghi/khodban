import assert from "node:assert/strict";
import test from "node:test";
import { calculateEndOdometer } from "./trip-odometer.ts";

test("calculates end odometer using rounded kilometers", () => {
  assert.equal(calculateEndOdometer(1200, 1500, false), 1202);
});

test("calculates end odometer using rounded miles", () => {
  assert.equal(calculateEndOdometer(1200, 2414.016, true), 1202);
});

test("leaves end odometer unset when the trip has no starting reading", () => {
  assert.equal(calculateEndOdometer(null, 1500, false), null);
});

test("rejects odometer values outside the safe integer range", () => {
  assert.throws(
    () => calculateEndOdometer(Number.MAX_SAFE_INTEGER, 1000, false),
    /Invalid trip odometer data/,
  );
});
