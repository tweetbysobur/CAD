"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { signOutAction } from "@/app/actions";
import { Icon } from "./icons";
import { Mark } from "./mascot";

const LINKS = [["/overview", "Build", "build"], ["/projects", "Projects", "projects"], ["/profile", "Your rules", "rules"]] as const;

function Panel({ name }: { name: string }) {
  const path = usePathname();
  return (
    <div className="flex h-full flex-col gap-6 bg-desk p-3 pt-[max(16px,env(safe-area-inset-top))] pb-[max(12px,env(safe-area-inset-bottom))]">
      <Link href="/" className="flex min-h-11 items-center gap-2.5 px-2 text-lg font-semibold tracking-[-0.02em]"><Mark size={30} /> CAD</Link>
      <nav aria-label="Main" className="space-y-1">
        {LINKS.map(([href, label, icon]) => {
          const here = path === href || path.startsWith(`${href}/`) || (href === "/overview" && path.startsWith("/workspace"));
          return <Link key={href} href={href} aria-current={here ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-[10px] px-3 font-medium ${here ? "bg-mat text-white" : "text-ink hover:bg-mat-pale"}`}><Icon name={icon} className={here ? "" : "text-mat-text"} />{label}</Link>;
        })}
      </nav>
      <form action={signOutAction} className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 pl-3">
        <span className="min-w-0 truncate font-medium">{name}</span>
        <button className="btn btn-text min-h-11 px-3">Sign out</button>
      </form>
    </div>
  );
}

export function Nav({ name }: { name: string }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  useEffect(() => drawer.current?.close(), [path]);
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 lg:block"><Panel name={name} /></aside>
      <header className="sticky top-0 z-10 flex items-center justify-between bg-paper px-4 pt-[max(6px,env(safe-area-inset-top))] pb-1.5 lg:hidden">
        <button className="-ml-2 grid size-11 place-items-center rounded-[10px] active:bg-mat-pale" aria-label="Open the menu" onClick={() => drawer.current?.showModal()}><Icon name="menu" size={24} /></button>
        <Link href="/" className="flex min-h-11 items-center gap-2 font-semibold"><Mark size={28} /> CAD</Link>
      </header>
      <dialog ref={drawer} aria-label="Menu" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="drawer m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-desk text-ink">
        <Panel name={name} />
      </dialog>
    </>
  );
}
