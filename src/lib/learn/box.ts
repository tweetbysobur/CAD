import { z } from "zod";

/**
 * Reads Box. This is the only code that talks to Box, and it can only send GET requests,
 * although the connected account may be allowed to do more.
 */
export class BoxError extends Error {}

const base = () => process.env.CAD_BOX_URL?.replace(/\/$/, "");
export const boxReady = () => Boolean(base());
export const BOX_ID = /^\d{1,20}$/;
const TEXT = /\.(md|markdown|txt)$/i;
const MAX_SIZE = 120_000;

async function get(path: string): Promise<Response> {
  if (!base()) throw new BoxError("Box is not connected yet.");
  const response = await fetch(base() + path, { method: "GET", signal: AbortSignal.timeout(30_000) });
  if (response.ok) return response;
  if (response.status === 404) throw new BoxError("Box has nothing there.");
  if (response.status === 401 || response.status === 403) throw new BoxError("Box refused. Connect Box to this CAD again.");
  if (response.status === 429) throw new BoxError("Box asks CAD to slow down. Try again in a minute.");
  throw new BoxError(`Box answered with error ${response.status}.`);
}
const checked = (id: string) => {
  if (!BOX_ID.test(id)) throw new BoxError("That is not a Box folder or file.");
  return id;
};

const entry = z.object({ id: z.string(), type: z.string(), name: z.string(), size: z.number().optional() });
export type BoxFile = { id: string; name: string };
export type BoxFolder = { id: string; name: string; parent?: string; folders: BoxFile[]; files: BoxFile[]; others: number };

/** One folder: the folders in it, and the text documents CAD can read. Folder 0 is the whole account. */
export async function boxFolder(id: string): Promise<BoxFolder> {
  const [about, items] = await Promise.all([get(`/2.0/folders/${checked(id)}?fields=name,parent`), get(`/2.0/folders/${id}/items?fields=id,type,name,size&limit=1000`)]);
  const folder = z.object({ name: z.string(), parent: z.object({ id: z.string() }).nullish() }).parse(await about.json());
  const { entries } = z.object({ entries: z.array(entry) }).parse(await items.json());
  const readable = entries.filter((e) => e.type === "file" && TEXT.test(e.name) && (e.size ?? 0) <= MAX_SIZE);
  const folders = entries.filter((e) => e.type === "folder");
  const short = ({ id, name }: BoxFile) => ({ id, name });
  return { id, name: id === "0" ? "All files" : folder.name, parent: folder.parent?.id, folders: folders.map(short), files: readable.map(short), others: entries.length - readable.length - folders.length };
}

export async function readBoxFile(id: string): Promise<{ name: string; text: string }> {
  const file = z.object({ name: z.string(), size: z.number() }).parse(await (await get(`/2.0/files/${checked(id)}?fields=name,size`)).json());
  if (!TEXT.test(file.name) || file.size > MAX_SIZE) throw new BoxError("CAD reads .md and .txt files up to 120 KB.");
  return { name: file.name, text: await (await get(`/2.0/files/${id}/content`)).text() };
}
export const boxFileUrl = (id: string) => `https://app.box.com/file/${id}`;
