import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { one, query } from "./db";
import { allowAccount, LimitError } from "./limits";

const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const SESSION_DAYS = 30;
const MAX_FAILURES = 8;

export type User = { id: string; email: string; name: string };
export type GitHubPerson = { id: number; login: string; name: string };
export class AuthError extends Error {}

const email = z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address."));
export const registration = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80),
  email,
  password: z.string().min(10, "Use at least 10 characters for your password.").max(200),
  code: z.string().default(""),
});
export const credentials = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) });

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}:${(await derive(password, salt, 64)).toString("base64")}`;
}

async function matches(password: string, stored: string): Promise<boolean> {
  const [salt = "", hash = ""] = stored.split(":");
  const expected = Buffer.from(hash, "base64");
  const actual = await derive(password, Buffer.from(salt, "base64"), 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Anyone can join. Setting a code closes this CAD to everyone who does not have it. */
export const signupNeedsCode = () => Boolean(process.env.CAD_SIGNUP_CODE);

function codeMatches(given: string): boolean {
  const wanted = process.env.CAD_SIGNUP_CODE;
  return Boolean(wanted) && timingSafeEqual(Buffer.from(hashToken(given)), Buffer.from(hashToken(wanted!)));
}

export async function register(input: z.infer<typeof registration>): Promise<User> {
  if (signupNeedsCode() && !codeMatches(input.code)) throw new AuthError("That invite code is not right.");
  await allowAccount().catch((error) => { throw error instanceof LimitError ? new AuthError(error.message) : error; });
  const user = await one<User>(
    "INSERT INTO users (email, name, password_hash, is_owner) VALUES ($1, $2, $3, NOT EXISTS (SELECT 1 FROM users)) ON CONFLICT (email) DO NOTHING RETURNING id, email, name",
    [input.email, input.name, await hashPassword(input.password)],
  );
  if (!user) throw new AuthError("An account with this email already exists. Sign in instead.");
  await audit(user.id, "registered");
  return user;
}

/**
 * GitHub says who this is. Opens the account that belongs to it, connects it to the account that is signed in, or makes a new one.
 * An account with the same email is never opened this way, because CAD does not check emails.
 */
export async function enterWithGitHub(person: GitHubPerson, current?: User): Promise<User> {
  const known = await one<User>("UPDATE users SET github_login = $2 WHERE github_id = $1 RETURNING id, email, name", [person.id, person.login]);
  if (known && current && known.id !== current.id) throw new AuthError("That GitHub account already belongs to another CAD account.");
  if (known) {
    await audit(known.id, "signed_in", "github");
    return known;
  }
  if (current) {
    if (!(await one("UPDATE users SET github_id = $2, github_login = $3 WHERE id = $1 AND github_id IS NULL RETURNING id", [current.id, person.id, person.login])))
      throw new AuthError("Your account is connected to a different GitHub account.");
    await audit(current.id, "github_connected", person.login);
    return current;
  }
  if (signupNeedsCode()) throw new AuthError("This CAD is open by invitation. Create your account with your code, then connect GitHub.");
  await allowAccount().catch((error) => { throw error instanceof LimitError ? new AuthError(error.message) : error; });
  const made = await one<User>(
    "INSERT INTO users (email, name, github_id, github_login) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING id, email, name",
    [`${person.id}+${person.login}@users.noreply.github.com`.toLowerCase(), person.name, person.id, person.login],
  );
  if (!made) throw new AuthError("That did not work. Try again.");
  await audit(made.id, "registered", "github");
  return made;
}

export const githubLogin = async (userId: string) => (await one<{ github_login: string | null }>("SELECT github_login FROM users WHERE id = $1", [userId]))?.github_login ?? undefined;

// Compared against when the email is unknown, so the reply takes as long either way.
const decoy = hashPassword(randomBytes(12).toString("hex"));

export async function signIn(input: z.infer<typeof credentials>): Promise<User> {
  const failures = await one<{ n: number }>(
    "SELECT count(*)::int AS n FROM audit_logs WHERE action = 'sign_in_failed' AND subject = $1 AND created_at > now() - interval '15 minutes'",
    [input.email],
  );
  if ((failures?.n ?? 0) >= MAX_FAILURES) throw new AuthError("Too many attempts. Wait 15 minutes, then try again.");
  const row = await one<User & { password_hash: string | null }>("SELECT id, email, name, password_hash FROM users WHERE email = $1", [input.email]);
  if (!(await matches(input.password, row?.password_hash ?? (await decoy))) || !row) {
    await audit(row?.id ?? null, "sign_in_failed", input.email);
    throw new AuthError("Email or password is wrong.");
  }
  await audit(row.id, "signed_in");
  return { id: row.id, email: row.email, name: row.name };
}

/** Returns the token for the cookie. Only its hash is stored. */
export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await query("DELETE FROM sessions WHERE expires_at < now()");
  await query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + $3::int * interval '1 day')", [hashToken(token), userId, SESSION_DAYS]);
  return token;
}

export const userForToken = (token: string) =>
  one<User>("SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()", [hashToken(token)]);

export const endSession = (token: string) => query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);

export const audit = (userId: string | null, action: string, subject = "") =>
  query("INSERT INTO audit_logs (user_id, action, subject) VALUES ($1, $2, $3)", [userId, action, subject]);
