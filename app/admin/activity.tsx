import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
  ActivityIndicator,
  TextInput,
  Modal,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabase';
import AdminSidebar from '../../components/adminSidebar';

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
};

interface ActivityLog {
  id: string;
  user_id: string;
  activity_type: string;
  activity_description: string;
  component_name: string | null;
  metadata: any;
  created_at: string;
  user_email?: string;
  user_name?: string;
}

type FilterType = 'all' | 'login' | 'logout' | 'detection' | 'component_save' | 'component_unsave' | 'upload_gallery' | 'upload_camera';
type TimeFilter = 'today' | 'week' | 'month' | 'all';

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
  component_save: colors.purple,
  component_unsave: colors.stone,
  upload_gallery: colors.olive,
  upload_camera: colors.sage,
};

const activityLabels: Record<string, string> = {
  login: 'Login',
  logout: 'Logout',
  detection: 'Detection',
  component_save: 'Saved',
  component_unsave: 'Unsaved',
  upload_gallery: 'Gallery Upload',
  upload_camera: 'Camera Capture',
};

export default function ActivityScreen() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [filteredActivities, setFilteredActivities] = useState<ActivityLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('today');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<ActivityLog | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  const scrollY = useState(new Animated.Value(0))[0];
  // Stats
  const [stats, setStats] = useState({
    totalActivities: 0,
    uniqueUsers: 0,
    mostActiveUser: '',
    mostCommonActivity: '',
  });

  useEffect(() => {
    checkAdminAccess();
    fetchActivities();
  }, [timeFilter]);

  useEffect(() => {
    applyFilters();
  }, [activities, searchQuery, filterType]);

  const checkAdminAccess = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace('/');
      return;
    }

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      router.replace('/staff/home');
    }
  };

  const fetchActivities = async () => {
    setLoading(true);
    try {
      // Calculate date range
      const now = new Date();
      let startDate = new Date();

      switch (timeFilter) {
        case 'today':
          startDate.setHours(0, 0, 0, 0);
          break;
        case 'week':
          startDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          startDate.setDate(now.getDate() - 30);
          break;
        case 'all':
          startDate = new Date('2020-01-01');
          break;
      }

      // Fetch activities
      const { data: activityData, error: activityError } = await supabase
        .from('activity_logs')
        .select('*')
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: false })
        .limit(500);

      if (activityError) throw activityError;

      // Fetch user details for each activity
      const activitiesWithUsers = await Promise.all(
        (activityData || []).map(async (activity) => {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('email, full_name')
            .eq('id', activity.user_id)
            .single();

          return {
            ...activity,
            user_email: profile?.email || 'Unknown',
            user_name: profile?.full_name || 'Unknown User',
          };
        })
      );

      setActivities(activitiesWithUsers);

      // Calculate stats
      const totalActivities = activitiesWithUsers.length;
      const uniqueUsers = new Set(activitiesWithUsers.map((a) => a.user_id)).size;

      // Most active user
      const userActivityCount = new Map<string, number>();
      activitiesWithUsers.forEach((a) => {
        userActivityCount.set(a.user_name, (userActivityCount.get(a.user_name) || 0) + 1);
      });
      const mostActiveUser =
        Array.from(userActivityCount.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

      // Most common activity
      const activityTypeCount = new Map<string, number>();
      activitiesWithUsers.forEach((a) => {
        activityTypeCount.set(
          a.activity_type,
          (activityTypeCount.get(a.activity_type) || 0) + 1
        );
      });
      const mostCommonActivity =
        activityLabels[
          Array.from(activityTypeCount.entries()).sort((a, b) => b[1] - a[1])[0]?.[0]
        ] || 'N/A';

      setStats({
        totalActivities,
        uniqueUsers,
        mostActiveUser,
        mostCommonActivity,
      });
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...activities];

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(
        (activity) =>
          activity.user_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          activity.user_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          activity.activity_description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          activity.component_name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply activity type filter
    if (filterType !== 'all') {
      filtered = filtered.filter((activity) => activity.activity_type === filterType);
    }

    setFilteredActivities(filtered);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchActivities();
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
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatFullDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

const headerHeight = scrollY.interpolate({
  inputRange: [0, 180],
  outputRange: [320, 80],
  extrapolate: 'clamp',
});

const headerOpacity = scrollY.interpolate({
  inputRange: [0, 120],
  outputRange: [1, 0],
  extrapolate: 'clamp',
});

  const handleActivityPress = (activity: ActivityLog) => {
    setSelectedActivity(activity);
    setDetailModalVisible(true);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.olive} />
        <Text style={styles.loadingText}>Loading activities...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AdminSidebar isOpen={sidebarOpen} closeSidebar={() => setSidebarOpen(false)} />

<Animated.View style={{ height: headerHeight, overflow: 'hidden' }}>
  <LinearGradient colors={[colors.ivy, colors.forest]} style={{ flex: 1, paddingHorizontal: 20, paddingTop: Platform.OS === 'android' ? 56 : 68 }}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.menuBtn} onPress={() => setSidebarOpen(true)}>
            <Ionicons name="menu" size={24} color={colors.white} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.filterBtn}
            onPress={() => setFilterModalVisible(true)}
          >
            <Ionicons name="filter" size={20} color={colors.white} />
            {filterType !== 'all' && <View style={styles.filterDot} />}
          </TouchableOpacity>
        </View>

        <Text style={styles.headerTitle}>Activity Monitor</Text>
    <Animated.View style={{ opacity: headerOpacity }}>
 
        <Text style={styles.headerSubtitle}>Real-time user activity tracking and logs</Text>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={colors.sage} style={styles.searchIcon} />
          <TextInput
            placeholder="Search by user, action, or component..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
            placeholderTextColor={colors.sage}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={colors.sage} />
            </TouchableOpacity>
          )}
        </View>
