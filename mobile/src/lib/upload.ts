import * as ImagePicker from 'expo-image-picker';
import { api } from './api';

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export type PickResult = { ok: true; url: string } | { ok: false; cancelled?: boolean; message: string };

/**
 * Picks a photo from the gallery (or camera) and uploads it for the signed-in seller's shop, the way the website does:
 * the backend picks the path and hands over a one-time link, then the file goes straight to storage.
 */
export async function pickAndUploadPhoto(
  kind: 'product' | 'shop',
  source: 'gallery' | 'camera' = 'gallery',
  aspect: [number, number] = [4, 3]
): Promise<PickResult> {
  const permission = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return { ok: false, message: source === 'camera' ? 'Allow the camera for Localty to take a photo.' : 'Allow photo access for Localty to choose a picture.' };

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect };
  const picked = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (picked.canceled || !picked.assets[0]) return { ok: false, cancelled: true, message: '' };

  const asset = picked.assets[0];
  const extension = (asset.uri.split('.').pop() ?? 'jpg').toLowerCase().split('?')[0] ?? 'jpg';
  const contentType = asset.mimeType && Object.values(TYPES).includes(asset.mimeType) ? asset.mimeType : TYPES[extension] ?? 'image/jpeg';
  if (asset.fileSize && asset.fileSize > MAX_BYTES) return { ok: false, message: 'Each photo must be under 5 MB.' };

  try {
    const link = await api<{ uploadUrl: string; publicUrl: string }>('/v1/seller/uploads', { body: { kind, contentType } });
    const form = new FormData();
    form.append('cacheControl', '3600');
    // React Native reads a local file from its uri when it is appended like this.
    form.append('', { uri: asset.uri, name: `photo.${extension}`, type: contentType } as unknown as Blob);
    const status = await putForm(link.uploadUrl, form);
    if (status < 200 || status >= 300) return { ok: false, message: 'The photo could not be uploaded. Please try again.' };
    return { ok: true, url: link.publicUrl };
  } catch (failed) {
    return { ok: false, message: failed instanceof Error ? failed.message : 'The photo could not be uploaded. Check your connection.' };
  }
}

/**
 * Sends the form with React Native's XMLHttpRequest. Expo's global fetch cannot send a file appended as
 * { uri, name, type } ("Unsupported FormDataPart implementation"); XMLHttpRequest reads the file from its uri.
 */
function putForm(url: string, form: FormData): Promise<number> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', url);
    request.setRequestHeader('x-upsert', 'false');
    request.timeout = 60000;
    request.onload = () => resolve(request.status);
    request.onerror = () => reject(new Error('The photo could not be uploaded. Check your connection.'));
    request.ontimeout = () => reject(new Error('The upload took too long. Check your connection and try again.'));
    request.send(form);
  });
}

export type PickedFile = { uri: string; contentType: string; extension: string };

/** A photo of a licence or certificate, from the camera or gallery. Not cropped, so every line on it stays readable. */
export async function pickCertificate(source: 'gallery' | 'camera'): Promise<{ ok: true; file: PickedFile } | { ok: false; cancelled?: boolean; message: string }> {
  const permission = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return { ok: false, message: source === 'camera' ? 'Allow the camera for Localty to take a photo.' : 'Allow photo access for Localty to choose a picture.' };
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
  const picked = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (picked.canceled || !picked.assets[0]) return { ok: false, cancelled: true, message: '' };
  const asset = picked.assets[0];
  if (asset.fileSize && asset.fileSize > MAX_BYTES) return { ok: false, message: 'The photo must be under 5 MB.' };
  const extension = (asset.uri.split('.').pop() ?? 'jpg').toLowerCase().split('?')[0] ?? 'jpg';
  const contentType = asset.mimeType && Object.values(TYPES).includes(asset.mimeType) ? asset.mimeType : TYPES[extension] ?? 'image/jpeg';
  return { ok: true, file: { uri: asset.uri, contentType, extension: extension in TYPES ? extension : 'jpg' } };
}

/** Puts a licence photo in the shop's private documents folder and sends it, with its number, to the reviewers. */
export async function submitDocument(kind: 'fssai' | 'gst', file: PickedFile, number: string, validUntil?: string) {
  const link = await api<{ uploadUrl: string; path: string }>('/v1/seller/documents/uploads', { body: { kind, contentType: file.contentType } });
  const form = new FormData();
  form.append('cacheControl', '3600');
  form.append('', { uri: file.uri, name: `${kind}.${file.extension}`, type: file.contentType } as unknown as Blob);
  const status = await putForm(link.uploadUrl, form);
  if (status < 200 || status >= 300) throw new Error('The certificate could not be uploaded. Please try again.');
  await api('/v1/seller/documents', { body: { kind, number: number.trim(), path: link.path, ...(kind === 'fssai' ? { validUntil } : {}) } });
}
