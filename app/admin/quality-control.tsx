import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Platform,
  ActivityIndicator,
  Image,
  Modal,
  TextInput,
  Alert,
  Dimensions,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  fetchReviewQueue,
  getReviewStats,
  submitReview,
  getMostCorrectedComponents,
  ReviewStatus,
} from '../../lib/qualityControlService';
import AdminSidebar from '../../components/adminSidebar';
import NotificationBell from '../../components/NotificationBell';

const { width } = Dimensions.get('window');
const HEADER_MAX_HEIGHT = 200;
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
  orange: '#f97316',
  green: '#22c55e',
  purple: '#a855f7',
};

interface ReviewQueueItem {
  detection_id: string;
  component_name: string;
  confidence: number;
  image_uri: string;
  detected_at: string;
  user_id: string;
  staff_name: string;
  staff_email: string;
  review_id: string | null;
  review_status: ReviewStatus | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
}

export default function QualityControlScreen() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [queue, setQueue] = useState<ReviewQueueItem[]>([]);
  const [filteredQueue, setFilteredQueue] = useState<ReviewQueueItem[]>([]);
  const [stats, setStats] = useState({
    pending: 0,
    reviewed: 0,
    approved: 0,
    rejected: 0,
    corrected: 0,
    flagged: 0,
    accuracyRate: 0,
  });
  const [mostCorrected, setMostCorrected] = useState<Array<{ from: string; to: string; count: number }>>([]);

  // Filters
  const [confidenceFilter, setConfidenceFilter] = useState<'all' | 'low' | 'medium' | 'high'>('all');
  const [componentFilter, setComponentFilter] = useState<string>('all');

  // Review Modal
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [selectedDetection, setSelectedDetection] = useState<ReviewQueueItem | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject' | 'correct' | null>(null);
  const [correctedComponent, setCorrectedComponent] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [flagForRetraining, setFlagForRetraining] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Animated header
  const scrollY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    checkAdminAccess();
    fetchData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [queue, confidenceFilter, componentFilter]);

  const checkAdminAccess = async () => {
    // Admin check logic here
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [queueData, statsData, correctedData] = await Promise.all([
        fetchReviewQueue(),
        getReviewStats(),
        getMostCorrectedComponents(),
      ]);

      setQueue(queueData);
      setStats(statsData);
      setMostCorrected(correctedData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...queue];

    if (confidenceFilter === 'low') {
      filtered = filtered.filter((item) => item.confidence < 0.6);
    } else if (confidenceFilter === 'medium') {
      filtered = filtered.filter((item) => item.confidence >= 0.6 && item.confidence < 0.8);
    } else if (confidenceFilter === 'high') {
      filtered = filtered.filter((item) => item.confidence >= 0.8);
    }

    if (componentFilter !== 'all') {
      filtered = filtered.filter((item) => item.component_name === componentFilter);
    }

    setFilteredQueue(filtered);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleReviewPress = (item: ReviewQueueItem) => {
    setSelectedDetection(item);
    setReviewAction(null);
    setCorrectedComponent('');
    setReviewNotes('');
    setFlagForRetraining(false);
    setReviewModalVisible(true);
  };

  const handleSubmitReview = async () => {
    if (!selectedDetection || !reviewAction) return;

    if (reviewAction === 'correct' && !correctedComponent.trim()) {
      Alert.alert('Error', 'Please enter the correct component name');
      return;
    }

    setSubmitting(true);
    try {
      await submitReview({
        detectionId: selectedDetection.detection_id,
        status: reviewAction === 'approve' ? 'approved' : reviewAction === 'reject' ? 'rejected' : 'corrected',
        originalPrediction: selectedDetection.component_name,
        originalConfidence: selectedDetection.confidence,
        correctedPrediction: reviewAction === 'correct' ? correctedComponent.trim() : undefined,
        notes: reviewNotes || undefined,
        flagForRetraining: flagForRetraining,
      });

      Alert.alert('Success', 'Review submitted successfully');
      setReviewModalVisible(false);
      fetchData();
    } catch (error) {
      console.error('Error submitting review:', error);
      Alert.alert('Error', 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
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
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getUniqueComponents = () => {
    const components = new Set(queue.map((item) => item.component_name));
    return Array.from(components).sort();
  };

  // Animated values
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

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.olive} />
        <Text style={styles.loadingText}>Loading quality control...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AdminSidebar isOpen={sidebarOpen} closeSidebar={() => setSidebarOpen(false)} />

      {/* Animated Header */}
      <Animated.View style={[styles.header, { height: headerHeight }]}>
        <LinearGradient colors={[colors.ivy, colors.forest]} style={StyleSheet.absoluteFill}>
          <View style={styles.headerTop}>
            <TouchableOpacity style={styles.menuBtn} onPress={() => setSidebarOpen(true)}>
              <Ionicons name="menu" size={24} color={colors.white} />
            </TouchableOpacity>

            <Animated.Text style={[styles.headerTitleSmall, { opacity: headerTitleOpacity }]}>
              Quality Control
            </Animated.Text>

            <NotificationBell />
          </View>

          <Animated.View style={{ opacity: headerOpacity, paddingHorizontal: 20 }}>
            <Text style={styles.headerTitle}>Quality Control</Text>
            <Text style={styles.headerSubtitle}>Review and validate AI detections</Text>
          </Animated.View>
        </LinearGradient>
      </Animated.View>

      {/* Scrollable Content */}
      <Animated.ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingTop: HEADER_MAX_HEIGHT }]}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: false,
        })}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Stats Overview */}
        <View style={styles.statsSection}>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Ionicons name="hourglass" size={24} color={colors.orange} />
              <Text style={styles.statValue}>{stats.pending}</Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="checkmark-done" size={24} color={colors.green} />
              <Text style={styles.statValue}>{stats.approved}</Text>
              <Text style={styles.statLabel}>Approved</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="close-circle" size={24} color={colors.red} />
              <Text style={styles.statValue}>{stats.rejected}</Text>
              <Text style={styles.statLabel}>Rejected</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="pencil" size={24} color={colors.blue} />
              <Text style={styles.statValue}>{stats.corrected}</Text>
              <Text style={styles.statLabel}>Corrected</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="flag" size={24} color={colors.purple} />
              <Text style={styles.statValue}>{stats.flagged}</Text>
              <Text style={styles.statLabel}>Flagged</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="trending-up" size={24} color={colors.sage} />
              <Text style={styles.statValue}>{stats.accuracyRate.toFixed(1)}%</Text>
              <Text style={styles.statLabel}>Accuracy</Text>
            </View>
          </View>
        </View>

        {/* Filters */}
        <View style={styles.filterSection}>
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Confidence:</Text>
            <View style={styles.filterChips}>
              {(['all', 'low', 'medium', 'high'] as const).map((filter) => (
                <TouchableOpacity
                  key={filter}
                  style={[styles.filterChip, confidenceFilter === filter && styles.filterChipActive]}
                  onPress={() => setConfidenceFilter(filter)}
                >
                  <Text style={[styles.filterChipText, confidenceFilter === filter && styles.filterChipTextActive]}>
                    {filter.charAt(0).toUpperCase() + filter.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Component:</Text>
            <View style={styles.filterChipsWrap}>
              <TouchableOpacity
                style={[styles.filterChip, componentFilter === 'all' && styles.filterChipActive]}
                onPress={() => setComponentFilter('all')}
              >
                <Text style={[styles.filterChipText, componentFilter === 'all' && styles.filterChipTextActive]}>
                  All
                </Text>
              </TouchableOpacity>
              {getUniqueComponents().slice(0, 3).map((component) => (
                <TouchableOpacity
                  key={component}
                  style={[styles.filterChip, componentFilter === component && styles.filterChipActive]}
                  onPress={() => setComponentFilter(component)}
                >
                  <Text style={[styles.filterChipText, componentFilter === component && styles.filterChipTextActive]}>
                    {component}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Most Corrected Components */}
        {mostCorrected.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Most Common Corrections</Text>
            <View style={styles.correctionsList}>
              {mostCorrected.slice(0, 5).map((item, index) => (
                <View key={index} style={styles.correctionCard}>
                  <View style={styles.correctionBadge}>
                    <Text style={styles.correctionBadgeText}>#{index + 1}</Text>
                  </View>
                  <View style={styles.correctionContent}>
                    <Text style={styles.correctionText}>
                      <Text style={styles.correctionFrom}>{item.from}</Text>
                      {' → '}
                      <Text style={styles.correctionTo}>{item.to}</Text>
                    </Text>
                    <Text style={styles.correctionCount}>{item.count} times</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Review Queue */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Review Queue</Text>
            <Text style={styles.sectionSubtitle}>{filteredQueue.length} items</Text>
          </View>

          {filteredQueue.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="checkmark-done-circle" size={64} color={colors.green} />
              <Text style={styles.emptyTitle}>All Caught Up!</Text>
              <Text style={styles.emptyText}>No detections need review at the moment</Text>
            </View>
          ) : (
            <View style={styles.queueList}>
              {filteredQueue.map((item) => (
                <TouchableOpacity
                  key={item.detection_id}
                  style={styles.queueCard}
                  onPress={() => handleReviewPress(item)}
                  activeOpacity={0.7}
                >
                  <Image source={{ uri: item.image_uri }} style={styles.queueImage} />

                  <View style={styles.queueContent}>
                    <View style={styles.queueHeader}>
                      <Text style={styles.queueComponent}>{item.component_name}</Text>
                      <View
                        style={[
                          styles.confidenceBadge,
                          {
                            backgroundColor:
                              item.confidence < 0.6
                                ? colors.red
                                : item.confidence < 0.8
                                ? colors.orange
                                : colors.green,
                          },
                        ]}
                      >
                        <Text style={styles.confidenceText}>{(item.confidence * 100).toFixed(1)}%</Text>
                      </View>
                    </View>

                    <View style={styles.queueMeta}>
                      <View style={styles.queueMetaItem}>
                        <Ionicons name="person" size={14} color={colors.sage} />
                        <Text style={styles.queueMetaText}>{item.staff_name}</Text>
                      </View>
                      <View style={styles.queueMetaItem}>
                        <Ionicons name="time" size={14} color={colors.sage} />
                        <Text style={styles.queueMetaText}>{formatTimeAgo(item.detected_at)}</Text>
                      </View>
                    </View>
                  </View>

                  <Ionicons name="chevron-forward" size={20} color={colors.sage} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={{ height: 40 }} />
      </Animated.ScrollView>

      {/* Review Modal */}
      <Modal visible={reviewModalVisible} animationType="slide" transparent onRequestClose={() => setReviewModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Review Detection</Text>
              <TouchableOpacity onPress={() => setReviewModalVisible(false)}>
                <Ionicons name="close" size={28} color={colors.ivy} />
              </TouchableOpacity>
            </View>

            {selectedDetection && (
              <Animated.ScrollView showsVerticalScrollIndicator={false}>
                {/* Detection Image */}
                <Image source={{ uri: selectedDetection.image_uri }} style={styles.modalImage} />

                {/* Detection Info */}
                <View style={styles.detectionInfo}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Component:</Text>
                    <Text style={styles.infoValue}>{selectedDetection.component_name}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Confidence:</Text>
                    <Text style={styles.infoValue}>{(selectedDetection.confidence * 100).toFixed(1)}%</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Staff:</Text>
                    <Text style={styles.infoValue}>{selectedDetection.staff_name}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Detected:</Text>
                    <Text style={styles.infoValue}>{formatTimeAgo(selectedDetection.detected_at)}</Text>
                  </View>
                </View>

                {/* Review Actions */}
                <Text style={styles.sectionLabel}>Review Action</Text>
                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={[styles.actionButton, reviewAction === 'approve' && styles.actionButtonActive]}
                    onPress={() => setReviewAction('approve')}
                  >
                    <Ionicons name="checkmark-circle" size={24} color={reviewAction === 'approve' ? colors.white : colors.green} />
                    <Text style={[styles.actionButtonText, reviewAction === 'approve' && styles.actionButtonTextActive]}>
                      Approve
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, reviewAction === 'reject' && styles.actionButtonActive]}
                    onPress={() => setReviewAction('reject')}
                  >
                    <Ionicons name="close-circle" size={24} color={reviewAction === 'reject' ? colors.white : colors.red} />
                    <Text style={[styles.actionButtonText, reviewAction === 'reject' && styles.actionButtonTextActive]}>Reject</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, reviewAction === 'correct' && styles.actionButtonActive]}
                    onPress={() => setReviewAction('correct')}
                  >
                    <Ionicons name="pencil" size={24} color={reviewAction === 'correct' ? colors.white : colors.blue} />
                    <Text style={[styles.actionButtonText, reviewAction === 'correct' && styles.actionButtonTextActive]}>
                      Correct
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Correction Input */}
                {reviewAction === 'correct' && (
                  <View style={styles.correctionInput}>
                    <Text style={styles.inputLabel}>Correct Component Name</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Enter correct component..."
                      value={correctedComponent}
                      onChangeText={setCorrectedComponent}
                      placeholderTextColor={colors.sage}
                      autoCapitalize="words"
                    />
                  </View>
                )}

                {/* Notes */}
                <View style={styles.notesInput}>
                  <Text style={styles.inputLabel}>Notes (Optional)</Text>
                  <TextInput
                    style={[styles.textInput, styles.textArea]}
                    placeholder="Add review notes..."
                    value={reviewNotes}
                    onChangeText={setReviewNotes}
                    multiline
                    numberOfLines={3}
                    placeholderTextColor={colors.sage}
                  />
                </View>

                {/* Flag for Retraining */}
                <TouchableOpacity style={styles.flagOption} onPress={() => setFlagForRetraining(!flagForRetraining)}>
                  <View style={[styles.flagCheckbox, flagForRetraining && styles.flagCheckboxActive]}>
                    {flagForRetraining && <Ionicons name="checkmark" size={20} color={colors.white} />}
                  </View>
                  <View style={styles.flagText}>
                    <Text style={styles.flagLabel}>Flag for AI Model Retraining</Text>
                    <Text style={styles.flagDescription}>Help improve detection accuracy</Text>
                  </View>
                </TouchableOpacity>

                {/* Submit Button */}
                <TouchableOpacity
                  style={[styles.submitButton, (!reviewAction || submitting) && styles.submitButtonDisabled]}
                  onPress={handleSubmitReview}
                  disabled={!reviewAction || submitting}
                >
                  <LinearGradient colors={[colors.olive, colors.forest]} style={styles.submitButtonGradient}>
                    {submitting ? (
                      <ActivityIndicator color={colors.white} />
                    ) : (
                      <>
                        <Ionicons name="checkmark-done" size={22} color={colors.white} />
                        <Text style={styles.submitButtonText}>Submit Review</Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                <View style={{ height: 20 }} />
              </Animated.ScrollView>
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
  headerTitleSmall: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.white,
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

  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },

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
    width: (width - 64) / 3,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.grey,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.ivy,
    marginTop: 6,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.forest,
    textAlign: 'center',
  },

  filterSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  filterRow: {
    marginBottom: 12,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.forest,
    marginBottom: 8,
  },
  filterChips: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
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

  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.ivy,
  },
  sectionSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.sage,
  },

  correctionsList: {
    gap: 10,
  },
  correctionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.grey,
  },
  correctionBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.olive,
  },
  correctionBadgeText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
  correctionContent: {
    flex: 1,
  },
  correctionText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.ivy,
    marginBottom: 4,
  },
  correctionFrom: {
    color: colors.red,
  },
  correctionTo: {
    color: colors.green,
  },
  correctionCount: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.forest,
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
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
  },

  queueList: {
    gap: 12,
  },
  queueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.grey,
  },
  queueImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: colors.chalk50,
  },
  queueContent: {
    flex: 1,
  },
  queueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  queueComponent: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ivy,
    flex: 1,
  },
  confidenceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  confidenceText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },
  queueMeta: {
    flexDirection: 'row',
    gap: 16,
  },
  queueMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  queueMetaText: {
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
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.ivy,
  },
  modalImage: {
    width: '100%',
    height: 250,
    borderRadius: 20,
    backgroundColor: colors.chalk50,
    marginBottom: 20,
  },
  detectionInfo: {
    backgroundColor: colors.chalk50,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.forest,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ivy,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ivy,
    marginBottom: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: colors.chalk50,
    borderWidth: 2,
    borderColor: colors.grey,
    gap: 6,
  },
  actionButtonActive: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.forest,
  },
  actionButtonTextActive: {
    color: colors.white,
  },
  correctionInput: {
    marginBottom: 16,
  },
  notesInput: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.forest,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: colors.chalk50,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '500',
    color: colors.ivy,
    borderWidth: 1,
    borderColor: colors.grey,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  flagOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: colors.chalk50,
    borderRadius: 16,
    marginBottom: 20,
  },
  flagCheckbox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flagCheckboxActive: {
    backgroundColor: colors.olive,
  },
  flagText: {
    flex: 1,
  },
  flagLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ivy,
    marginBottom: 2,
  },
  flagDescription: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.forest,
  },
  submitButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.white,
  },
});