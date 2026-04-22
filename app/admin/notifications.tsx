import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabase';
import {
  fetchNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllNotifications,
  subscribeToNotifications,
  getUnreadCount,
} from '../../lib/notificationService';

const colors = {
  ivy: '#122b2f',
  forest: '#2d4c4e',
  olive: '#577f65',
  sage: '#9cc7b3',
  blue: '#2a5fab',
  stone: '#d4d1cc',
  chalk: '#ecece4',
  grey: '#e6e8e7',
  chalk50: '#f5f8f1',
  white: '#ffffff',
  black: '#000000',
  red: '#ef4444',
  orange: '#f97316',
  green: '#22c55e',
  purple: '#a855f7',
  yellow: '#eab308',
};

type FilterType = 'all' | 'unread' | 'info' | 'warning' | 'critical' | 'success';

interface Notification {
  id: string;
  user_id: string;
  type: 'info' | 'warning' | 'critical' | 'success';
  category: string;
  title: string;
  message: string;
  action_url: string | null;
  metadata: any;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

const notificationTypeConfig = {
  info: { icon: 'information-circle', color: colors.blue, bgColor: `${colors.blue}15` },
  warning: { icon: 'warning', color: colors.orange, bgColor: `${colors.orange}15` },
  critical: { icon: 'alert-circle', color: colors.red, bgColor: `${colors.red}15` },
  success: { icon: 'checkmark-circle', color: colors.green, bgColor: `${colors.green}15` },
};

const categoryIcons: Record<string, string> = {
  detection: 'camera',
  user: 'person',
  system: 'settings',
  security: 'shield',
  milestone: 'trophy',
};

export default function NotificationsScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filteredNotifications, setFilteredNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    loadNotifications();
    setupRealtimeSubscription();
  }, []);

  useEffect(() => {
    applyFilter();
  }, [notifications, filter]);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const data = await fetchNotifications(100);
      setNotifications(data);
      
      const count = await getUnreadCount();
      setUnreadCount(count);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const setupRealtimeSubscription = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const channel = subscribeToNotifications(user.id, (newNotification) => {
      setNotifications((prev) => [newNotification, ...prev]);
      setUnreadCount((prev) => prev + 1);
    });

    return () => {
      channel.unsubscribe();
    };
  };

  const applyFilter = () => {
    let filtered = [...notifications];

    if (filter === 'unread') {
      filtered = filtered.filter((n) => !n.is_read);
    } else if (filter !== 'all') {
      filtered = filtered.filter((n) => n.type === filter);
    }

    setFilteredNotifications(filtered);
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadNotifications();
  }, []);

  const handleNotificationPress = async (notification: Notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }

    if (notification.action_url) {
      router.push(notification.action_url as any);
    }
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  const handleDeleteNotification = async (notificationId: string) => {
    Alert.alert('Delete Notification', 'Are you sure you want to delete this notification?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteNotification(notificationId);
          setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
        },
      },
    ]);
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear All Notifications',
      'Are you sure you want to delete all notifications? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await deleteAllNotifications();
            setNotifications([]);
            setUnreadCount(0);
          },
        },
      ]
    );
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getFilterCounts = () => {
    return {
      all: notifications.length,
      unread: notifications.filter((n) => !n.is_read).length,
      info: notifications.filter((n) => n.type === 'info').length,
      warning: notifications.filter((n) => n.type === 'warning').length,
      critical: notifications.filter((n) => n.type === 'critical').length,
      success: notifications.filter((n) => n.type === 'success').length,
    };
  };

  const counts = getFilterCounts();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.olive} />
        <Text style={styles.loadingText}>Loading notifications...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={[colors.ivy, colors.forest]} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.push('/admin/home')}>
            <Ionicons name="arrow-back" size={24} color={colors.white} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => router.push('/admin/notification-settings')}
          >
            <Ionicons name="settings-outline" size={22} color={colors.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Notifications</Text>
          <Text style={styles.headerSubtitle}>
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}` : 'All caught up!'}
          </Text>
        </View>

        {/* Quick Actions */}
        {notifications.length > 0 && (
          <View style={styles.quickActions}>
            {unreadCount > 0 && (
              <TouchableOpacity style={styles.quickActionBtn} onPress={handleMarkAllAsRead}>
                <Ionicons name="checkmark-done" size={18} color={colors.white} />
                <Text style={styles.quickActionText}>Mark all read</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.quickActionBtn} onPress={handleClearAll}>
              <Ionicons name="trash-outline" size={18} color={colors.white} />
              <Text style={styles.quickActionText}>Clear all</Text>
            </TouchableOpacity>
          </View>
        )}
      </LinearGradient>

      {/* Filter Tabs */}
      <View style={styles.filterSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <TouchableOpacity
            style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterChipText, filter === 'all' && styles.filterChipTextActive]}>
              All ({counts.all})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, filter === 'unread' && styles.filterChipActive]}
            onPress={() => setFilter('unread')}
          >
            <View style={[styles.filterDot, { backgroundColor: colors.olive }]} />
            <Text style={[styles.filterChipText, filter === 'unread' && styles.filterChipTextActive]}>
              Unread ({counts.unread})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, filter === 'info' && styles.filterChipActive]}
            onPress={() => setFilter('info')}
          >
            <View style={[styles.filterDot, { backgroundColor: colors.blue }]} />
            <Text style={[styles.filterChipText, filter === 'info' && styles.filterChipTextActive]}>
              Info ({counts.info})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, filter === 'warning' && styles.filterChipActive]}
            onPress={() => setFilter('warning')}
          >
            <View style={[styles.filterDot, { backgroundColor: colors.orange }]} />
            <Text style={[styles.filterChipText, filter === 'warning' && styles.filterChipTextActive]}>
              Warnings ({counts.warning})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, filter === 'critical' && styles.filterChipActive]}
            onPress={() => setFilter('critical')}
          >
            <View style={[styles.filterDot, { backgroundColor: colors.red }]} />
            <Text style={[styles.filterChipText, filter === 'critical' && styles.filterChipTextActive]}>
              Critical ({counts.critical})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, filter === 'success' && styles.filterChipActive]}
            onPress={() => setFilter('success')}
          >
            <View style={[styles.filterDot, { backgroundColor: colors.green }]} />
            <Text style={[styles.filterChipText, filter === 'success' && styles.filterChipTextActive]}>
              Success ({counts.success})
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Notifications List */}
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.scrollContent}
      >
        {filteredNotifications.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="notifications-off-outline" size={64} color={colors.sage} />
            </View>
            <Text style={styles.emptyTitle}>
              {filter === 'unread' ? 'All caught up!' : 'No notifications'}
            </Text>
            <Text style={styles.emptyText}>
              {filter === 'unread'
                ? "You're up to date with all notifications"
                : filter === 'all'
                ? "You don't have any notifications yet"
                : `No ${filter} notifications at the moment`}
            </Text>
          </View>
        ) : (
          <View style={styles.notificationsList}>
            {filteredNotifications.map((notification, index) => {
              const config = notificationTypeConfig[notification.type];
              const isFirstOfDay =
                index === 0 ||
                new Date(notification.created_at).toDateString() !==
                  new Date(filteredNotifications[index - 1].created_at).toDateString();

              return (
                <View key={notification.id}>
                  {/* Date Separator */}
                  {isFirstOfDay && (
                    <View style={styles.dateSeparator}>
                      <View style={styles.dateLine} />
                      <Text style={styles.dateText}>
                        {new Date(notification.created_at).toDateString() === new Date().toDateString()
                          ? 'Today'
                          : new Date(notification.created_at).toDateString() ===
                            new Date(Date.now() - 86400000).toDateString()
                          ? 'Yesterday'
                          : new Date(notification.created_at).toLocaleDateString('en-US', {
                              weekday: 'long',
                              month: 'long',
                              day: 'numeric',
                            })}
                      </Text>
                      <View style={styles.dateLine} />
                    </View>
                  )}

                  {/* Notification Card */}
                  <TouchableOpacity
                    style={[
                      styles.notificationCard,
                      !notification.is_read && styles.notificationCardUnread,
                    ]}
                    onPress={() => handleNotificationPress(notification)}
                    activeOpacity={0.7}
                  >
                    {/* Unread Indicator */}
                    {!notification.is_read && <View style={styles.unreadIndicator} />}

                    {/* Icon */}
                    <View style={[styles.notificationIcon, { backgroundColor: config.bgColor }]}>
                      <Ionicons name={config.icon as any} size={24} color={config.color} />
                    </View>

                    {/* Content */}
                    <View style={styles.notificationContent}>
                      <View style={styles.notificationHeader}>
                        <Text style={styles.notificationTitle} numberOfLines={2}>
                          {notification.title}
                        </Text>
                        <View style={styles.categoryBadge}>
                          <Ionicons
                            name={categoryIcons[notification.category] as any}
                            size={12}
                            color={colors.olive}
                          />
                        </View>
                      </View>

                      <Text style={styles.notificationMessage} numberOfLines={3}>
                        {notification.message}
                      </Text>

                      <View style={styles.notificationFooter}>
                        <Text style={styles.notificationTime}>{formatTimeAgo(notification.created_at)}</Text>
                        {notification.action_url && (
                          <View style={styles.actionIndicator}>
                            <Ionicons name="arrow-forward" size={14} color={colors.sage} />
                          </View>
                        )}
                      </View>
                    </View>

                    {/* Delete Button */}
                    <TouchableOpacity
                      style={styles.deleteBtn}
                      onPress={() => handleDeleteNotification(notification.id)}
                    >
                      <Ionicons name="close" size={20} color={colors.forest} />
                    </TouchableOpacity>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.chalk50,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.chalk50,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: '600',
    color: colors.forest,
  },
  header: {
    paddingTop: Platform.OS === 'android' ? 56 : 68,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  headerContent: {
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.72)',
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    gap: 10,
  },
  quickActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  quickActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
  filterSection: {
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.grey,
    paddingVertical: 12,
  },
  filterScroll: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.chalk50,
    borderWidth: 1,
    borderColor: colors.grey,
  },
  filterChipActive: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.forest,
  },
  filterChipTextActive: {
    color: colors.white,
  },
  filterDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.ivy,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: colors.forest,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: '80%',
  },
  notificationsList: {
    paddingHorizontal: 20,
  },
  dateSeparator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    gap: 12,
  },
  dateLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.grey,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.forest,
  },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.grey,
    position: 'relative',
  },
  notificationCardUnread: {
    borderColor: colors.olive,
    borderWidth: 2,
  },
  unreadIndicator: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.olive,
    borderWidth: 2,
    borderColor: colors.white,
  },
  notificationIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  notificationTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: colors.ivy,
    lineHeight: 20,
    marginRight: 8,
  },
  categoryBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.chalk50,
  },
  notificationMessage: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.forest,
    lineHeight: 20,
    marginBottom: 8,
  },
  notificationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notificationTime: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.sage,
  },
  actionIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.chalk50,
  },
});

