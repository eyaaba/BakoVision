import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabase';
import AdminSidebar from '../../components/adminSidebar';
import NotificationBell from '../../components/NotificationBell';
import { getReviewStats } from '../../lib/qualityControlService';


const { width } = Dimensions.get('window');
const HEADER_MAX_HEIGHT = 200;
const HEADER_MIN_HEIGHT = 90;
const HEADER_SCROLL_DISTANCE = HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT;

const colors = {
  ivy: '#122b2f',
  forest: '#2d4c4e',
  olive: '#577f65',
  sage: '#9cc7b3',
  blue: '#2a5fab',
  chalk50: '#f5f8f1',
  white: '#ffffff',
  black: '#000000',
};

export default function AdminDashboard() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [groupedActivity, setGroupedActivity] = useState<Record<string, any[]>>({});

  const scrollY = useRef(new Animated.Value(0)).current;
  const sidebarAnim = useRef(new Animated.Value(0)).current;
  const [reviewStats, setReviewStats] = useState({
  pending: 0,
  accuracyRate: 0,
});

  useEffect(() => {
    checkAdminAccess();
    fetchDashboardData();
  }, []);

  const checkAdminAccess = async () => {
    const { data: { user } } = await supabase.auth.getUser();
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

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const { data: statsData, error: statsError } = await supabase
        .from('system_stats')
        .select('*')
        .single();
      if (statsError) throw statsError;
      setStats(statsData);

      const { data: activityData, error: activityError } = await supabase
        .from('staff_history')
        .select(`id, component_name, confidence, created_at, image_uri, user_id`)
        .order('created_at', { ascending: false })
        .limit(10);
      if (activityError) throw activityError;

      const activityWithEmails = await Promise.all(
        (activityData || []).map(async (item) => {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('email')
            .eq('id', item.user_id)
            .single();
          return { ...item, user_email: profile?.email || 'Unknown' };
        })
      );

      const grouped = groupByComponent(activityWithEmails);
      setGroupedActivity(grouped);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    };

    const reviewData = await getReviewStats();
    setReviewStats(reviewData);
  };

  const groupByComponent = (data: any[]) => {
    const grouped: Record<string, any[]> = {};
    data.forEach((item) => {
      if (!grouped[item.component_name]) grouped[item.component_name] = [];
      grouped[item.component_name].push(item);
    });
    return grouped;
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const headerHeight = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE],
    outputRange: [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
    extrapolate: 'clamp',
  });

  const openSidebar = () => {
    setSidebarOpen(true);
    Animated.timing(sidebarAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const closeSidebar = () => {
    Animated.timing(sidebarAnim, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => setSidebarOpen(false));
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { backgroundColor: colors.ivy }]} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AdminSidebar isOpen={sidebarOpen} closeSidebar={closeSidebar} />

      <Animated.View style={[styles.header, { height: headerHeight, zIndex: 100 }]}>
        <LinearGradient colors={[colors.ivy, colors.forest]} style={styles.headerGradient}>
          <View style={styles.headerTop}>
            <TouchableOpacity style={styles.menuBtn} onPress={openSidebar}>
              <Ionicons name="menu-outline" size={24} color={colors.white} />
            </TouchableOpacity>
              <NotificationBell />

          </View>

          <Text style={styles.panelLabel}>ADMIN PANEL</Text>
          <Text style={styles.headerTitle}>Dashboard Overview</Text>
        </LinearGradient>
      </Animated.View>

      {sidebarOpen && (
         <TouchableOpacity
        style={[styles.overlay, { zIndex: 75 }]}
        activeOpacity={1}
        onPress={closeSidebar}
      />
      )}

      <Animated.ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: HEADER_MAX_HEIGHT + 20 }}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <LinearGradient
              colors={['rgba(156,199,179,0.12)', 'rgba(87,127,101,0.08)']}
              style={styles.statCardGradient}
            >
              <View style={[styles.statIconWrap, { backgroundColor: colors.sage }]}>
                <Ionicons name="people" size={24} color={colors.white} />
              </View>
              <Text style={styles.statValue}>{stats?.total_staff || 0}</Text>
              <Text style={styles.statLabel}>Active Staff</Text>
            </LinearGradient>
          </View>

          <View style={styles.statCard}>
            <LinearGradient
              colors={['rgba(42,95,171,0.12)', 'rgba(42,95,171,0.08)']}
              style={styles.statCardGradient}
            >
              <View style={[styles.statIconWrap, { backgroundColor: colors.blue }]}>
                <Ionicons name="camera" size={24} color={colors.white} />
              </View>
              <Text style={styles.statValue}>{stats?.detections_today || 0}</Text>
              <Text style={styles.statLabel}>Today</Text>
            </LinearGradient>
          </View>

          <View style={styles.statCard}>
            <LinearGradient
              colors={['rgba(87,127,101,0.12)', 'rgba(87,127,101,0.08)']}
              style={styles.statCardGradient}
            >
              <View style={[styles.statIconWrap, { backgroundColor: colors.olive }]}>
                <Ionicons name="calendar" size={24} color={colors.white} />
              </View>
              <Text style={styles.statValue}>{stats?.detections_week || 0}</Text>
              <Text style={styles.statLabel}>This Week</Text>
            </LinearGradient>
          </View>

          <View style={styles.statCard}>
            <LinearGradient
              colors={['rgba(45,76,78,0.12)', 'rgba(45,76,78,0.08)']}
              style={styles.statCardGradient}
            >
              <View style={[styles.statIconWrap, { backgroundColor: colors.forest }]}>
                <Ionicons name="analytics" size={24} color={colors.white} />
              </View>
              <Text style={styles.statValue}>
                {stats?.avg_confidence ? `${(stats.avg_confidence * 100).toFixed(1)}%` : 'N/A'}
              </Text>
              <Text style={styles.statLabel}>Avg Confidence</Text>
            </LinearGradient>
          </View>
        </View>

        {/* Featured Component Card */}
        <View style={styles.featuredCard}>
          <LinearGradient
            colors={[colors.ivy, colors.forest]}
            style={styles.featuredCardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.featuredHeader}>
              <View style={styles.featuredIconWrap}>
                <Ionicons name="trophy" size={28} color={colors.white} />
              </View>
              <View style={styles.featuredTextWrap}>
                <Text style={styles.featuredLabel}>Most Detected Component</Text>
                <Text style={styles.featuredValue}>{stats?.most_detected_component || 'N/A'}</Text>
              </View>
            </View>
            <View style={styles.featuredStats}>
              <View style={styles.featuredStatItem}>
                <Ionicons name="checkmark-circle" size={18} color={colors.sage} />
                <Text style={styles.featuredStatText}>{stats?.most_detected_count || 0} detections</Text>
              </View>
            </View>
            
          </LinearGradient>

        </View>

               {/* Accuracy Tracking */}
  <View style={styles.featuredCard}>
  <LinearGradient
    colors={[colors.olive, colors.forest]}
    style={styles.featuredCardGradient}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
  >
    <View style={styles.featuredHeader}>
      <View style={styles.featuredIconWrap}>
        <Ionicons name="checkmark-done-circle" size={28} color={colors.white} />
      </View>
      <View style={styles.featuredTextWrap}>
        <Text style={styles.featuredLabel}>AI Model Accuracy</Text>
        <Text style={styles.featuredValue}>
          {reviewStats.accuracyRate.toFixed(1)}%
        </Text>
      </View>
    </View>
    <View style={styles.featuredStats}>
      <View style={styles.featuredStatItem}>
        <Ionicons name="hourglass" size={18} color={colors.sage} />
        <Text style={styles.featuredStatText}>
          {reviewStats.pending} pending reviews
        </Text>
      </View>
      <TouchableOpacity 
        style={styles.reviewButton}
        onPress={() => router.push('/admin/quality-control')}
      >
        <Text style={styles.reviewButtonText}>Review Now</Text>
        <Ionicons name="arrow-forward" size={16} color={colors.white} />
      </TouchableOpacity>
    </View>
  </LinearGradient>
