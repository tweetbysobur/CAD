"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { signOutAction, themeAction } from "@/app/actions";
import { Mark } from "./mascot";

const LINKS = [["/overview", "Build"], ["/projects", "Projects"], ["/profile", "Your rules"]] as const;

function Panel({ name }: { name: string }) {
  const path = usePathname();
  return (
    <div className="flex h-full flex-col gap-6 p-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))]">
      <Link href="/" className="flex items-center gap-2.5 px-2 text-lg font-semibold"><Mark size={30} /> CAD</Link>
      <nav aria-label="Main" className="space-y-1">
        {LINKS.map(([href, label]) => {
          const here = path === href || path.startsWith(`${href}/`) || (href === "/overview" && path.startsWith("/workspace"));
          return <Link key={href} href={href} aria-current={here ? "page" : undefined} className={`flex min-h-11 items-center rounded-[10px] px-3 font-medium ${here ? "bg-mat-pale text-mat-text" : "text-ink hover:bg-mat-pale"}`}>{label}</Link>;
        })}
      </nav>
      <div className="mt-auto space-y-2 border-t border-line pt-4">
        <p className="truncate px-3 font-medium">{name}</p>
        <form action={themeAction} className="flex gap-1">
          <button name="theme" value="light" className="btn btn-text">Light</button>
          <button name="theme" value="dark" className="btn btn-text">Dark</button>
        </form>
        <form action={signOutAction}><button className="btn btn-text">Sign out</button></form>
      </div>
    </div>
  );
}

export function Nav({ name }: { name: string }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  useEffect(() => drawer.current?.close(), [path]);
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-line bg-paper lg:block"><Panel name={name} /></aside>
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-paper px-4 pt-[max(8px,env(safe-area-inset-top))] pb-2 lg:hidden">
        <button className="btn btn-text -ml-2" onClick={() => drawer.current?.showModal()}>Menu</button>
        <Link href="/" aria-label="CAD, start page"><Mark /></Link>
      </header>
      <dialog ref={drawer} aria-label="Menu" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-paper text-ink backdrop:bg-black/45">
        <Panel name={name} />
      </dialog>
    </>
  );
}
