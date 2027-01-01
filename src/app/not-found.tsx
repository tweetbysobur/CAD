import Link from "next/link";
import { EmptyPlot } from "@/components/empty-plot";

export default function NotFound() {
  return <main className="p-2.5"><EmptyPlot title="Nothing stands here" text="This page does not exist, or it is not yours to open."><Link href="/" className="btn">Go to the start page</Link></EmptyPlot></main>;
}
