import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { MAX_SIDE, shrinkImage } from '../src/lib/images.js';

/** A big, detailed photo, like one straight off a phone camera. */
async function phonePhoto(width = 4000, height = 3000) {
  const noise = Buffer.alloc(width * height * 3);
  for (let i = 0; i < noise.length; i++) noise[i] = (i * 2654435761) >>> 24;
  return sharp(noise, { raw: { width, height, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
}

describe('shrinking uploaded photos', () => {
  it('makes a big phone photo much smaller and no wider than the limit', async () => {
    const input = await phonePhoto();
    const out = await shrinkImage(input, 'image/jpeg');
    expect(out).not.toBeNull();
    expect(out!.contentType).toBe('image/jpeg');
    expect(out!.buffer.length).toBeLessThan(input.length / 3);
    const meta = await sharp(out!.buffer).metadata();
    expect(Math.max(meta.width!, meta.height!)).toBeLessThanOrEqual(MAX_SIDE);
  });

  it('keeps transparency for a PNG logo', async () => {
    const logo = await sharp({ create: { width: 3000, height: 3000, channels: 4, background: { r: 255, g: 80, b: 20, alpha: 0.5 } } }).png().toBuffer();
    const out = await shrinkImage(logo, 'image/png');
    if (out) {
      expect(out.contentType).toBe('image/png');
      expect((await sharp(out.buffer).metadata()).hasAlpha).toBe(true);
    }
  });

  it('does not shrink a photo that was already shrunk', async () => {
    const once = await shrinkImage(await phonePhoto(), 'image/jpeg');
    expect(await shrinkImage(once!.buffer, 'image/jpeg')).toBeNull();
  });
});
