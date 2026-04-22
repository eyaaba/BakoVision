import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Image,
  Modal,
  Alert,
  Dimensions,
  FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabase';
import AdminSidebar from '../../components/adminSidebar';
import NotificationBell from '../../components/NotificationBell';

const { width } = Dimensions.get('window');
const imageSize = (width - 60) / 3;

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
};

interface ImageItem {
  id: string;
  component_name: string;
  confidence: number;
  image_uri: string;
  created_at: string;
  user_id: string;
  user_name?: string;
}

export default function ImageGalleryScreen() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [filteredImages, setFilteredImages] = useState<ImageItem[]>([]);
  const [componentFilter, setComponentFilter] = useState<string>('all');
  const [selectedImage, setSelectedImage] = useState<ImageItem | null>(null);
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchImages();
  }, []);

  useEffect(() => {
    applyFilter();
  }, [images, componentFilter]);

  const fetchImages = async () => {
    setLoading(true);
    try {
      const { data: detectionsData, error } = await supabase
        .from('staff_history')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) throw error;

      // Fetch user names
      const imagesWithUsers = await Promise.all(
        (detectionsData || []).map(async (detection) => {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('full_name')
            .eq('id', detection.user_id)
            .single();

          return {
            ...detection,
            user_name: profile?.full_name || 'Unknown',
          };
        })
      );

      setImages(imagesWithUsers);
    } catch (error) {
      console.error('Error fetching images:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilter = () => {
    if (componentFilter === 'all') {
      setFilteredImages(images);
    } else {
      setFilteredImages(images.filter((img) => img.component_name === componentFilter));
    }
  };

  const getUniqueComponents = () => {
    const components = new Set(images.map((img) => img.component_name));
    return Array.from(components).sort();
  };

  const handleImagePress = (image: ImageItem) => {
    if (selectionMode) {
      toggleSelection(image.id);
    } else {
      setSelectedImage(image);
      setImageModalVisible(true);
    }
  };

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleBulkDelete = () => {
    Alert.alert(
      'Delete Images',
      `Are you sure you want to delete ${selectedIds.size} image${selectedIds.size !== 1 ? 's' : ''}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('staff_history')
                .delete()
                .in('id', Array.from(selectedIds));

              if (error) throw error;

              Alert.alert('Success', 'Images deleted successfully');
              setSelectedIds(new Set());
              setSelectionMode(false);
              fetchImages();
            } catch (error) {
              console.error('Error deleting images:', error);
              Alert.alert('Error', 'Failed to delete images');
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.olive} />
        <Text style={styles.loadingText}>Loading gallery...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AdminSidebar isOpen={sidebarOpen} closeSidebar={() => setSidebarOpen(false)} />

      {/* Header */}
      <LinearGradient colors={[colors.ivy, colors.forest]} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.menuBtn} onPress={() => setSidebarOpen(true)}>
            <Ionicons name="menu" size={24} color={colors.white} />
          </TouchableOpacity>

          <View style={styles.headerActions}>
            {selectionMode ? (
              <>
                <TouchableOpacity
                  style={styles.headerActionBtn}
                  onPress={() => {
                    setSelectionMode(false);
                    setSelectedIds(new Set());
                  }}
                >
                  <Text style={styles.headerActionText}>Cancel</Text>
                </TouchableOpacity>
                {selectedIds.size > 0 && (
                  <TouchableOpacity style={styles.headerActionBtn} onPress={handleBulkDelete}>
                    <Ionicons name="trash" size={20} color={colors.white} />
                    <Text style={styles.headerActionText}>Delete ({selectedIds.size})</Text>
                  </TouchableOpacity>
                )}
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={styles.headerActionBtn}
                  onPress={() => setSelectionMode(true)}
                >
                  <Ionicons name="checkmark-circle-outline" size={20} color={colors.white} />
                </TouchableOpacity>
                <NotificationBell />
              </>
            )}
          </View>
        </View>

        <Text style={styles.headerTitle}>Image Gallery</Text>
        <Text style={styles.headerSubtitle}>
          {filteredImages.length} image{filteredImages.length !== 1 ? 's' : ''}
        </Text>
      </LinearGradient>

      {/* Component Filter */}
      <View style={styles.filterSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filterChips}>
            <TouchableOpacity
              style={[styles.filterChip, componentFilter === 'all' && styles.filterChipActive]}
              onPress={() => setComponentFilter('all')}
            >
              <Text
                style={[
                  styles.filterChipText,
                  componentFilter === 'all' && styles.filterChipTextActive,
                ]}
              >
                All ({images.length})
              </Text>
            </TouchableOpacity>
            {getUniqueComponents().map((component) => {
              const count = images.filter((img) => img.component_name === component).length;
              return (
                <TouchableOpacity
                  key={component}
                  style={[
                    styles.filterChip,
                    componentFilter === component && styles.filterChipActive,
                  ]}
                  onPress={() => setComponentFilter(component)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      componentFilter === component && styles.filterChipTextActive,
                    ]}
                  >
                    {component} ({count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* Image Grid */}
      <FlatList
        data={filteredImages}
        numColumns={3}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.gridContent}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.imageWrapper}
            onPress={() => handleImagePress(item)}
            onLongPress={() => {
              if (!selectionMode) {
                setSelectionMode(true);
                toggleSelection(item.id);
              }
            }}
          >
            <Image source={{ uri: item.image_uri }} style={styles.gridImage} />

            {/* Selection Overlay */}
            {selectionMode && (
              <View style={styles.selectionOverlay}>
                <View
                  style={[
                    styles.selectionCheckbox,
                    selectedIds.has(item.id) && styles.selectionCheckboxActive,
                  ]}
                >
                  {selectedIds.has(item.id) && (
                    <Ionicons name="checkmark" size={16} color={colors.white} />
                  )}
                </View>
              </View>
            )}

            {/* Confidence Badge */}
            {!selectionMode && (
              <View
                style={[
                  styles.gridBadge,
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
                <Text style={styles.gridBadgeText}>{(item.confidence * 100).toFixed(0)}%</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="images-outline" size={64} color={colors.sage} />
            <Text style={styles.emptyTitle}>No images found</Text>
            <Text style={styles.emptyText}>
              {componentFilter === 'all'
                ? 'No detections have been made yet'
                : `No images for ${componentFilter}`}
            </Text>
          </View>
        }
      />

      {/* Image Detail Modal */}
      <Modal
        visible={imageModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setImageModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.modalClose}
              onPress={() => setImageModalVisible(false)}
            >
              <Ionicons name="close" size={28} color={colors.white} />
            </TouchableOpacity>

            {selectedImage && (
              <>
                <Image
                  source={{ uri: selectedImage.image_uri }}
                  style={styles.modalImage}
                  resizeMode="contain"
                />

                <View style={styles.modalInfo}>
                  <LinearGradient
                    colors={['rgba(18,43,47,0.95)', 'rgba(45,76,78,0.95)']}
                    style={styles.modalInfoGradient}
                  >
                    <View style={styles.modalInfoRow}>
                      <Text style={styles.modalInfoLabel}>Component:</Text>
                      <Text style={styles.modalInfoValue}>{selectedImage.component_name}</Text>
                    </View>

                    <View style={styles.modalInfoRow}>
                      <Text style={styles.modalInfoLabel}>Confidence:</Text>
                      <View
                        style={[
                          styles.modalConfidenceBadge,
                          {
                            backgroundColor:
                              selectedImage.confidence < 0.6
                                ? colors.red
                                : selectedImage.confidence < 0.8
                                ? colors.orange
                                : colors.green,
                          },
                        ]}
                      >
                        <Text style={styles.modalConfidenceText}>
                          {(selectedImage.confidence * 100).toFixed(1)}%
                        </Text>
                      </View>
                    </View>

                    <View style={styles.modalInfoRow}>
                      <Text style={styles.modalInfoLabel}>Detected by:</Text>
                      <Text style={styles.modalInfoValue}>{selectedImage.user_name}</Text>
                    </View>

                    <View style={styles.modalInfoRow}>
                      <Text style={styles.modalInfoLabel}>Date:</Text>
                      <Text style={styles.modalInfoValue}>
                        {formatDate(selectedImage.created_at)}
                      </Text>
                    </View>
                  </LinearGradient>
                </View>
              </>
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  headerActionText: {
    fontSize: 14,
    fontWeight: '700',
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
    fontWeight: '600',
  },
  filterSection: {
    backgroundColor: colors.white,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.grey,
  },
  filterChips: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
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
  gridContent: {
    padding: 10,
  },
  imageWrapper: {
    width: imageSize,
    height: imageSize,
    margin: 5,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  gridImage: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.chalk50,
  },
  selectionOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    padding: 8,
  },
  selectionCheckbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionCheckboxActive: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  gridBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  gridBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.white,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 80,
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
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
  },
  modalContent: {
    flex: 1,
    justifyContent: 'center',
  },
  modalClose: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  modalImage: {
    width: '100%',
    height: '70%',
  },
  modalInfo: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  modalInfoGradient: {
    padding: 24,
  },
  modalInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalInfoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.sage,
  },
  modalInfoValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.white,
  },
  modalConfidenceBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  modalConfidenceText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
});