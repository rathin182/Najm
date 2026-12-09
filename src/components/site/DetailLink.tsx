"use client";

import { usePathname, useSearchParams } from "next/navigation";
import type { ComponentProps } from "react";
import { LoadingLink } from "@/components/site/LoadingLink";
import { withReturnTo } from "@/lib/navigation-return";

type Props = Omit<ComponentProps<typeof LoadingLink>, "href"> & { href: string };

/** Detail link that records the current page and filters for its back link. */
export function DetailLink({ href, children, ...props }: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const returnTo = `${pathname}${query ? `?${query}` : ""}`;
  return <LoadingLink href={withReturnTo(String(href), returnTo)} {...props}>{children}</LoadingLink>;
}
