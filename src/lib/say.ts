import { cookies } from "next/headers";

const COOKIE = "cad_said";

/** Keeps a short message for the next page. In the address, anyone could make CAD say anything with a link. */
export async function say(to: string, message: string): Promise<string> {
  (await cookies()).set(COOKIE, message, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 20 });
  return to;
}
export const said = async () => (await cookies()).get(COOKIE)?.value;
/** The next try worked, so an older message must not show. */
export const hush = async () => void (await cookies()).delete(COOKIE);