</Animated.View>
  </LinearGradient>
</Animated.View>
      {/* Quick Stats */}
      <View style={styles.statsSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.statCard}>
            <Ionicons name="pulse" size={24} color={colors.sage} />
            <Text style={styles.statValue}>{stats.totalActivities}</Text>
            <Text style={styles.statLabel}>Total Actions</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="people" size={24} color={colors.blue} />
            <Text style={styles.statValue}>{stats.uniqueUsers}</Text>
            <Text style={styles.statLabel}>Active Users</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="trophy" size={24} color={colors.olive} />
            <Text style={styles.statValue} numberOfLines={1}>
              {stats.mostActiveUser}
            </Text>
            <Text style={styles.statLabel}>Most Active</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="trending-up" size={24} color={colors.purple} />
            <Text style={styles.statValue}>{stats.mostCommonActivity}</Text>
            <Text style={styles.statLabel}>Top Action</Text>
          </View>
        </ScrollView>
      </View>

      {/* Time Filter Tabs */}
      <View style={styles.timeFilterSection}>
        <TouchableOpacity
          style={[styles.timeTab, timeFilter === 'today' && styles.timeTabActive]}
          onPress={() => setTimeFilter('today')}
        >
          <Text style={[styles.timeTabText, timeFilter === 'today' && styles.timeTabTextActive]}>
            Today
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.timeTab, timeFilter === 'week' && styles.timeTabActive]}
          onPress={() => setTimeFilter('week')}
        >
          <Text style={[styles.timeTabText, timeFilter === 'week' && styles.timeTabTextActive]}>
            7 Days
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.timeTab, timeFilter === 'month' && styles.timeTabActive]}
          onPress={() => setTimeFilter('month')}
        >
          <Text style={[styles.timeTabText, timeFilter === 'month' && styles.timeTabTextActive]}>
            30 Days
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.timeTab, timeFilter === 'all' && styles.timeTabActive]}
          onPress={() => setTimeFilter('all')}
        >
          <Text style={[styles.timeTabText, timeFilter === 'all' && styles.timeTabTextActive]}>
            All Time
          </Text>
        </TouchableOpacity>
      </View>

      {/* Activity Feed */}
      <Animated.ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={styles.scrollContent}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: false } // set true if all styles are animatable
          )}
          scrollEventThrottle={16}
      >
        {filteredActivities.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="pulse-outline" size={64} color={colors.sage} />
            <Text style={styles.emptyTitle}>No activities found</Text>
            <Text style={styles.emptyText}>
              {searchQuery || filterType !== 'all'
                ? 'Try adjusting your filters'
                : 'No user activities recorded yet'}
            </Text>
          </View>
        ) : (
          <View style={styles.activityList}>
            {filteredActivities.map((activity, index) => {
              const isFirstOfDay =
                index === 0 ||
                new Date(activity.created_at).toDateString() !==
                  new Date(filteredActivities[index - 1].created_at).toDateString();

              return (
                <View key={activity.id}>
                  {/* Date Separator */}
                  {isFirstOfDay && (
                    <View style={styles.dateSeparator}>
                      <View style={styles.dateLine} />
                      <Text style={styles.dateText}>
                        {new Date(activity.created_at).toLocaleDateString('en-US', {
                          weekday: 'long',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </Text>
                      <View style={styles.dateLine} />
                    </View>
                  )}

                  {/* Activity Item */}
                  <TouchableOpacity
                    style={styles.activityItem}
                    onPress={() => handleActivityPress(activity)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.activityTimeline}>
                      <View
                        style={[
                          styles.activityDot,
                          { backgroundColor: activityColors[activity.activity_type] },
                        ]}
                      />
                      {index < filteredActivities.length - 1 && <View style={styles.timelineLine} />}
                    </View>

                    <View style={styles.activityCard}>
                      <View style={styles.activityHeader}>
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
                          <View style={styles.activityTitleRow}>
                            <Text style={styles.activityUser}>{activity.user_name}</Text>
                            <View
                              style={[
                                styles.activityTypeBadge,
                                { backgroundColor: activityColors[activity.activity_type] },
                              ]}
                            >
                              <Text style={styles.activityTypeBadgeText}>
                                {activityLabels[activity.activity_type]}
                              </Text>
                            </View>
                          </View>

                          <Text style={styles.activityDescription}>
                            {activity.activity_description}
                          </Text>

                          {activity.component_name && (
                            <View style={styles.componentTag}>
                              <Ionicons name="cube-outline" size={12} color={colors.olive} />
                              <Text style={styles.componentTagText}>{activity.component_name}</Text>
                            </View>
                          )}
                        </View>
                      </View>

                      <View style={styles.activityFooter}>
                        <View style={styles.timeRow}>
                          <Ionicons name="time-outline" size={14} color={colors.sage} />
                          <Text style={styles.activityTime}>
                            {formatTimeAgo(activity.created_at)}
                          </Text>
                        </View>

                        <Ionicons name="chevron-forward" size={16} color={colors.sage} />
                      </View>
                    </View>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 40 }} />
      </Animated.ScrollView>

      {/* Filter Modal */}
      <Modal
        visible={filterModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Activities</Text>
              <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                <Ionicons name="close" size={28} color={colors.ivy} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.filterSectionTitle}>Activity Type</Text>

              <TouchableOpacity
                style={[styles.filterOption, filterType === 'all' && styles.filterOptionActive]}
                onPress={() => {
                  setFilterType('all');
                  setFilterModalVisible(false);
                }}
              >
                <View style={styles.filterOptionContent}>
                  <Ionicons
                    name="apps"
                    size={22}
                    color={filterType === 'all' ? colors.olive : colors.forest}
                  />
                  <Text
                    style={[
                      styles.filterOptionText,
                      filterType === 'all' && styles.filterOptionTextActive,
                    ]}
                  >
                    All Activities
                  </Text>
                </View>
                {filterType === 'all' && (
                  <Ionicons name="checkmark-circle" size={22} color={colors.olive} />
                )}
              </TouchableOpacity>

              {Object.entries(activityLabels).map(([type, label]) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.filterOption,
                    filterType === type && styles.filterOptionActive,
                  ]}
                  onPress={() => {
                    setFilterType(type as FilterType);
                    setFilterModalVisible(false);
                  }}
                >
                  <View style={styles.filterOptionContent}>
                    <Ionicons
                      name={activityIcons[type] as any}
                      size={22}
                      color={filterType === type ? colors.olive : activityColors[type]}
                    />
                    <Text
                      style={[
                        styles.filterOptionText,
                        filterType === type && styles.filterOptionTextActive,
                      ]}
                    >
                      {label}
                    </Text>
                  </View>
                  {filterType === type && (
                    <Ionicons name="checkmark-circle" size={22} color={colors.olive} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Activity Detail Modal */}
      <Modal
        visible={detailModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Activity Details</Text>
              <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
                <Ionicons name="close" size={28} color={colors.ivy} />
              </TouchableOpacity>
            </View>

            {selectedActivity && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.detailSection}>
                  <View
                    style={[
                      styles.detailIcon,
                      {
                        backgroundColor: `${
                          activityColors[selectedActivity.activity_type]
                        }20`,
                      },
                    ]}
                  >
                    <Ionicons
                      name={activityIcons[selectedActivity.activity_type] as any}
                      size={32}
                      color={activityColors[selectedActivity.activity_type]}
                    />
                  </View>

                  <Text style={styles.detailTitle}>
                    {activityLabels[selectedActivity.activity_type]}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>User</Text>
                  <Text style={styles.detailValue}>{selectedActivity.user_name}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Email</Text>
                  <Text style={styles.detailValue}>{selectedActivity.user_email}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Description</Text>
                  <Text style={styles.detailValue}>
                    {selectedActivity.activity_description}
                  </Text>
                </View>

                {selectedActivity.component_name && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Component</Text>
                    <Text style={styles.detailValue}>{selectedActivity.component_name}</Text>
                  </View>
                )}

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Timestamp</Text>
                  <Text style={styles.detailValue}>
                    {formatFullDateTime(selectedActivity.created_at)}
                  </Text>
                </View>

                {selectedActivity.metadata &&
                  Object.keys(selectedActivity.metadata).length > 0 && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Additional Data</Text>
                      <View style={styles.metadataContainer}>
                        {Object.entries(selectedActivity.metadata).map(([key, value]) => (
                          <View key={key} style={styles.metadataRow}>
                            <Text style={styles.metadataKey}>{key}:</Text>
                            <Text style={styles.metadataValue}>{JSON.stringify(value)}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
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
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  menuBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  filterBtn: {
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    position: 'relative',
  },
  filterDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.sage,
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
    lineHeight: 20,
    marginBottom: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: colors.white,
    fontSize: 15,
    fontWeight: '500',
  },
  statsSection: {
    paddingVertical: 16,
    paddingLeft: 20,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.grey,
  },
  statCard: {
    width: 140,
    backgroundColor: colors.chalk50,
    borderRadius: 16,
    padding: 16,
    marginRight: 12,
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
  timeFilterSection: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.grey,
  },
  timeTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.chalk50,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.grey,
  },
  timeTabActive: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  timeTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.forest,
  },
  timeTabTextActive: {
    color: colors.white,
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
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.ivy,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: colors.forest,
    textAlign: 'center',
    lineHeight: 20,
  },
  activityList: {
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
  activityItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  activityTimeline: {
    width: 40,
    alignItems: 'center',
    paddingTop: 4,
  },
  activityDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 3,
    borderColor: colors.white,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: colors.grey,
    marginTop: 4,
  },
  activityCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.grey,
    elevation: 1,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  activityHeader: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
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
  activityTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  activityUser: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ivy,
    flex: 1,
  },
  activityTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  activityTypeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.white,
  },
  activityDescription: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.forest,
    lineHeight: 20,
  },
  componentTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: colors.chalk50,
  },
  componentTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.olive,
  },
  activityFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.chalk50,
    paddingTop: 10,
    marginTop: 10,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  activityTime: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.sage,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.ivy,
  },
  filterSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.forest,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: colors.chalk50,
    borderWidth: 1,
    borderColor: colors.grey,
  },
  filterOptionActive: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  filterOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  filterOptionText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.forest,
  },
  filterOptionTextActive: {
    color: colors.white,
  },

  // Detail Modal
  detailModalContent: {
    backgroundColor: colors.white,
    borderRadius: 24,
    margin: 20,
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 24,
    maxHeight: '80%',
  },
  detailSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  detailIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  detailTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.ivy,
  },
  detailRow: {
    marginBottom: 20,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.forest,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.ivy,
    lineHeight: 22,
  },
  metadataContainer: {
    backgroundColor: colors.chalk50,
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
  },
  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  metadataKey: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.forest,
  },
  metadataValue: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.ivy,
  },
});