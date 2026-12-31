import Link from "next/link";
import { Mascot } from "@/components/mascot";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 p-6 text-center">
      <Mascot height={140} /><h1>This page does not exist</h1><Link href="/" className="btn">Go to the start page</Link>
    </main>
  );
}
