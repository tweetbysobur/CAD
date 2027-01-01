import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createSession, endSession, SESSION_DAYS, userForToken, type User } from "./auth";

const COOKIE = "cad_session";

export const currentUser = cache(async (): Promise<User | undefined> => {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? userForToken(token) : undefined;
});

export async function requireUser(): Promise<User> {
  return (await currentUser()) ?? redirect("/sign-in");
}

export async function startSession(userId: string): Promise<void> {
  (await cookies()).set(COOKIE, await createSession(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function stopSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await endSession(token);
  jar.delete(COOKIE);
}

/** Proves that a trip to GitHub and back was started from this session. Undefined when nobody is signed in. */
export async function sessionMark(): Promise<string | undefined> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token && createHash("sha256").update(`github app ${token}`).digest("base64url");
}
