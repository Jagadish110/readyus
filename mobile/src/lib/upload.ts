import * as ImagePicker from 'expo-image-picker';
import { api } from './api';

export type PickResult = { ok: true; url: string } | { ok: false; cancelled?: boolean; message: string };
export type PickedFile = { uri: string; contentType: string; extension: string };
type Picked = { ok: true; file: PickedFile } | { ok: false; cancelled?: boolean; message: string };

/**
 * One photo from the gallery or camera, compressed. There is deliberately no crop step: Android's crop screen has only
 * a small "CROP" word to save with, and going back from it dropped the photo without a word. Tiles and banners trim
 * photos to fit on their own. The phone's own photo picker needs no permission; only the camera asks for one.
 */
async function pickPhoto(source: 'gallery' | 'camera', quality: number): Promise<Picked> {
  try {
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) return { ok: false, message: 'Localty cannot use the camera. Allow it in your phone’s settings, or choose a photo from the gallery.' };
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality };
    const picked = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    const asset = picked.canceled ? undefined : picked.assets[0];
    if (!asset) return { ok: false, cancelled: true, message: '' };

    // Compressing keeps a PNG as PNG and turns everything else (HEIC and WebP too) into JPEG, though asset.mimeType
    // still names the original. asset.fileSize is the original's size as well, so size is left to storage to judge.
    const png = asset.uri.toLowerCase().endsWith('.png');
    return { ok: true, file: { uri: asset.uri, contentType: png ? 'image/png' : 'image/jpeg', extension: png ? 'png' : 'jpg' } };
  } catch {
    return { ok: false, message: source === 'camera' ? 'The camera could not be opened. Choose a photo from the gallery instead.' : 'That photo could not be opened. Please choose another one.' };
  }
}

/**
 * Picks a photo from the gallery (or camera) and uploads it for the signed-in seller's shop, the way the website does:
 * the backend picks the path and hands over a one-time link, then the file goes straight to storage.
 */
export async function pickAndUploadPhoto(kind: 'product' | 'shop', source: 'gallery' | 'camera' = 'gallery'): Promise<PickResult> {
  // The backend trims stored photos to 1400px, so compressing the full-size photo this much does not show.
  const picked = await pickPhoto(source, 0.5);
  if (!picked.ok) return picked;

  const { uri, contentType, extension } = picked.file;
  try {
    const link = await api<{ uploadUrl: string; publicUrl: string }>('/v1/seller/uploads', { body: { kind, contentType } });
    const form = new FormData();
    form.append('cacheControl', '3600');
    // React Native reads a local file from its uri when it is appended like this.
    form.append('', { uri, name: `photo.${extension}`, type: contentType } as unknown as Blob);
    await putForm(link.uploadUrl, form);
    return { ok: true, url: link.publicUrl };
  } catch (failed) {
    return { ok: false, message: failed instanceof Error ? failed.message : 'The photo could not be uploaded. Check your connection.' };
  }
}

const TOO_BIG = 'This photo is over 5 MB. Take it again in the camera’s normal mode, not 50 MP, or choose another one.';

/**
 * Sends the form, and throws a message fit to show when storage does not take it. This uses React Native's
 * XMLHttpRequest, which reads the file from its uri: Expo's global fetch cannot send a file appended as
 * { uri, name, type } ("Unsupported FormDataPart implementation").
 */
function putForm(url: string, form: FormData): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', url);
    request.setRequestHeader('x-upsert', 'false');
    // A few MB on a weak signal can take well over a minute.
    request.timeout = 180000;
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) return resolve();
      // Storage answers "too large" as a 413, or as a 400 with 413 in its text.
      const tooBig = request.status === 413 || /"413"|maximum allowed size/i.test(request.responseText ?? '');
      reject(new Error(tooBig ? TOO_BIG : 'The photo could not be uploaded. Please try again.'));
    };
    request.onerror = () => reject(new Error('The photo could not be uploaded. Check your connection.'));
    request.ontimeout = () => reject(new Error('The upload took too long. Check your connection and try again.'));
    request.send(form);
  });
}

/** A photo of a licence or certificate, from the camera or gallery, kept sharp enough to read every line. */
export async function pickCertificate(source: 'gallery' | 'camera') {
  return pickPhoto(source, 0.8);
}

/** Puts a licence photo in the shop's private documents folder and sends it, with its number, to the reviewers. */
export async function submitDocument(kind: 'fssai' | 'gst', file: PickedFile, number: string, validUntil?: string) {
  const link = await api<{ uploadUrl: string; path: string }>('/v1/seller/documents/uploads', { body: { kind, contentType: file.contentType } });
  const form = new FormData();
  form.append('cacheControl', '3600');
  form.append('', { uri: file.uri, name: `${kind}.${file.extension}`, type: file.contentType } as unknown as Blob);
  await putForm(link.uploadUrl, form);
  await api('/v1/seller/documents', { body: { kind, number: number.trim(), path: link.path, ...(kind === 'fssai' ? { validUntil } : {}) } });
}
