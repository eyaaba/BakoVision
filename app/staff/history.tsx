import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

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

interface HistoryItem {
  id: string;
  component_name: string;
  confidence: number;
  image_uri: string;
  created_at: string;
  user_id: string;
}

interface GroupedHistory {
  [componentName: string]: HistoryItem[];
}

// Component icons mapping
const componentIcons: Record<string, string> = {
  Engine: 'hardware-chip',
  Motor: 'hardware-chip',
  Battery: 'battery-charging',
  'Exhaust System': 'git-network-outline',
  Radiator: 'water-outline',
  Suspension: 'fitness-outline',
  Transmission: 'settings-outline',
  Wheel: 'ellipse-outline',
};

// Component colors
const componentColors: Record<string, string> = {
  Engine: colors.ivy,
  Motor: colors.ivy,
  Battery: colors.forest,
  'Exhaust System': colors.olive,
  Radiator: colors.sage,
  Suspension: colors.blue,
  Transmission: colors.forest,
  Wheel: colors.stone,
};

export default function HistoryScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [groupedHistory, setGroupedHistory] = useState<GroupedHistory>({});
  const [deletingComponent, setDeletingComponent] = useState<string | null>(null);
  const [clearingAll, setClearingAll] = useState(false);
  const totalDetections = useMemo(() => history.length, [history]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace('/');
        return;
      }
    const { data, error } = await supabase
        .from('staff_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });


      if (error) throw error;


      setHistory(data || []);


      // Group by component name
      const grouped: GroupedHistory = {};
      (data || []).forEach((item) => {
        const componentName = item.component_name;
        if (!grouped[componentName]) {
          grouped[componentName] = [];
        }
        grouped[componentName].push(item);
      });


      setGroupedHistory(grouped);
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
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

  const navigateToComponentHistory = (componentName: string) => {
    router.push(`/staff/component-history/${encodeURIComponent(componentName)}`);
  };

  const deleteFolder = async (componentName: string) => {
  try {
    setDeletingComponent(componentName);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('staff_history')
      .delete()
      .eq('user_id', user.id)
      .eq('component_name', componentName);

    if (error) throw error;

    setGroupedHistory(prev => {
      const next = { ...prev };
      delete next[componentName];
      return next;
    });
  } catch (error) {
    console.error('Delete folder error:', error);
  } finally {
    setDeletingComponent(null);
  }
};

const confirmDeleteFolder = (componentName: string) => {
  Alert.alert(
    'Delete folder?',
    `Remove all images inside "${componentName}"?`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteFolder(componentName) },
    ]
  );
};

const clearAllHistory = async () => {
  try {
    setClearingAll(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('staff_history')
      .delete()
      .eq('user_id', user.id);

    if (error) throw error;

    setHistory([]);
    setGroupedHistory({});
  } catch (error) {
    console.error('Clear all error:', error);
  } finally {
    setClearingAll(false);
  }
};

const confirmClearAll = () => {
  Alert.alert(
    'Clear all history?',
    'This will delete every folder and every image.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear All', style: 'destructive', onPress: () => clearAllHistory() },
    ]
  );
};

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.olive} />
        <Text style={styles.loadingText}>Loading history...</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={colors.ivy} />

      <LinearGradient colors={[colors.ivy, colors.forest]} style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back-outline" size={24} color={colors.white} />
          </TouchableOpacity>

         <TouchableOpacity style={styles.clearAllBtn} onPress={confirmClearAll}>
          <Ionicons
            name={clearingAll ? 'hourglass-outline' : 'trash-bin-outline'}
            size={20}
            color={colors.white}
          />
          <Text style={styles.clearAllText}>
            {clearingAll ? 'Clearing...' : 'Clear All'}
          </Text>
        </TouchableOpacity>
        </View>

        <Text style={styles.headerTitle}>Detection History</Text>
        <Text style={styles.headerSubtitle}>
          Your AI-detected components organized by type
        </Text>
      </LinearGradient>

      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {Object.keys(groupedHistory).length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="camera-outline" size={48} color={colors.sage} />
            </View>
            <Text style={styles.emptyTitle}>No detections yet</Text>
            <Text style={styles.emptyText}>
              Upload component images to start building your detection history
            </Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => router.push('/staff/home')}
            >
              <Text style={styles.emptyButtonText}>Start detecting</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.componentGrid}>
            {Object.entries(groupedHistory).map(([componentName, items]) => {
              const latestItem = items[0];
              const count = items.length;

              return (
                <TouchableOpacity
                  key={componentName}
                  style={styles.componentCard}
                  onPress={() => navigateToComponentHistory(componentName)}
                  activeOpacity={0.85}
                >
                  <View
                    style={[
                      styles.componentColorBar,
                      { backgroundColor: componentColors[componentName] || colors.olive },
                    ]}
                  />

                  <View style={styles.componentCardContent}>
                    <TouchableOpacity
                        style={styles.folderTrashButton}
                        onPress={() => confirmDeleteFolder(componentName)}
                      >
                        <Ionicons
                          name={deletingComponent === componentName ? 'hourglass-outline' : 'trash-outline'}
                          size={18}
                          color={colors.white}
                        />
                      </TouchableOpacity>
                    <View style={styles.componentIconWrap}>
                      <Ionicons
                        name={componentIcons[componentName] || 'cube-outline' as any}
                        size={28}
                        color={componentColors[componentName] || colors.olive}
                      />
                    </View>

                    <Text style={styles.componentCardName} numberOfLines={1}>
                      {componentName}
                    </Text>

                    <View style={styles.componentCardStats}>
                      <View style={styles.statBadge}>
                        <Ionicons name="images-outline" size={14} color={colors.forest} />
                        <Text style={styles.statText}>{count}</Text>
                      </View>

                      <Text style={styles.lastDetected}>
                        {formatDate(latestItem.created_at)}
                      </Text>
                    </View>

                    <View style={styles.viewAllRow}>
                      <Text style={styles.viewAllText}>View all</Text>
                      <Ionicons name="arrow-forward" size={16} color={colors.olive} />
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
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
    paddingBottom: 34,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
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
    color: colors.white,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.72)',
    fontSize: 14,
    lineHeight: 20,
    maxWidth: '92%',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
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
    maxWidth: '85%',
  },
  emptyButton: {
    marginTop: 24,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.olive,
  },
  emptyButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  componentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between', 
  },
  componentCard: {
    width: '48%',
    marginBottom: 16, 
    backgroundColor: colors.white,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: colors.black,
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
  },
  componentColorBar: {
    height: 6,
    width: '100%',
  },
  componentCardContent: {
  position: 'relative',  
  padding: 16,
},
  componentIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.chalk50,
    marginBottom: 12,
  },
  componentCardName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ivy,
    marginBottom: 10,
  },
  componentCardStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: colors.chalk50,
  },
  statText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.forest,
  },
  lastDetected: {
    fontSize: 12,
    color: colors.sage,
    fontWeight: '600',
  },
  viewAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.olive,
  },
  clearAllBtn: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 8,
  paddingHorizontal: 16,
  paddingVertical: 10,
  borderRadius: 20,
  backgroundColor: 'rgba(255,255,255,0.12)',
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,0.16)',
},
clearAllText: {
  color: colors.white,
  fontSize: 14,
  fontWeight: '600',
},
folderTrashButton: {
  position: 'absolute',
  top: 12,
  right: 12,
  width: 34,
  height: 34,
  borderRadius: 17,
  backgroundColor: 'rgba(0,0,0,0.45)',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 20,
},
});