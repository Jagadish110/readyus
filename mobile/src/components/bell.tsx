import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useInbox } from '@/lib/inbox';
import { useSession } from '@/lib/session';
import { color, font } from '@/lib/theme';

/** The bell in each mode's top bar, with the number of unread notifications. Hidden for guests. */
export function Bell() {
  const { session } = useSession();
  const { unread } = useInbox();
  if (!session) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      onPress={() => router.push('/notifications' as never)}
      hitSlop={6}
      style={styles.button}
    >
      <Ionicons name={unread ? 'notifications' : 'notifications-outline'} size={20} color={color.text} />
      {unread > 0 ? (
        <View style={styles.count}>
          <Text style={styles.countText}>{unread > 9 ? '9+' : unread}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: color.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { fontFamily: font.heavy, fontSize: 10.5, color: color.white },
});