</View>



       


        

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/admin/users')}
            >
              <View style={[styles.actionIconWrap, { backgroundColor: colors.sage }]}>
                <Ionicons name="person-add" size={22} color={colors.white} />
              </View>
              <Text style={styles.actionText}>Manage Users</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/admin/activity')}
            >
              <View style={[styles.actionIconWrap, { backgroundColor: colors.blue }]}>
                <Ionicons name="time" size={22} color={colors.white} />
              </View>
              <Text style={styles.actionText}>View Activity</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/admin/statistics')}
            >
              <View style={[styles.actionIconWrap, { backgroundColor: colors.olive }]}>
                <Ionicons name="stats-chart" size={22} color={colors.white} />
              </View>
              <Text style={styles.actionText}>Statistics</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => router.push('/admin/activity')}>
              <Text style={styles.viewAllText}>View all</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.activityList}>
            {Object.keys(groupedActivity).length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="folder-open-outline" size={48} color={colors.sage} />
                <Text style={styles.emptyText}>No activity yet</Text>
              </View>
            ) : (
              Object.entries(groupedActivity).map(([component, items]) => (
                <TouchableOpacity
                  key={component}
                  style={styles.folderItem}
                  onPress={() =>
                    router.push({
                      pathname: '/admin/component-details',
                      params: { component, data: JSON.stringify(items) },
                    })
                  }
                >
                  <View style={styles.folderLeft}>
                    <View style={styles.folderIconWrap}>
                      <Ionicons name="folder" size={20} color={colors.blue} />
                    </View>
                    <View>
                      <Text style={styles.folderTitle}>{component}</Text>
                      <Text style={styles.folderSubtitle}>{items.length} detections</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#999" />
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>

        <View style={{ height: 40 }} />
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.chalk50 },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    elevation: 4,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  headerGradient: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? 54 : 62,
    paddingBottom: 28,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  menuBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' },
  headerBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#7CFF9B', marginRight: 8 },
  headerBadgeText: { color: colors.white, fontWeight: '600' },
  panelLabel: { fontSize: 12, fontWeight: '700', color: colors.sage, letterSpacing: 2, marginBottom: 4 },
  headerTitle: { color: colors.white, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  scrollView: { flex: 1 },
  overlay: { 
    ...StyleSheet.absoluteFillObject, 
    backgroundColor: 'rgba(0,0,0,0.35)', 
    zIndex: 75 
  },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingHorizontal: 16 },
  statCard: { width: '48%', marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 1 },
  statCardGradient: { padding: 16, borderRadius: 18, minHeight: 130 },
  statIconWrap: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  statValue: { fontSize: 24, fontWeight: '700', color: colors.ivy },
  statLabel: { marginTop: 4, color: '#6b726f', fontSize: 13 },
  featuredCard: { marginHorizontal: 20, marginBottom: 16, borderRadius: 20, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 1 },
  featuredCardGradient: { padding: 18 },
  featuredHeader: { flexDirection: 'row', alignItems: 'center' },
  featuredIconWrap: { width: 54, height: 54, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  featuredTextWrap: { flex: 1 },
  featuredLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  featuredValue: { color: colors.white, fontSize: 22, fontWeight: '700', marginTop: 2 },
  featuredStats: { marginTop: 14 },
  featuredStatItem: { flexDirection: 'row', alignItems: 'center' },
  featuredStatText: { color: colors.white, marginLeft: 8, fontWeight: '500' },
  section: { marginTop: 8, paddingHorizontal: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.ivy, marginBottom: 6 },
  viewAllText: { color: colors.olive, fontWeight: '600' },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 12 },
  actionButton: { width: '31%', backgroundColor: colors.white, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 10, alignItems: 'center', elevation: 1, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  actionIconWrap: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  actionText: { textAlign: 'center', color: colors.ivy, fontSize: 12, fontWeight: '600' },
  activityList: { backgroundColor: colors.white, borderRadius: 20, overflow: 'hidden' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  emptyText: { marginTop: 10, color: '#6f7774' },
  folderItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#eef0ed' },
  folderLeft: { flexDirection: 'row', alignItems: 'center' },
  folderIconWrap: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#eef3ff', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  folderTitle: { fontSize: 15, fontWeight: '600', color: colors.ivy },
  folderSubtitle: { fontSize: 12, color: '#6f7774', marginTop: 2 },
  reviewButton: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 6,
  paddingHorizontal: 14,
  paddingVertical: 8,
  borderRadius: 12,
  backgroundColor: 'rgba(255,255,255,0.15)',
},
reviewButtonText: {
  fontSize: 13,
  fontWeight: '700',
  color: colors.white,
},
});