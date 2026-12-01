import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

function source(relativePath: string) {
  return readFileSync(new URL(relativePath, import.meta.url), "utf8");
}

describe("shell landmark ownership", () => {
  test("AC-12 the storefront layout owns the only main and skip link for seller routes", () => {
    const storefrontLayout = source("../../app/[locale]/(storefront)/layout.tsx");
    const sellerShell = source("../../components/seller/SellerShell.tsx");

    assert.equal(storefrontLayout.includes('<main id="main"'), true);
    assert.equal(storefrontLayout.includes("<ShellSkipLink />"), true);
    assert.equal(
      sellerShell.includes('as="main"'),
      false,
      "SellerShell must not add a second main inside the storefront layout",
    );
    assert.equal(
      sellerShell.includes("ShellSkipLinkClient"),
      false,
      "SellerShell must reuse the storefront layout skip link",
    );
  });

  test("AC-12 the admin shell owns the only main and skip link for admin routes", () => {
    const adminLayout = source("../../app/[locale]/(admin)/layout.tsx");
    const adminShell = source("../../components/admin/AdminShell.tsx");

    assert.equal(adminLayout.includes("<main"), false);
    assert.equal(adminLayout.includes("ShellSkipLink"), false);
    assert.equal(adminShell.includes('<main id="main"'), true);
    assert.equal(adminShell.includes("ShellSkipLinkClient"), true);
  });
});
