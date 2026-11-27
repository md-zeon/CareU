import { serializeJsonLd } from "@/lib/support/seo";

/** Injects a JSON LD graph. Callers supply only content backed by visible page data. */
export function StructuredData({
  id,
  data,
}: {
  id: string;
  data: Record<string, unknown>;
}) {
  return (
    <script
      id={id}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
