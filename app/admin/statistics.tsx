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
  Dimensions,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabase';
import AdminSidebar from '../../components/adminSidebar';
import { LineChart, PieChart } from 'react-native-chart-kit';

const { width } = Dimensions.get('window');
const chartWidth = width - 40;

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
};

interface ComponentStats {
  component_name: string;
  count: number;
  avg_confidence: number;
  color: string;
}

interface StaffPerformance {
  user_email: string;
  full_name: string;
  total_detections: number;
  avg_confidence: number;
  last_detection: string;
}

interface DailyDetection {
  date: string;
  count: number;
}

export default function StatisticsScreen() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('week');

  const scrollY = React.useRef(new Animated.Value(0)).current;
  // Statistics Data
  const [componentStats, setComponentStats] = useState<ComponentStats[]>([]);
  const [staffPerformance, setStaffPerformance] = useState<StaffPerformance[]>([]);
  const [dailyDetections, setDailyDetections] = useState<DailyDetection[]>([]);
  const [overallStats, setOverallStats] = useState({
    totalDetections: 0,
    totalStaff: 0,
    avgConfidence: 0,
    successRate: 0,
  });

  const headerHeight = scrollY.interpolate({
  inputRange: [0, 180],
  outputRange: [220, 80], // full header → collapsed
  extrapolate: 'clamp',
});

