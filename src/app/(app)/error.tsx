"use client";
import { EmptyPlot } from "@/components/empty-plot";

export default function Problem({ retry }: { retry: () => void }) {
  return <EmptyPlot title="Something went wrong" text="CAD could not show this page. Your work is saved."><button type="button" className="btn" onClick={retry}>Try again</button></EmptyPlot>;
}
