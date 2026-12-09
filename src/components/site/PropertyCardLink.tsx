"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import { showRouteLoading } from "@/components/site/PageTransition";
import { withReturnTo } from "@/lib/navigation-return";

export function PropertyCardLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const returnTo = `${pathname}${query ? `?${query}` : ""}`;
  const destination = href.startsWith("/properties/") ? withReturnTo(href, returnTo) : href;
  const openProperty = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || pathname === href) return;
    event.preventDefault();
    showRouteLoading();
    window.requestAnimationFrame(() => router.push(destination));
  };
  return <Link href={destination} onClick={openProperty} className={className}>{children}</Link>;
}
