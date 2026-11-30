import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { api } from './api';
import type { Mode } from './session';

/**
 * Phone alerts. Two ways in, one set of rules:
 * - From the app itself (lib/inbox.tsx): while the app runs it reads new notifications from the server and shows
 *   them here. This works today, with no extra setup.
 * - Through Firebase, once google-services.json and the server key exist: the server sends them even when the app
 *   is fully closed. Until then registerForAlerts() simply finds no Firebase and does nothing.
 */

/** Loud and long: someone is waiting for this person right now. */
export const RING_CHANNEL = 'order-ring';
export const UPDATES_CHANNEL = 'updates';
/** Channels made by earlier builds. Android keeps a channel's sound for ever, so a new sound needs a new channel. */
const OLD_CHANNELS = ['new-orders'];

export type InboxItem = {
  id: string;
  role: 'customer' | 'seller' | 'delivery' | 'admin';
  channel: 'order' | 'payment' | 'delivery' | 'approval' | 'system';
  title: string;
  body: string;
  href: string | null;
  read_at: string | null;
  created_at: string;
};

export type Level = 'ring' | 'normal' | 'quiet';

/**
 * How loudly each notification arrives. Ring: a shop's new order and a rider's new delivery. Customers get a normal
 * alert for every step the shop takes (accepted, preparing, packed, rider assigned, on the way, delivered). Quiet
 * (list only): a shop's own progress it does not have to act on, and online-payment messages the app does not use.
 */
export function levelOf(item: Pick<InboxItem, 'role' | 'title' | 'channel'>): Level {
  const title = item.title.toLowerCase();
  if (item.role === 'seller' && title.startsWith('new order')) return 'ring';
  if (item.role === 'delivery' && title.startsWith('new delivery')) return 'ring';
  if (item.role === 'seller' && /^(order delivered|order paid online|rider picked up)/.test(title)) return 'quiet';
  // Online payments are not part of the app (cash on delivery only).
  if (item.channel === 'payment' && item.role === 'customer' && /pay now|payment/.test(title)) return 'quiet';
  return 'normal';
}

/** The mode a notification belongs to: a seller's order opens the shop, a rider's delivery the rider screens. */
export const modeForRole = (role: InboxItem['role']): Mode => (role === 'seller' ? 'seller' : role === 'delivery' ? 'rider' : 'customer');

/** Website paths in a notification (made for the site) become screens in the app. */
export function screenFor(role: string | undefined, href: string | null | undefined, channel?: string, title?: string): string {
  const path = href ?? '/';
  const heading = (title ?? '').toLowerCase();
  if (role === 'seller') {
    if (heading.startsWith('a rider joined')) return '/delivery-team';
    return channel === 'approval' || channel === 'system' ? '/seller' : '/seller/orders';
  }
  if (role === 'delivery' || role === 'rider') return heading.includes('received your cash') ? '/rider/history' : '/rider';
  const order = /^\/orders\/([0-9a-f-]{36})/i.exec(path);
  return order ? `/order/${order[1]}` : '/customer/orders';
}

// Every alert pops up and plays its channel's sound, also while the app is open: on Android a silent alert
// does not pop up at all.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** The channels must exist before an alert arrives, or Android drops it into a silent fallback. */
export async function setUpChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(RING_CHANNEL, {
    name: 'New orders and deliveries',
    description: 'Rings for a new order at your shop or a new delivery for you.',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'order_ring.wav',
    vibrationPattern: [0, 800, 400, 800, 400, 800, 400, 800],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
  await Notifications.setNotificationChannelAsync(UPDATES_CHANNEL, {
    name: 'Order updates',
    description: 'Your orders, deliveries and shop news.',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
  });
  for (const id of OLD_CHANNELS) await Notifications.deleteNotificationChannelAsync(id).catch(() => {});
}

/** Asks once for permission to show alerts. Returns false when the person said no. */
export async function allowAlerts(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Shows one notification on this phone, on the ring channel or the normal one. Quiet ones only go in the list. */
export async function presentLocally(item: InboxItem) {
  const level = levelOf(item);
  if (level === 'quiet' || Platform.OS !== 'android') return;
  await Notifications.scheduleNotificationAsync({
    identifier: item.id,
    content: {
      title: item.title,
      body: item.body,
      data: { href: item.href, role: item.role, channel: item.channel, title: item.title, id: item.id },
      sound: level === 'ring' ? 'order_ring.wav' : 'default',
      priority: level === 'ring' ? Notifications.AndroidNotificationPriority.MAX : Notifications.AndroidNotificationPriority.HIGH,
    },
    trigger: { channelId: level === 'ring' ? RING_CHANNEL : UPDATES_CHANNEL },
  });
}

let registered: string | null = null;
/** True once Firebase delivers alerts to this phone, so the app stops showing the same ones itself. */
export const firebaseActive = () => registered !== null;

/** Tells the server this phone's Firebase token, when this build has Firebase. Does nothing without it. */
export async function registerForAlerts(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await setUpChannels();
    if (!(await allowAlerts())) return;
    const device = await Notifications.getDevicePushTokenAsync();
    const token = String(device.data);
    if (token === registered) return;
    await api('/v1/push/devices', { body: { token } });
    registered = token;
  } catch {
    // No Firebase in this build yet, or the server has phone alerts off: the app shows alerts itself instead.
  }
}

/** Stops Firebase alerts for this phone at logout, so the next person on it does not get them. */
export async function unregisterFromAlerts() {
  if (Platform.OS !== 'android' || !registered) return;
  const token = registered;
  registered = null;
  try {
    await api('/v1/push/devices/remove', { body: { token } });
  } catch {
    // The server drops a dead token on its own.
  }
}
