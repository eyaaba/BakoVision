import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Image,
  ActivityIndicator,
  Platform,
  Alert,
  Dimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../../lib/supabase';


const { width } = Dimensions.get('window');
const imageWidth = (width - 60) / 2;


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


export default function ComponentHistoryDetail() {
  const router = useRouter();
  const { name } = useLocalSearchParams<{ name: string }>();
  const componentName = name ? decodeURIComponent(name) : '';


  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
 
  const [userId, setUserId] = useState<string | null>(null);
  const [detections, setDetections] = useState<HistoryItem[]>([]);


  useEffect(() => {
    fetchComponentHistory();
  }, []);


  const fetchComponentHistory = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();


      if (!user) {
        router.replace('/');
        return;
      }


      setUserId(user.id);


      const { data, error } = await supabase
        .from('staff_history')
        .select('*')
        .eq('user_id', user.id)
        .eq('component_name', componentName)
        .order('created_at', { ascending: false });


      if (error) throw error;
      setDetections(data || []);
    } catch (error) {
      console.error('Error fetching component history:', error);
    } finally {
      setLoading(false);
    }
  };


  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      time: date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  };


  const navigateToDetails = (item: HistoryItem) => {
    router.push(
      `/staff/component/${encodeURIComponent(item.component_name)}?confidence=${item.confidence}&imageUri=${encodeURIComponent(item.image_uri)}`
    );
  };


  const deleteOne = async (item: HistoryItem) => {
    try {
      setDeletingId(item.id);


      const { error } = await supabase
        .from('staff_history')
        .delete()
        .eq('id', item.id);


      if (error) throw error;


      setDetections(prev => prev.filter(d => d.id !== item.id));
    } catch (error) {
      console.error('Delete item error:', error);
    } finally {
      setDeletingId(null);
    }
  };


  const confirmDeleteOne = (item: HistoryItem) => {
    Alert.alert(
      'Delete image?',
      'This image will be removed from this folder.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteOne(item),
        },
      ]
    );
  };


 
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.olive} />
        <Text style={styles.loadingText}>Loading detections...</Text>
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
       <View style={styles.headerBadge}>
          <Ionicons name="images-outline" size={14} color={colors.sage} />
          <Text style={styles.headerBadgeText}>{detections.length} images</Text>
       </View>
         
        </View>
       


        <Text style={styles.headerTitle} numberOfLines={2}>
          {componentName}
        </Text>
        <Text style={styles.headerSubtitle}>{detections.length} images in this folder</Text>
      </LinearGradient>


      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {detections.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="trash-outline" size={64} color={colors.sage} />
            <Text style={styles.emptyText}>This folder is empty</Text>
          </View>
        ) : (
          <View style={styles.imageGrid}>
            {detections.map((item) => {
              const dateTime = formatDateTime(item.created_at);


              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.imageCard}
                  onPress={() => navigateToDetails(item)}
                  activeOpacity={0.85}
                >
                  <View style={styles.imageWrapper}>
                    <Image
                      source={{ uri: item.image_uri }}
                      style={styles.detectionImage}
                      resizeMode="cover"
                    />


                    <TouchableOpacity
                      style={styles.trashButton}
                      onPress={() => confirmDeleteOne(item)}
                    >
                      <Ionicons
                        name={deletingId === item.id ? 'hourglass-outline' : 'trash-outline'}
                        size={18}
                        color={colors.white}
                      />
                    </TouchableOpacity>


                    <LinearGradient
                      colors={['transparent', 'rgba(0,0,0,0.7)']}
                      style={styles.imageOverlay}
                    >
                      <View style={styles.confidenceBadge}>
                        <Text style={styles.confidenceText}>
                          {Math.round(item.confidence * 100)}%
                        </Text>
                      </View>
                    </LinearGradient>
                  </View>


                  <View style={styles.imageCardFooter}>
                    <View style={styles.dateTimeContainer}>
                      <Text style={styles.dateText}>{dateTime.date}</Text>
                      <View style={styles.timeRow}>
                        <Ionicons name="time-outline" size={12} color={colors.sage} />
                        <Text style={styles.timeText}>{dateTime.time}</Text>
                      </View>
                    </View>


                    <View style={styles.arrowIcon}>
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
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: colors.forest,
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  imageCard: {
    width: imageWidth,
    backgroundColor: colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: colors.black,
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
  },
  imageWrapper: {
    position: 'relative',
    width: '100%',
    height: imageWidth,
  },
  detectionImage: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.chalk50,
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  confidenceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: colors.olive,
  },
  confidenceText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },
  imageCardFooter: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateTimeContainer: {
    flex: 1,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ivy,
    marginBottom: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.sage,
  },
  arrowIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.chalk50,
  },
  headerActions: {
  flexDirection: 'row',
  gap: 10,
},
iconBtn: {
  width: 42,
  height: 42,
  borderRadius: 21,
  backgroundColor: 'rgba(255,255,255,0.12)',
  alignItems: 'center',
  justifyContent: 'center',
},
trashButton: {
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