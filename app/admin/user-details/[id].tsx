import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Animated,
  Dimensions,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../../lib/supabase';
import { Image } from 'react-native';

const { width } = Dimensions.get('window');
const HEADER_MAX_HEIGHT = 280;
const HEADER_MIN_HEIGHT = Platform.OS === 'ios' ? 88 : 72;
const HEADER_SCROLL_DISTANCE = HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT;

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
  green: '#22c55e',
  orange: '#f97316',
};

interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_active: string;
}

interface Detection {
  id: string;
  component_name: string;
  confidence: number;
  image_uri: string;
  created_at: string;
}

interface ActivityLog {
  id: string;
  activity_type: string;
  activity_description: string;
  component_name: string | null;
  created_at: string;
}

interface UserStats {
  totalDetections: number;
  avgConfidence: number;
  favoriteComponent: string;
  lastActive: string;
  successRate: number;
  totalLogins: number;
  totalSaves: number;
}

const activityIcons: Record<string, string> = {
  login: 'log-in',
  logout: 'log-out',
  detection: 'camera',
  component_save: 'bookmark',
  component_unsave: 'bookmark-outline',
  upload_gallery: 'cloud-upload',
  upload_camera: 'camera',
};

const activityColors: Record<string, string> = {
  login: colors.green,
  logout: colors.red,
  detection: colors.blue,
  component_save: colors.olive,
  component_unsave: colors.stone,
  upload_gallery: colors.sage,
  upload_camera: colors.sage,
};

