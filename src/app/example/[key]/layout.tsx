import Link from "next/link";
import { Mark } from "@/components/mascot";

export const metadata = { robots: { index: false } };
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ key: string }> }) {
  const { key } = await params;
  return (
    <>
      <header className="bg-paper px-4 pt-[env(safe-area-inset-top)] sm:px-8">
        <Link href={`/example/${key}`} className="mx-auto flex h-16 max-w-5xl items-center gap-2.5 text-lg font-semibold"><Mark /> CAD</Link>
      </header>
      <main>{children}</main>
    </>
  );
}
