import { redirect } from "next/navigation";
import { Entrance } from "@/components/entrance";
import { SignInForm } from "@/components/forms";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Sign in" };
export default async function Page() {
  if (await currentUser()) redirect("/overview");
  return <Entrance title="Sign in" lead="Your rules and projects are where you left them."><SignInForm /></Entrance>;
}
