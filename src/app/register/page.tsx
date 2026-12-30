import { redirect } from "next/navigation";
import { Entrance } from "@/components/entrance";
import { RegisterForm } from "@/components/forms";
import { signupNeedsCode } from "@/lib/auth";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Create your account" };
export default async function Page() {
  if (await currentUser()) redirect("/overview");
  return <Entrance title="Create your account"><RegisterForm needsCode={await signupNeedsCode()} /></Entrance>;
}