const headerOpacity = scrollY.interpolate({
  inputRange: [0, 120],
  outputRange: [1, 0], // fade subtitle & extra info
  extrapolate: 'clamp',
});

  const componentColors = [
    colors.sage,
    colors.blue,
    colors.olive,
    colors.forest,
    colors.stone,
    '#FFB84D',
  ];

  useEffect(() => {
    checkAdminAccess();
    fetchStatistics();
  }, [timeRange]);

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

  const fetchStatistics = async () => {
    setLoading(true);
    try {
      const daysAgo = timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : 365;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - daysAgo);

      // Fetch component statistics
      const { data: detections, error: detectionsError } = await supabase
        .from('staff_history')
        .select('component_name, confidence, created_at')
        .gte('created_at', startDate.toISOString());

      if (detectionsError) throw detectionsError;

      // Calculate component stats
      const componentMap = new Map<string, { count: number; totalConfidence: number }>();
      
      (detections || []).forEach((d) => {
        const existing = componentMap.get(d.component_name) || { count: 0, totalConfidence: 0 };
        componentMap.set(d.component_name, {
          count: existing.count + 1,
          totalConfidence: existing.totalConfidence + d.confidence,
        });
      });

      const componentStatsArray: ComponentStats[] = Array.from(componentMap.entries())
        .map(([name, stats], index) => ({
          component_name: name,
          count: stats.count,
          avg_confidence: stats.totalConfidence / stats.count,
          color: componentColors[index % componentColors.length],
        }))
        .sort((a, b) => b.count - a.count);

      setComponentStats(componentStatsArray);

      // Fetch staff performance
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('id, email, full_name')
        .eq('role', 'staff');

      const staffPerf = await Promise.all(
        (profiles || []).map(async (profile) => {
          const { data: userDetections } = await supabase
            .from('staff_history')
            .select('confidence, created_at')
            .eq('user_id', profile.id)
            .gte('created_at', startDate.toISOString())
            .order('created_at', { ascending: false });

          const totalDetections = userDetections?.length || 0;
          const avgConfidence =
            totalDetections > 0
              ? userDetections!.reduce((sum, d) => sum + d.confidence, 0) / totalDetections
              : 0;

          return {
            user_email: profile.email,
            full_name: profile.full_name,
            total_detections: totalDetections,
            avg_confidence: avgConfidence,
            last_detection: userDetections?.[0]?.created_at || '',
          };
        })
      );

      setStaffPerformance(
        staffPerf.filter((s) => s.total_detections > 0).sort((a, b) => b.total_detections - a.total_detections)
      );

      // Calculate daily detections for chart
      const dailyMap = new Map<string, number>();
      const dates: string[] = [];
      
      for (let i = daysAgo - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        dates.push(dateStr);
        dailyMap.set(dateStr, 0);
      }

      (detections || []).forEach((d) => {
        const dateStr = d.created_at.split('T')[0];
        if (dailyMap.has(dateStr)) {
          dailyMap.set(dateStr, (dailyMap.get(dateStr) || 0) + 1);
        }
      });

      const dailyData: DailyDetection[] = dates.map((date) => ({
        date,
        count: dailyMap.get(date) || 0,
      }));

      setDailyDetections(dailyData);

      // Calculate overall stats
      const totalDetections = detections?.length || 0;
      const avgConfidence =
        totalDetections > 0
          ? detections!.reduce((sum, d) => sum + d.confidence, 0) / totalDetections
          : 0;
      const successRate =
        totalDetections > 0
          ? (detections!.filter((d) => d.confidence >= 0.6).length / totalDetections) * 100
          : 0;

      const { data: staffData } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('role', 'staff')
        .eq('is_active', true);

      setOverallStats({
        totalDetections,
        totalStaff: staffData?.length || 0,
        avgConfidence,
        successRate,
      });
    } catch (error) {
      console.error('Error fetching statistics:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchStatistics();
  };

  const formatDateLabel = (dateStr: string) => {
    const date = new Date(dateStr);
    if (timeRange === 'week') {
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    } else if (timeRange === 'month') {
      return date.toLocaleDateString('en-US', { day: 'numeric' });
    } else {
      return date.toLocaleDateString('en-US', { month: 'short' });
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.olive} />
        <Text style={styles.loadingText}>Loading statistics...</Text>
      </View>
    );
  }

  // Prepare chart data
  const lineChartData = {
    labels: dailyDetections.slice(-7).map((d) => formatDateLabel(d.date)),
    datasets: [
      {
        data: dailyDetections.slice(-7).map((d) => d.count),
        color: (opacity = 1) => `rgba(87, 127, 101, ${opacity})`,
        strokeWidth: 3,
      },
    ],
  };

  const pieChartData = componentStats.slice(0, 6).map((stat) => ({
    name: stat.component_name,
    count: stat.count,
    color: stat.color,
    legendFontColor: colors.forest,
    legendFontSize: 12,
  }));

  const chartConfig = {
    backgroundColor: colors.white,
    backgroundGradientFrom: colors.white,
    backgroundGradientTo: colors.white,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(87, 127, 101, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(45, 76, 78, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: colors.olive,
    },
    propsForBackgroundLines: {
      strokeDasharray: '',
      stroke: colors.grey,
      strokeWidth: 1,
    },
  };

  return (
    <View style={styles.container}>
      <AdminSidebar isOpen={sidebarOpen} closeSidebar={() => setSidebarOpen(false)} />

      {/* Header */}
    <Animated.View style={{ height: headerHeight, overflow: 'hidden' }}>
      <LinearGradient colors={[colors.ivy, colors.forest]} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.menuBtn} onPress={() => setSidebarOpen(true)}>
            <Ionicons name="menu" size={24} color={colors.white} />
          </TouchableOpacity>

          <View style={styles.headerBadge}>
            <Ionicons name="analytics" size={14} color={colors.sage} />
            <Text style={styles.headerBadgeText}>Analytics</Text>
          </View>
        </View>

        <Text style={styles.headerTitle}>Statistics</Text>
      <Animated.View style={{ opacity: headerOpacity }}>

        <Text style={styles.headerSubtitle}>Data-driven insights and performance metrics</Text>
 </Animated.View>
  </LinearGradient>
</Animated.View>
      {/* Time Range Selector */}
      <View style={styles.timeRangeSection}>
        <TouchableOpacity
          style={[styles.timeRangeBtn, timeRange === 'week' && styles.timeRangeBtnActive]}
          onPress={() => setTimeRange('week')}
        >
          <Text
            style={[
              styles.timeRangeBtnText,
              timeRange === 'week' && styles.timeRangeBtnTextActive,
            ]}
          >
            7 Days
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.timeRangeBtn, timeRange === 'month' && styles.timeRangeBtnActive]}
          onPress={() => setTimeRange('month')}
        >
          <Text
            style={[
              styles.timeRangeBtnText,
              timeRange === 'month' && styles.timeRangeBtnTextActive,
            ]}
          >
            30 Days
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.timeRangeBtn, timeRange === 'year' && styles.timeRangeBtnActive]}
          onPress={() => setTimeRange('year')}
        >
          <Text
            style={[
              styles.timeRangeBtnText,
              timeRange === 'year' && styles.timeRangeBtnTextActive,
            ]}
          >
            1 Year
          </Text>
        </TouchableOpacity>
      </View>

      <Animated.ScrollView
  style={styles.scrollView}
  showsVerticalScrollIndicator={false}
  refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
  onScroll={Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: false } // true can work too, but if height interpolation causes issues, false is safer
  )}
  scrollEventThrottle={16}
