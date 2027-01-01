import Link from "next/link";
import { EmptyPlot } from "@/components/empty-plot";

export default function NotFound() {
  return <EmptyPlot title="Nothing stands here" text="This page does not exist, or it is not yours to open."><Link href="/projects" className="btn">See your projects</Link></EmptyPlot>;
}
