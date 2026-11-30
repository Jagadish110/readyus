import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { modeForRole, registerForAlerts, screenFor, setUpChannels, unregisterFromAlerts, type InboxItem } from '@/lib/notifications';
import { useSession } from '@/lib/session';

/** Mounted once under the session: registers this phone for alerts after login, and opens the right screen when one is tapped. */
export function AlertsBridge() {
  const { session, ready, setMode } = useSession();
  const userId = session?.user.id ?? null;
  // Alerts are an Android feature; on the web preview there is nothing to set up.
  const enabled = Platform.OS === 'android';

  useEffect(() => {
    if (enabled) void setUpChannels();
  }, [enabled]);

  // Register once per login; forget the phone on logout.
  useEffect(() => {
    if (!ready || !enabled) return;
    if (userId) void registerForAlerts();
    else void unregisterFromAlerts();
  }, [userId, ready, enabled]);

  // A tap on an alert, while the app is open or closed.
  useEffect(() => {
    if (!enabled) return;
    function open(response: Notifications.NotificationResponse | null) {
      if (!response) return;
      const data = response.notification.request.content.data as { href?: string; role?: InboxItem['role']; channel?: string; title?: string } | undefined;
      // The alert's own text is on screen already; the data says which side of the app and which screen.
      if (data?.role) setMode(modeForRole(data.role));
      const target = screenFor(data?.role, data?.href, data?.channel, data?.title);
      setTimeout(() => router.navigate(target as never), 250);
    }
    const last = Notifications.getLastNotificationResponse();
    if (last && ready) open(last);
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [ready, enabled, setMode]);

  return null;
}
