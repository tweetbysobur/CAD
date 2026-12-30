import type { User } from "./auth";
import { currentUser } from "./session";

export const refuse = (status: number, problem: string) => Response.json({ problem }, { status });

/** For routes that change something: a signed in person, calling from CAD's own pages. */
export async function guard(request: Request): Promise<User | Response> {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return refuse(403, "This request did not come from CAD.");
  return (await currentUser()) ?? refuse(401, "Sign in again to continue.");
}