>
        {/* Overview Cards */}
        <View style={styles.overviewSection}>
          <Text style={styles.sectionTitle}>Overview</Text>

          <View style={styles.overviewGrid}>
            <View style={styles.overviewCard}>
              <LinearGradient
                colors={['rgba(156,199,179,0.12)', 'rgba(87,127,101,0.08)']}
                style={styles.overviewCardGradient}
              >
                <Ionicons name="camera" size={28} color={colors.sage} />
                <Text style={styles.overviewCardValue}>{overallStats.totalDetections}</Text>
                <Text style={styles.overviewCardLabel}>Total Detections</Text>
              </LinearGradient>
            </View>

            <View style={styles.overviewCard}>
              <LinearGradient
                colors={['rgba(42,95,171,0.12)', 'rgba(42,95,171,0.08)']}
                style={styles.overviewCardGradient}
              >
                <Ionicons name="people" size={28} color={colors.blue} />
                <Text style={styles.overviewCardValue}>{overallStats.totalStaff}</Text>
                <Text style={styles.overviewCardLabel}>Active Staff</Text>
              </LinearGradient>
            </View>

            <View style={styles.overviewCard}>
              <LinearGradient
                colors={['rgba(87,127,101,0.12)', 'rgba(87,127,101,0.08)']}
                style={styles.overviewCardGradient}
              >
                <Ionicons name="trending-up" size={28} color={colors.olive} />
                <Text style={styles.overviewCardValue}>
                  {(overallStats.avgConfidence * 100).toFixed(1)}%
                </Text>
                <Text style={styles.overviewCardLabel}>Avg Confidence</Text>
              </LinearGradient>
            </View>

            <View style={styles.overviewCard}>
              <LinearGradient
                colors={['rgba(45,76,78,0.12)', 'rgba(45,76,78,0.08)']}
                style={styles.overviewCardGradient}
              >
                <Ionicons name="checkmark-circle" size={28} color={colors.forest} />
                <Text style={styles.overviewCardValue}>
                  {overallStats.successRate.toFixed(1)}%
                </Text>
                <Text style={styles.overviewCardLabel}>Success Rate</Text>
              </LinearGradient>
            </View>
          </View>
        </View>

        {/* Detection Trend Chart */}
        <View style={styles.chartSection}>
          <View style={styles.chartHeader}>
            <Text style={styles.sectionTitle}>Detection Trend</Text>
            <View style={styles.chartLegend}>
              <View style={styles.legendDot} />
              <Text style={styles.legendText}>Detections</Text>
            </View>
          </View>

          <View style={styles.chartCard}>
            {dailyDetections.length > 0 ? (
              <LineChart
                data={lineChartData}
                width={chartWidth - 32}
                height={220}
                chartConfig={chartConfig}
                bezier
                style={styles.chart}
                withInnerLines
                withOuterLines
                withVerticalLines={false}
                withHorizontalLines
                withDots
                withShadow={false}
                fromZero
              />
            ) : (
              <View style={styles.emptyChart}>
                <Ionicons name="analytics-outline" size={48} color={colors.sage} />
                <Text style={styles.emptyChartText}>No data for this period</Text>
              </View>
            )}
          </View>
        </View>

        {/* Component Distribution */}
        <View style={styles.chartSection}>
          <Text style={styles.sectionTitle}>Component Distribution</Text>

          <View style={styles.chartCard}>
            {componentStats.length > 0 ? (
              <View style={styles.pieChartContainer}>
                <PieChart
                  data={pieChartData}
                  width={chartWidth - 32}
                  height={220}
                  chartConfig={chartConfig}
                  accessor="count"
                  backgroundColor="transparent"
                  paddingLeft="15"
                  absolute
                />
              </View>
            ) : (
              <View style={styles.emptyChart}>
                <Ionicons name="pie-chart-outline" size={48} color={colors.sage} />
                <Text style={styles.emptyChartText}>No component data</Text>
              </View>
            )}
          </View>
        </View>

        {/* Top Components Custom Bar Chart */}
        <View style={styles.chartSection}>
          <Text style={styles.sectionTitle}>Top 5 Components</Text>

          <View style={styles.chartCard}>
            {componentStats.length > 0 ? (
              <View style={styles.customBarChart}>
                {componentStats.slice(0, 5).map((stat, index) => {
                  const maxCount = Math.max(...componentStats.slice(0, 5).map(s => s.count));
                  const barWidth = (stat.count / maxCount) * 100;
                  
                  return (
                    <View key={stat.component_name} style={styles.barChartRow}>
                      <Text style={styles.barChartLabel} numberOfLines={1}>
                        {stat.component_name}
                      </Text>
                      <View style={styles.barChartBarContainer}>
                        <LinearGradient
                          colors={[stat.color, `${stat.color}CC`]}
                          style={[styles.barChartBar, { width: `${barWidth}%` }]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                        >
                          <Text style={styles.barChartValue}>{stat.count}</Text>
                        </LinearGradient>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={styles.emptyChart}>
                <Ionicons name="bar-chart-outline" size={48} color={colors.sage} />
                <Text style={styles.emptyChartText}>No component data</Text>
              </View>
            )}
          </View>
        </View>

        {/* Component Details Table */}
        <View style={styles.tableSection}>
          <Text style={styles.sectionTitle}>Component Performance</Text>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, { flex: 2 }]}>Component</Text>
              <Text style={[styles.tableHeaderText, { flex: 1, textAlign: 'center' }]}>
                Count
              </Text>
              <Text style={[styles.tableHeaderText, { flex: 1, textAlign: 'right' }]}>
                Avg Conf.
              </Text>
            </View>

            {componentStats.length > 0 ? (
              componentStats.map((stat, index) => (
                <View
                  key={stat.component_name}
                  style={[
                    styles.tableRow,
                    index === componentStats.length - 1 && styles.tableRowLast,
                  ]}
                >
                  <View style={[styles.tableCell, { flex: 2, flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
                    <View style={[styles.colorDot, { backgroundColor: stat.color }]} />
                    <Text style={styles.tableCellText} numberOfLines={1}>
                      {stat.component_name}
                    </Text>
                  </View>
                  <Text style={[styles.tableCellText, { flex: 1, textAlign: 'center', fontWeight: '700' }]}>
                    {stat.count}
                  </Text>
                  <View style={[styles.tableCell, { flex: 1, alignItems: 'flex-end' }]}>
                    <View style={styles.confidencePill}>
                      <Text style={styles.confidencePillText}>
                        {(stat.avg_confidence * 100).toFixed(0)}%
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyTable}>
                <Text style={styles.emptyTableText}>No data available</Text>
              </View>
            )}
          </View>
        </View>

        {/* Staff Performance Ranking */}
        <View style={styles.tableSection}>
          <Text style={styles.sectionTitle}>Staff Performance</Text>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, { flex: 2 }]}>Staff Member</Text>
              <Text style={[styles.tableHeaderText, { flex: 1, textAlign: 'center' }]}>
                Detections
              </Text>
              <Text style={[styles.tableHeaderText, { flex: 1, textAlign: 'right' }]}>
                Accuracy
              </Text>
            </View>

            {staffPerformance.length > 0 ? (
              staffPerformance.map((staff, index) => (
                <View
                  key={staff.user_email}
                  style={[
                    styles.tableRow,
                    index === staffPerformance.length - 1 && styles.tableRowLast,
                  ]}
                >
                  <View style={[styles.tableCell, { flex: 2, flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
                    {index < 3 && (
                      <View style={styles.rankBadge}>
                        <Text style={styles.rankBadgeText}>#{index + 1}</Text>
                      </View>
                    )}
                    <Text style={styles.tableCellText} numberOfLines={1}>
                      {staff.full_name}
                    </Text>
                  </View>
                  <Text style={[styles.tableCellText, { flex: 1, textAlign: 'center', fontWeight: '700' }]}>
                    {staff.total_detections}
                  </Text>
                  <View style={[styles.tableCell, { flex: 1, alignItems: 'flex-end' }]}>
                    <View style={styles.confidencePill}>
                      <Text style={styles.confidencePillText}>
                        {(staff.avg_confidence * 100).toFixed(0)}%
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyTable}>
                <Text style={styles.emptyTableText}>No staff activity</Text>
              </View>
            )}
          </View>
        </View>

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
  header: {
    paddingTop: Platform.OS === 'android' ? 56 : 68,
    paddingHorizontal: 20,
    paddingBottom: 28,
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
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(156,199,179,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(156,199,179,0.16)',
  },
  headerBadgeText: {
    color: colors.sage,
    fontSize: 12,
    fontWeight: '700',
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
  },
  timeRangeSection: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.grey,
  },
  timeRangeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.chalk50,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.grey,
  },
  timeRangeBtnActive: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  timeRangeBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.forest,
  },
  timeRangeBtnTextActive: {
    color: colors.white,
  },
  scrollView: {
    flex: 1,
  },
  overviewSection: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.ivy,
    marginBottom: 16,
  },
  overviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  overviewCard: {
    width: '48%',
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  overviewCardGradient: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    backgroundColor: colors.white,
  },
  overviewCardValue: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.ivy,
    marginTop: 8,
    marginBottom: 4,
  },
  overviewCardLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.forest,
    textAlign: 'center',
  },
  chartSection: {
    paddingHorizontal: 20,
    paddingTop: 28,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  chartLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.olive,
  },
  legendText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.forest,
  },
  chartCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.grey,
    elevation: 2,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  pieChartContainer: {
    alignItems: 'center',
  },
  emptyChart: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyChartText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: colors.forest,
  },
  customBarChart: {
    gap: 16,
  },
  barChartRow: {
    gap: 8,
  },
  barChartLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.forest,
    marginBottom: 4,
  },
  barChartBarContainer: {
    height: 36,
    backgroundColor: colors.chalk50,
    borderRadius: 10,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  barChartBar: {
    height: '100%',
    borderRadius: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
    minWidth: 50,
  },
  barChartValue: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
  tableSection: {
    paddingHorizontal: 20,
    paddingTop: 28,
  },
  table: {
    backgroundColor: colors.white,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.grey,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.chalk50,
    borderBottomWidth: 1,
    borderBottomColor: colors.grey,
  },
  tableHeaderText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.forest,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.grey,
  },
  tableRowLast: {
    borderBottomWidth: 0,
  },
  tableCell: {
    justifyContent: 'center',
  },
  tableCellText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ivy,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  confidencePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: colors.olive,
  },
  confidencePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.white,
  },
  emptyTable: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyTableText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.forest,
  },
});