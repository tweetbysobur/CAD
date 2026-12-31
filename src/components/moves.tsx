"use client";
import { useSelectedLayoutSegments } from "next/navigation";
import { ViewTransition } from "react";

/** One page leaves and the next one arrives. A refresh of the same page moves nothing. */
export function Page({ children }: { children: React.ReactNode }) {
  return <ViewTransition key={useSelectedLayoutSegments().join("/")} enter="page-in" exit="page-out" default="none"><div>{children}</div></ViewTransition>;
}

/** The same thing on two pages, such as a picture of an app. It travels from its old place to its new one. */
export function Same({ name, children }: { name: string; children: React.ReactNode }) {
  return <ViewTransition name={name} share={name === "street" ? "place" : "same"} default="none">{children}</ViewTransition>;
}
