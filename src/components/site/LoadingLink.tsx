"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { showRouteLoading } from "@/components/site/PageTransition";

type Props = Omit<ComponentProps<typeof Link>, "href"> & { href: string };

export function LoadingLink({ href, onClick, ...props }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const target = href;

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || pathname === target
    ) return;
    event.preventDefault();
    showRouteLoading();
    window.requestAnimationFrame(() => router.push(href));
  };

  return <Link href={href} onClick={handleClick} {...props} />;
}
