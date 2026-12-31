import { Nav } from "@/components/nav";
import { Page } from "@/components/moves";
import { requireUser } from "@/lib/session";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="lg:flex">
      <Nav name={user.name} />
      <main className="mx-auto w-full max-w-[1080px] min-w-0 px-4 pt-4 pb-20 sm:px-8 lg:pt-9"><Page>{children}</Page></main>
    </div>
  );
}
