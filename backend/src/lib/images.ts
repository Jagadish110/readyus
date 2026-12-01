import sharp from 'sharp';
import { config } from '../config.js';
import { asService } from './db.js';
import { supabase } from './supabase.js';

/**
 * Shrinks the photos shops upload. Sellers send phone photos of 1 to 5 MB straight to storage (the app and the
 * website both use a one-time upload link), but a dish tile or shop banner needs a fraction of that. A worker in
 * this process looks for big photos every couple of minutes and writes a smaller copy back at the same path, so
 * every saved link keeps working and nothing in the database changes. Each processed photo is marked
 * `shrunk` in its storage metadata, so it is never processed twice (re-shrinking would keep lowering quality), and
 * the first runs shrink everything uploaded before this existed.
 */

export const IMAGE_BUCKET = 'product-images';
/** Photos above this size get shrunk. */
export const SHRINK_ABOVE_BYTES = 350 * 1024;
/** Longest side after shrinking: sharp on a phone and on the website's largest banner. */
export const MAX_SIDE = 1400;

export type Shrunk = { buffer: Buffer; contentType: string };

/**
 * A smaller copy of one photo, or null when it would not be smaller. Turns the photo upright from the phone's
 * rotation flag and drops camera data. Transparent PNGs (cut-out dish photos) become WebP, which keeps the
 * transparency at a fraction of the size; the file keeps its name, and its content type says WebP.
 */
export async function shrinkImage(input: Buffer, mimetype: string): Promise<Shrunk | null> {
  const image = sharp(input, { failOn: 'none' }).rotate();
  const meta = await image.metadata();
  const resized = image.resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true });

  let out: Shrunk;
  if (mimetype === 'image/webp' || (mimetype === 'image/png' && meta.hasAlpha)) {
    out = { buffer: await resized.webp({ quality: 80, alphaQuality: 90 }).toBuffer(), contentType: 'image/webp' };
  } else {
    out = { buffer: await resized.jpeg({ quality: 78, mozjpeg: true }).toBuffer(), contentType: 'image/jpeg' };
  }
  return out.buffer.length < input.length * 0.9 ? out : null;
}

type BigObject = { name: string; size: string; mimetype: string | null };
/** Photos that failed once in this process are not retried until a restart, so one bad file cannot loop. */
const failed = new Set<string>();

/** One pass: shrinks up to `limit` big photos. Returns how many were replaced. */
export async function shrinkStoredImages(limit = 8, log?: { warn: (obj: object, message: string) => void }) {
  const rows = await asService((q) =>
    q.rows<BigObject>(
      `select name, metadata ->> 'size' as size, metadata ->> 'mimetype' as mimetype
         from storage.objects
        where bucket_id = $1
          and (metadata ->> 'size')::bigint > $2
          and coalesce(user_metadata ->> 'shrunk', '') = ''
          and created_at < now() - interval '1 minute'
        order by created_at desc
        limit $3`,
      [IMAGE_BUCKET, SHRINK_ABOVE_BYTES, limit + failed.size]
    )
  );

  let replaced = 0;
  for (const row of rows.filter((r) => !failed.has(r.name)).slice(0, limit)) {
    try {
      const download = await supabase.storage.from(IMAGE_BUCKET).download(row.name);
      if (download.error || !download.data) throw download.error ?? new Error('download failed');
      const input = Buffer.from(await download.data.arrayBuffer());
      const mimetype = row.mimetype ?? 'image/jpeg';
      // A photo that cannot get smaller is written back unchanged, only to mark it, so it is never looked at again.
      const shrunk = (await shrinkImage(input, mimetype)) ?? { buffer: input, contentType: mimetype };
      const upload = await supabase.storage.from(IMAGE_BUCKET).upload(row.name, shrunk.buffer, {
        upsert: true,
        contentType: shrunk.contentType,
        cacheControl: '31536000',
        metadata: { shrunk: '1' }
      });
      if (upload.error) throw upload.error;
      if (shrunk.buffer !== input) replaced += 1;
    } catch (error) {
      failed.add(row.name);
      log?.warn({ object: row.name, cause: (error as Error).message }, 'could not shrink photo');
    }
  }
  return replaced;
}

/** Runs the pass every two minutes inside the server. Returns a function that stops it. */
export function startImageWorker(log: { info: (obj: object, message: string) => void; warn: (obj: object, message: string) => void }) {
  if (!config.DATABASE_URL) return () => undefined;
  let running = false;
  const tick = () => {
    if (running) return;
    running = true;
    shrinkStoredImages(8, log)
      .then((count) => {
        if (count > 0) log.info({ count }, 'shrank photos');
      })
      .catch((error) => log.warn({ cause: (error as Error).message }, 'photo shrink pass failed'))
      .finally(() => {
        running = false;
      });
  };
  const first = setTimeout(tick, 20_000);
  const timer = setInterval(tick, 2 * 60_000);
  return () => {
    clearTimeout(first);
    clearInterval(timer);
  };
}
