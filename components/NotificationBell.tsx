import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getUnreadCount, subscribeToNotifications } from '../lib/notificationService';
import { supabase } from '../lib/supabase';

const colors = {
  white: '#ffffff',
  red: '#ef4444',
  olive: '#577f65',
};

interface NotificationBellProps {
  onPress?: () => void;
  iconColor?: string;
  iconSize?: number;
}

export default function NotificationBell({
  onPress,
  iconColor = colors.white,
  iconSize = 22,
}: NotificationBellProps) {
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    loadUnreadCount();
    setupRealtimeSubscription();
  }, []);

  const loadUnreadCount = async () => {
    const count = await getUnreadCount();
    setUnreadCount(count);
  };

  const setupRealtimeSubscription = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const channel = subscribeToNotifications(user.id, () => {
      loadUnreadCount();
    });

    return () => {
      channel.unsubscribe();
    };
  };

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      router.push('/admin/notifications');
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={handlePress}>
      <Ionicons name="notifications" size={iconSize} color={iconColor} />
      {unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: colors.white,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.white,
  },
});