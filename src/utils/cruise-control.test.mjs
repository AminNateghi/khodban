import assert from "node:assert/strict";
import test from "node:test";
import { adjustCruiseSpeed, exceedsCruiseSpeed } from "./cruise-control.ts";

test("only reports speed above the cruise speed", () => {
  assert.equal(exceedsCruiseSpeed(80, 80), false);
  assert.equal(exceedsCruiseSpeed(80.1, 80), true);
  assert.equal(exceedsCruiseSpeed(null, 80), false);
});

test("adjusts cruise speed by five km/h and does not go below zero", () => {
  assert.equal(adjustCruiseSpeed(80, 1), 85);
  assert.equal(adjustCruiseSpeed(80, -1), 75);
  assert.equal(adjustCruiseSpeed(0, -1), 0);
});
