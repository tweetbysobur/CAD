import sharp from "sharp";
import { z } from "zod";
import { one, query } from "./db";

/** Pictures a person sends with an instruction. The page makes them small first, and the server makes them anew. */
export const MAX_PICTURES = 4;
export const sent = z.array(z.string().max(3_000_000).regex(/^[A-Za-z0-9+/]+={0,2}$/)).max(MAX_PICTURES).default([]);
export class PictureError extends Error {}

/** A fresh JPEG of a sane size. Very tall pages keep their top, where the design is decided. */
export async function smaller(bytes: Buffer, width = 1280, height = 2000): Promise<string> {
  try {
    const picture = sharp(bytes, { limitInputPixels: 60_000_000 }).rotate().flatten({ background: "#ffffff" });
    const { data } = await picture.resize({ width, withoutEnlargement: true }).toBuffer({ resolveWithObject: true });
    const { width: w = width, height: h = height } = await sharp(data).metadata();
    return (await sharp(data).extract({ left: 0, top: 0, width: w, height: Math.min(h, height) }).jpeg({ quality: 80 }).toBuffer()).toString("base64");
  } catch { throw new PictureError("One of the pictures could not be read. Send a JPEG, PNG or WebP."); }
}

export type Inspiration = { id: string; run_id: string; jpeg: string; notes: string };
export const inspiration = async (userId: string, conversationId: string) =>
  (await query<Inspiration>("SELECT id, run_id, jpeg, notes FROM run_pictures WHERE user_id = $1 AND conversation_id = $2 ORDER BY created_at DESC, position LIMIT 6", [userId, conversationId]));
export const noteInspiration = (userId: string, id: string, notes: string) => query("UPDATE run_pictures SET notes = $3 WHERE id = $2 AND user_id = $1", [userId, id, notes]);
export const oneInspiration = (userId: string, id: string) => one<{ jpeg: string }>("SELECT jpeg FROM run_pictures WHERE user_id = $1 AND id = $2", [userId, id]);
