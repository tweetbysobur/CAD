import { Nav } from "@/components/nav";
import { requireUser } from "@/lib/session";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="lg:flex">
      <Nav name={user.name} />
      <main className="mx-auto w-full max-w-[1080px] min-w-0 px-4 pt-3 pb-16 sm:px-8 lg:pt-6">{children}</main>
    </div>
  );
}