export default function UserDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = id ? decodeURIComponent(id) : '';

  const scrollY = useRef(new Animated.Value(0)).current;
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [recentActivity, setRecentActivity] = useState<ActivityLog[]>([]);
  const [stats, setStats] = useState<UserStats>({
    totalDetections: 0,
    avgConfidence: 0,
    favoriteComponent: 'N/A',
    lastActive: 'Never',
    successRate: 0,
    totalLogins: 0,
    totalSaves: 0,
  });

  const [selectedTab, setSelectedTab] = useState<'detections' | 'activity'>('detections');

  useEffect(() => {
    checkAdminAccess();
    fetchUserDetails();
  }, []);

  const checkAdminAccess = async () => {
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();
    if (!currentUser) {
      router.replace('/');
      return;
    }

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', currentUser.id)
      .single();

    if (profile?.role !== 'admin') {
      router.replace('/staff/home');
    }
  };

  const fetchUserDetails = async () => {
    setLoading(true);
    try {
      // Fetch user profile
      const { data: profileData, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profileError) throw profileError;
      setUser(profileData);

      // Fetch detections
      const { data: detectionsData, error: detectionsError } = await supabase
        .from('staff_history')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20);

      if (detectionsError) throw detectionsError;
      setDetections(detectionsData || []);

      // Fetch recent activity
      const { data: activityData, error: activityError } = await supabase
        .from('activity_logs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20);

      if (activityError) throw activityError;
      setRecentActivity(activityData || []);

      // Calculate stats
      const totalDetections = detectionsData?.length || 0;
      const avgConfidence =
        totalDetections > 0
          ? detectionsData!.reduce((sum, d) => sum + d.confidence, 0) / totalDetections
          : 0;

      // Favorite component
      const componentCounts = new Map<string, number>();
      detectionsData?.forEach((d) => {
        componentCounts.set(d.component_name, (componentCounts.get(d.component_name) || 0) + 1);
      });
      const favoriteComponent =
        Array.from(componentCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

      // Success rate
      const successRate =
        totalDetections > 0
          ? (detectionsData!.filter((d) => d.confidence >= 0.6).length / totalDetections) * 100
          : 0;

      // Total logins
      const totalLogins =
        activityData?.filter((a) => a.activity_type === 'login').length || 0;

      // Total saves
      const totalSaves =
        activityData?.filter((a) => a.activity_type === 'component_save').length || 0;

      setStats({
        totalDetections,
        avgConfidence,
        favoriteComponent,
        lastActive: profileData.last_active || 'Never',
        successRate,
        totalLogins,
        totalSaves,
      });
    } catch (error) {
      console.error('Error fetching user details:', error);
      Alert.alert('Error', 'Failed to load user details');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!user) return;

    Alert.alert(
      `${user.is_active ? 'Deactivate' : 'Activate'} User`,
      `Are you sure you want to ${user.is_active ? 'deactivate' : 'activate'} ${user.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('user_profiles')
                .update({ is_active: !user.is_active })
                .eq('id', userId);

              if (error) throw error;

              Alert.alert('Success', `User ${user.is_active ? 'deactivated' : 'activated'} successfully`);
              fetchUserDetails();
            } catch (error) {
              console.error('Error toggling status:', error);
              Alert.alert('Error', 'Failed to update user status');
            }
          },
        },
      ]
    );
  };

  const handleDeleteUser = () => {
    if (!user) return;

    Alert.alert(
      'Delete User',
      `Are you sure you want to permanently delete ${user.full_name}? This action cannot be undone and will delete all their detections and activity logs.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase.from('user_profiles').delete().eq('id', userId);

              if (error) throw error;

              Alert.alert('Success', 'User deleted successfully');
              router.back();
            } catch (error) {
              console.error('Error deleting user:', error);
              Alert.alert('Error', 'Failed to delete user');
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTimeAgo = (dateString: string) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDate(dateString);
  };

  // Animated header values
  const headerHeight = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE],
    outputRange: [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
    extrapolate: 'clamp',
  });

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
    outputRange: [1, 1, 0],
    extrapolate: 'clamp',
  });

  const headerTitleOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
    outputRange: [0, 0, 1],
    extrapolate: 'clamp',
  });

  const headerScale = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE],
    outputRange: [1, 0.8],
    extrapolate: 'clamp',
  });

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.olive} />
        <Text style={styles.loadingText}>Loading user details...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color={colors.red} />
        <Text style={styles.errorTitle}>User not found</Text>
        <TouchableOpacity style={styles.errorButton} onPress={() => router.back()}>
          <Text style={styles.errorButtonText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Animated Header */}
      <Animated.View style={[styles.header, { height: headerHeight }]}>
        <LinearGradient colors={[colors.ivy, colors.forest]} style={StyleSheet.absoluteFill}>
          {/* Back Button & Title (visible when scrolled) */}
          <View style={styles.headerTop}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color={colors.white} />
            </TouchableOpacity>

            <Animated.Text style={[styles.headerTitleSmall, { opacity: headerTitleOpacity }]}>
              {user.full_name}
            </Animated.Text>

            <View style={{ width: 44 }} />
          </View>

          {/* User Profile Card (visible when not scrolled) */}
          <Animated.View
            style={[
              styles.profileCard,
              {
                opacity: headerOpacity,
                transform: [{ scale: headerScale }],
              },
            ]}
          >
            <LinearGradient
              colors={user.is_active ? [colors.sage, colors.olive] : [colors.stone, colors.grey]}
              style={styles.avatarLarge}
            >
              <Ionicons
                name={user.role === 'admin' ? 'shield-checkmark' : 'person'}
                size={48}
                color={colors.white}
              />
            </LinearGradient>

            <Text style={styles.userName}>{user.full_name}</Text>
            <Text style={styles.userEmail}>{user.email}</Text>

            <View style={styles.badgeRow}>
              {user.role === 'admin' && (
                <View style={styles.roleBadge}>
                  <Ionicons name="shield" size={12} color={colors.white} />
                  <Text style={styles.roleBadgeText}>Admin</Text>
                </View>
              )}

              <View style={[styles.statusBadge, { backgroundColor: user.is_active ? colors.green : colors.red }]}>
                <View style={styles.statusDot} />
                <Text style={styles.statusBadgeText}>{user.is_active ? 'Active' : 'Inactive'}</Text>
              </View>
            </View>
          </Animated.View>
        </LinearGradient>
      </Animated.View>

      {/* Scrollable Content */}
      <Animated.ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingTop: HEADER_MAX_HEIGHT }}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: false,
        })}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats Grid */}
        <View style={styles.statsSection}>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Ionicons name="camera" size={24} color={colors.sage} />
              <Text style={styles.statValue}>{stats.totalDetections}</Text>
              <Text style={styles.statLabel}>Detections</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="trending-up" size={24} color={colors.blue} />
              <Text style={styles.statValue}>{(stats.avgConfidence * 100).toFixed(1)}%</Text>
              <Text style={styles.statLabel}>Avg Accuracy</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="checkmark-circle" size={24} color={colors.olive} />
              <Text style={styles.statValue}>{stats.successRate.toFixed(0)}%</Text>
              <Text style={styles.statLabel}>Success Rate</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="log-in" size={24} color={colors.green} />
              <Text style={styles.statValue}>{stats.totalLogins}</Text>
              <Text style={styles.statLabel}>Total Logins</Text>
            </View>
          </View>
        </View>

        {/* User Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>User Information</Text>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <View style={styles.infoIconWrap}>
                <Ionicons name="cube-outline" size={18} color={colors.olive} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Favorite Component</Text>
                <Text style={styles.infoValue}>{stats.favoriteComponent}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoIconWrap}>
                <Ionicons name="calendar-outline" size={18} color={colors.blue} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Joined</Text>
                <Text style={styles.infoValue}>{formatDate(user.created_at)}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoIconWrap}>
                <Ionicons name="time-outline" size={18} color={colors.sage} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Last Active</Text>
                <Text style={styles.infoValue}>{formatTimeAgo(stats.lastActive)}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoIconWrap}>
                <Ionicons name="bookmark-outline" size={18} color={colors.blue} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Total Saves</Text>
                <Text style={styles.infoValue}>{stats.totalSaves}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabsSection}>
          <View style={styles.tabsContainer}>
            <TouchableOpacity
              style={[styles.tab, selectedTab === 'detections' && styles.tabActive]}
              onPress={() => setSelectedTab('detections')}
            >
              <Ionicons
                name="camera"
                size={20}
                color={selectedTab === 'detections' ? colors.white : colors.forest}
              />
              <Text style={[styles.tabText, selectedTab === 'detections' && styles.tabTextActive]}>
                Detections ({detections.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, selectedTab === 'activity' && styles.tabActive]}
              onPress={() => setSelectedTab('activity')}
            >
              <Ionicons
                name="pulse"
                size={20}
                color={selectedTab === 'activity' ? colors.white : colors.forest}
              />
              <Text style={[styles.tabText, selectedTab === 'activity' && styles.tabTextActive]}>
                Activity ({recentActivity.length})
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tab Content */}
        <View style={styles.tabContent}>
          {selectedTab === 'detections' ? (
            // Detections List
            detections.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="camera-outline" size={48} color={colors.sage} />
                <Text style={styles.emptyText}>No detections yet</Text>
              </View>
            ) : (
              <View style={styles.detectionsList}>
                {detections.map((detection) => (
                  <TouchableOpacity
                    key={detection.id}
                    style={styles.detectionCard}
                    onPress={() =>
                      router.push(
                        `/staff/component/${encodeURIComponent(detection.component_name)}?confidence=${
                          detection.confidence
                        }&imageUri=${encodeURIComponent(detection.image_uri)}`
                      )
                    }
                  >
                    <Image source={{ uri: detection.image_uri }} style={styles.detectionImage} />

                    <View style={styles.detectionInfo}>
                      <Text style={styles.detectionComponent}>{detection.component_name}</Text>
                      <View style={styles.detectionMeta}>
                        <View style={styles.confidenceBadge}>
                          <Text style={styles.confidenceText}>
                            {(detection.confidence * 100).toFixed(1)}%
                          </Text>
                        </View>
                        <Text style={styles.detectionTime}>{formatTimeAgo(detection.created_at)}</Text>
                      </View>
                    </View>

                    <Ionicons name="chevron-forward" size={20} color={colors.sage} />
                  </TouchableOpacity>
                ))}
              </View>
            )
          ) : (
            // Activity List
            recentActivity.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="pulse-outline" size={48} color={colors.sage} />
                <Text style={styles.emptyText}>No recent activity</Text>
              </View>
            ) : (
              <View style={styles.activityList}>
                {recentActivity.map((activity) => (
                  <View key={activity.id} style={styles.activityCard}>
                    <View
                      style={[
                        styles.activityIcon,
                        { backgroundColor: `${activityColors[activity.activity_type]}20` },
                      ]}
                    >
                      <Ionicons
                        name={activityIcons[activity.activity_type] as any}
                        size={20}
                        color={activityColors[activity.activity_type]}
                      />
                    </View>

                    <View style={styles.activityInfo}>
                      <Text style={styles.activityDescription}>{activity.activity_description}</Text>
                      {activity.component_name && (
                        <Text style={styles.activityComponent}>{activity.component_name}</Text>
                      )}
                      <Text style={styles.activityTime}>{formatTimeAgo(activity.created_at)}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )
          )}
        </View>

        {/* Action Buttons */}
        {user.role !== 'admin' && (
          <View style={styles.actionsSection}>
            <TouchableOpacity style={styles.actionButton} onPress={handleToggleStatus}>
              <Ionicons
                name={user.is_active ? 'pause-circle-outline' : 'play-circle-outline'}
                size={22}
                color={user.is_active ? colors.orange : colors.green}
              />
              <Text style={[styles.actionButtonText, { color: user.is_active ? colors.orange : colors.green }]}>
                {user.is_active ? 'Deactivate User' : 'Activate User'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={handleDeleteUser}>
              <Ionicons name="trash-outline" size={22} color={colors.red} />
              <Text style={[styles.actionButtonText, { color: colors.red }]}>Delete User</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 40 }} />
      </Animated.ScrollView>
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
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.chalk50,
    padding: 20,
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.ivy,
    marginTop: 16,
    marginBottom: 8,
  },
  errorButton: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.olive,
  },
  errorButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.white,
  },

  // Animated Header
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    overflow: 'hidden',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingHorizontal: 20,
    paddingBottom: 12,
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
  headerTitleSmall: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.white,
  },
  profileCard: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  avatarLarge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    elevation: 8,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  userName: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.white,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.blue,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.white,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },

  // Scroll View
  scrollView: {
    flex: 1,
  },

  // Stats Section
  statsSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.grey,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.ivy,
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.forest,
    textAlign: 'center',
  },

  // Section
  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.ivy,
    marginBottom: 16,
  },
  infoCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.grey,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.chalk50,
  },
  infoIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.chalk50,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.forest,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ivy,
  },

  // Tabs
  tabsSection: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.grey,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  tabActive: {
    backgroundColor: colors.olive,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.forest,
  },
  tabTextActive: {
    color: colors.white,
  },

  // Tab Content
  tabContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: colors.forest,
  },

  // Detections
  detectionsList: {
    gap: 12,
  },
  detectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.grey,
  },
  detectionImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: colors.chalk50,
  },
  detectionInfo: {
    flex: 1,
  },
  detectionComponent: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ivy,
    marginBottom: 6,
  },
  detectionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  confidenceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: colors.olive,
  },
  confidenceText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },
  detectionTime: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.sage,
  },

  // Activity
  activityList: {
    gap: 12,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.grey,
  },
  activityIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityInfo: {
    flex: 1,
  },
  activityDescription: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ivy,
    marginBottom: 4,
  },
  activityComponent: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.olive,
    marginBottom: 4,
  },
  activityTime: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.sage,
  },

  // Actions
  actionsSection: {
    paddingHorizontal: 20,
    paddingTop: 24,
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.grey,
  },
  deleteButton: {
    borderColor: colors.red,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '800',
  },
});