import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PageContainer, PageHeader } from "@/components/storefront/primitives";
import { EmptyState, ErrorState, LoadingState } from "@/components/storefront/primitives";

export function SupportStatePage({
  kind,
  eyebrow,
  title,
  message,
  backLabel,
  backHref,
}: {
  kind: "loading" | "error" | "not_found";
  eyebrow: string;
  title: string;
  message: string;
  backLabel?: string;
  backHref?: string;
}) {
  const action =
    backLabel && backHref ? (
      <Link href={backHref} className={buttonVariants({ variant: "outline", size: "sm" })}>
        {backLabel}
      </Link>
    ) : undefined;

  return (
    <PageContainer className="space-y-6 py-8 sm:py-12">
      <PageHeader eyebrow={eyebrow} title={title} description={message} />
      {kind === "loading" ? (
        <LoadingState title={title} message={message} rows={6} />
      ) : kind === "error" ? (
        <div className="space-y-4">
          <ErrorState title={title} message={message} />
          {action}
        </div>
      ) : (
        <EmptyState title={title} message={message} action={action} />
      )}
    </PageContainer>
  );
}
