/**
 * Focused support context tests (spec 0012) for the optional order attachment contract.
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { hasSupportContextArgs } from "../lib/mock/support/logic.ts";

describe("Support order context (spec 0012)", () => {
  test("contact without an order or shipment has no context to validate", () => {
    assert.equal(hasSupportContextArgs(undefined, undefined), false);
  });

  test("a shipment-only link still has context that must be validated", () => {
    assert.equal(hasSupportContextArgs(undefined, "ship-2"), true);
  });

  test("an order link has context that must be validated", () => {
    assert.equal(hasSupportContextArgs("CU-1001", undefined), true);
  });
});
