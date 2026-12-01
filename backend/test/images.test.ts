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

  it('turns a transparent PNG into a smaller WebP that keeps the transparency', async () => {
    // A shaded round "dish" on a transparent background, like a cut-out menu photo.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="2400">
      <defs><radialGradient id="g"><stop offset="0" stop-color="#f6c06b"/><stop offset="0.7" stop-color="#d9772b"/><stop offset="1" stop-color="#7a3410"/></radialGradient></defs>
      <circle cx="1200" cy="1200" r="1100" fill="url(#g)"/>
      ${Array.from({ length: 60 }, (_, i) => `<circle cx="${300 + ((i * 397) % 1800)}" cy="${300 + ((i * 631) % 1800)}" r="${40 + (i % 5) * 18}" fill="#b3261e" opacity="0.85"/>`).join('')}
    </svg>`;
    const cutout = await sharp(Buffer.from(svg)).png().toBuffer();
    const out = await shrinkImage(cutout, 'image/png');
    expect(out).not.toBeNull();
    expect(out!.contentType).toBe('image/webp');
    expect(out!.buffer.length).toBeLessThan(cutout.length);
    expect((await sharp(out!.buffer).metadata()).hasAlpha).toBe(true);
  });

  it('does not shrink a photo that was already shrunk', async () => {
    const once = await shrinkImage(await phonePhoto(), 'image/jpeg');
    expect(await shrinkImage(once!.buffer, 'image/jpeg')).toBeNull();
  });
});
