import { l, type ScenarioOptions, type ScenarioResult, withScenario } from "../types.ts";
import type { MockMediaPlaceholder } from "./types.ts";

/**
 * PLACEHOLDER: media tiles for the seller catalogue prototype only.
 * A tile has a label and alt text, never a URL, upload control, or signed link.
 */
export const mockMediaPlaceholders: MockMediaPlaceholder[] = [
  { id: "media-vivo-1", productId: "prod-vivo-y28", slot: "primary", label: l("Front view", "সামনের দৃশ্য"), altText: l("Front view of the Vivo Y28 5G", "ভিভো ওয়াই২৮ ৫জির সামনের দৃশ্য"), placeholderOnly: true },
  { id: "media-vivo-2", productId: "prod-vivo-y28", slot: "gallery", label: l("Camera detail", "ক্যামেরার বিবরণ"), altText: l("Camera detail of the Vivo Y28 5G", "ভিভো ওয়াই২৮ ৫জির ক্যামেরার বিবরণ"), placeholderOnly: true },
  { id: "media-charger-1", productId: "prod-fast-charger", slot: "primary", label: l("Charger body", "চার্জারের গায়"), altText: l("White 65W fast charger", "সাদা ৬৫ ওয়াট ফাস্ট চার্জার"), placeholderOnly: true },
  { id: "media-laptop-1", productId: "prod-laptop", slot: "primary", label: l("Open laptop", "খোলা ল্যাপটপ"), altText: l("Open 14 inch laptop on a desk", "টেবিলে খোলা ১৪ ইঞ্চি ল্যাপটপ"), placeholderOnly: true },
  { id: "media-shirt-1", productId: "prod-cotton-shirt", slot: "primary", label: l("Shirt front", "শার্টের সামনে"), altText: l("Front of the men's cotton shirt", "পুরুষদের কটন শার্টের সামনে"), placeholderOnly: true },
  { id: "media-shirt-2", productId: "prod-cotton-shirt", slot: "detail", label: l("Fabric close up", "কাপড়ের কাছাকাছি দৃশ্য"), altText: l("Close up of the cotton fabric", "কটন কাপড়ের কাছাকাছি দৃশ্য"), placeholderOnly: true },
  { id: "media-cookware-1", productId: "prod-cookware", slot: "primary", label: l("Cookware set", "কুকওয়্যার সেট"), altText: l("Six piece non stick cookware set", "ছয় পিসের নন স্টিক কুকওয়্যার সেট"), placeholderOnly: true },
  { id: "media-cleanser-1", productId: "prod-cleanser", slot: "primary", label: l("Bottle", "বোতল"), altText: l("Gentle foaming cleanser bottle", "জেন্টল ফোমিং ক্লিনজারের বোতল"), placeholderOnly: true },
];

/** Media tiles are always fixture backed; there is no upload or URL path. */
export function getMockMediaPlaceholders(
  productId: string,
  options?: ScenarioOptions,
): ScenarioResult<MockMediaPlaceholder[]> {
  return withScenario(mockMediaPlaceholders.filter((item) => item.productId === productId), {
    ...options,
    emptyData: [],
  });
}
