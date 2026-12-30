"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Asks the server for the page again while something on it is still going. */
export function Refresh({ every = 1500 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) router.refresh(); }, every);
    return () => clearInterval(timer);
  }, [router, every]);
  return null;
}
