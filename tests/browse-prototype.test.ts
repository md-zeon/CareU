import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { getShopBrowseResult } from "../lib/mock/browse/index.ts";

describe("shop browse prototype", () => {
  test("returns all browseable products without requiring a query", () => {
    const result = getShopBrowseResult(new URLSearchParams());
    assert.equal(result.scenario, "default");
    assert.ok(result.data);
    assert.ok(result.data.items.length > 0);
    assert.equal(result.data.surface, "shop");
    assert.equal(result.data.appliedFilters.sort, "featured");
  });

  test("supports category filter and pagination state", () => {
    const result = getShopBrowseResult(new URLSearchParams("category=cat-mobile&page=1"));
    assert.ok(result.data);
    assert.ok(result.data.items.every((item) => item.categoryId === "cat-mobile"));
  });

  test("empty scenario returns empty shop result, not null", () => {
    const result = getShopBrowseResult(new URLSearchParams(), { scenario: "empty" });
    assert.equal(result.scenario, "empty");
    assert.ok(result.data);
    assert.equal(result.data.items.length, 0);
    assert.equal(result.data.totalCount, 0);
  });
});
