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
  const at = LINKS.findIndex(([href]) => path === href || path.startsWith(`${href}/`) || (href === "/overview" && path.startsWith("/workspace")));
  return (
    <div className="flex h-full flex-col gap-6 bg-desk p-3 pt-[max(16px,env(safe-area-inset-top))] pb-[max(12px,env(safe-area-inset-bottom))]">
      <Link href="/" className="flex min-h-11 items-center gap-2.5 px-2 text-lg font-semibold tracking-[-0.02em]"><Mark size={30} /> CAD</Link>
      <nav aria-label="Main" className="relative space-y-1">
        {at >= 0 && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-11 rounded-[12px] bg-mat transition-transform duration-250 ease-[var(--ease-move)]" style={{ transform: `translateY(${at * 48}px)` }} />}
        {LINKS.map(([href, label, icon], i) => {
          const here = i === at;
          return <Link key={href} href={href} aria-current={here ? "page" : undefined} className={`relative flex h-11 items-center gap-3 rounded-[12px] px-3 font-medium transition-colors duration-200 ${here ? "text-white" : "text-ink hover:text-mat-text"}`}><Icon name={icon} className={here ? "" : "text-edge"} />{label}</Link>;
        })}
      </nav>
      <form action={signOutAction} className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 pl-3">
        <Link href="/account" aria-current={path === "/account" ? "page" : undefined} className="flex min-h-11 min-w-0 flex-1 items-center font-medium transition-colors duration-150 hover:text-mat-text"><span className="truncate">{name}</span></Link>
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
      <dialog ref={drawer} aria-label="Menu" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="menu-drawer m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-desk text-ink">
        <Panel name={name} />
      </dialog>
    </>
  );
}
