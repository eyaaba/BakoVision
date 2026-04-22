import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { GestureHandlerRootView, PanGestureHandler } from 'react-native-gesture-handler';
import Sidebar, { drawerWidth } from '../../components/Sidebar';
import { supabase } from '../../lib/supabase';
import { COLORS, SIZES } from '../../constants/theme';
import {
  logLogin,
  logLogout,
  logComponentSave,
  logComponentUnsave,
  logUploadGallery,
  logUploadCamera,
  logDetection,
} from '../../lib/activityLogger';

const { width } = Dimensions.get('window');
const cardWidth = (width - 56) / 2;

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

export default function Home() {
  const router = useRouter();
  const slideAnim = useRef(new Animated.Value(-drawerWidth)).current;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [staffName, setStaffName] = useState('STAFF');
  const [search, setSearch] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [savedComponents, setSavedComponents] = useState<string[]>([]);
  const [lastTap, setLastTap] = useState<number | null>(null);
  const [animatedCard, setAnimatedCard] = useState<string | null>(null);
  const [imageSource, setImageSource] = useState<'camera' | 'gallery' | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const imagePreviewAnim = useRef(new Animated.Value(0)).current;
  const scaleAnims = useRef(Array.from({ length: 6 }, () => new Animated.Value(0))).current;

  const [prediction, setPrediction] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const components = [
    { name: 'Engine', image: require('../../assets/images/engine.png'), color: colors.ivy },
    { name: 'Battery', image: require('../../assets/images/battery.png'), color: colors.forest },
    { name: 'Exhaust System', image: require('../../assets/images/exhaust_system.png'), color: colors.olive },
    { name: 'Radiator', image: require('../../assets/images/radiator.png'), color: colors.sage },
    { name: 'Suspension', image: require('../../assets/images/suspension.png'), color: colors.blue },
    { name: 'Wheel', image: require('../../assets/images/wheel.png'), color: colors.stone },
  ];

  useEffect(() => {
    Animated.stagger(
      80,
      scaleAnims.map((anim) =>
        Animated.spring(anim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        })
      )
    ).start();
  }, []);

  useEffect(() => {
    if (selectedImage) {
      Animated.spring(imagePreviewAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }).start();
    } else {
      imagePreviewAnim.setValue(0);
    }
  }, [selectedImage]);

  useEffect(() => {
    fetchSavedComponents();
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) {
        setStaffName(data.user.email.split('@')[0].toUpperCase());
        logLogin();
      }
    });
  }, []);

  const toggleDrawer = (open?: boolean) => {
    const toValue = open !== undefined ? (open ? 0 : -drawerWidth) : drawerOpen ? -drawerWidth : 0;
    Animated.timing(slideAnim, { toValue, duration: 300, useNativeDriver: false }).start();
    setDrawerOpen(open !== undefined ? open : !drawerOpen);
  };

  const logout = async () => {
    await logLogout();
    await supabase.auth.signOut();
    router.replace('/');
  };

  const toggleSave = async (name: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const isSaved = savedComponents.includes(name);

    if (isSaved) {
      await supabase
        .from('saved_components')
        .delete()
        .eq('component_name', name)
        .eq('user_id', user.id);

      logComponentUnsave(name);
      setSavedComponents(prev => prev.filter(item => item !== name));
    } else {
      await supabase
        .from('saved_components')
        .insert({
          user_id: user.id,
          component_name: name,
        });

      logComponentSave(name);
      setSavedComponents(prev => [...prev, name]);
    }
  };

  const fetchSavedComponents = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('saved_components')
      .select('component_name')
      .eq('user_id', user.id);

    if (error) {
      console.log('Error fetching saved:', error);
      return;
    }

    if (data) {
      setSavedComponents(data.map(item => item.component_name));
    }
  };

  const handleDoubleTap = (name: string) => {
    const now = Date.now();
    if (lastTap && now - lastTap < 300) {
      if (!savedComponents.includes(name)) {
        toggleSave(name);
        triggerSavedAnimation(name);
      }
    }
    setLastTap(now);
  };

  const triggerSavedAnimation = (name: string) => {
    setAnimatedCard(name);
    fadeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 0, duration: 700, useNativeDriver: true }),
    ]).start(() => setAnimatedCard(null));
  };

  const MAX_DIMENSION = 1080;

  const pickImage = async (type: 'camera' | 'gallery') => {
    try {
      const permission =
        type === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setPrediction('Permission denied.');
        return;
      }

      if (type === 'camera') logUploadCamera();
      else logUploadGallery();

      const result =
        type === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              quality: 1,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              quality: 1,
            });

      if (result.canceled || !result.assets?.length) return;

      const pickedUri = result.assets[0].uri;
      if (!pickedUri) {
        setPrediction('Could not read selected image.');
        return;
      }

      setImageSource(type);
      setSelectedImage(pickedUri);
      setPrediction(null);
      setConfidence(null);

      const isLocalFile =
        pickedUri.startsWith('file://') || pickedUri.startsWith('content://');

      const finalUri = isLocalFile
        ? (
            await ImageManipulator.manipulateAsync(
              pickedUri,
              [{ resize: { width: MAX_DIMENSION } }],
              { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
            )
          ).uri
        : pickedUri;

      setSelectedImage(finalUri);
      await sendToBackend(finalUri, type);
    } catch (error) {
      console.error('Image pick failed:', error);
      setPrediction('Failed to load image. Try another one.');
      setConfidence(null);
    }
  };

  const sendToBackend = async (uri: string, source: 'camera' | 'gallery') => {
    setLoading(true);
    try {
      const formData = new FormData();
      const filename = uri.split('/').pop() || 'image.jpg';
      const type = 'image/jpeg';

      formData.append('file', {
        uri,
        name: filename,
        type,
      } as any);

      const response = await axios.post('http://0.0.0.0:8000/predict', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 529000,
      });

      if (response.data.prediction === 'unknown') {
        setPrediction('Unknown component. Try another photo.');
        setConfidence(null);
      } else {
        setPrediction(response.data.prediction);
        setConfidence(response.data.confidence);

        logDetection(response.data.prediction, response.data.confidence, source);

        if (response.data.prediction !== 'unknown' && response.data.confidence > 0.6) {
          const componentName = response.data.prediction || 'Unknown';

          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            await supabase.from('staff_history').insert({
              user_id: user.id,
              component_name: componentName,
              confidence: response.data.confidence,
              image_uri: uri,
            });
          }

          setTimeout(() => {
            router.push(
              `/staff/component/${encodeURIComponent(componentName)}?confidence=${response.data.confidence}&imageUri=${encodeURIComponent(uri)}`
            );
          }, 1500);
        }
      }
    } catch (error) {
      console.error(error);
      setPrediction('Error connecting to server.');
      setConfidence(null);
    } finally {
      setLoading(false);
    }
  };

  const filtered = components.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setStaffName(data.user.email.split('@')[0].toUpperCase());
    });
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" backgroundColor={colors.ivy} />
      <PanGestureHandler
        onGestureEvent={({ nativeEvent }) => {
          if (nativeEvent.translationX > 20 && !drawerOpen) {
            toggleDrawer(true);
          } else if (nativeEvent.translationX < -20 && drawerOpen) {
            toggleDrawer(false);
          }
        }}
      >
        <View style={styles.container}>
          <Sidebar
            slideAnim={slideAnim}
            staffName={staffName}
            onLogout={logout}
            savedComponents={savedComponents}
            onPressSaved={(name) => router.push(`/staff/component/${encodeURIComponent(name)}`)}
          />

          {drawerOpen && (
            <TouchableOpacity style={styles.overlay} onPress={() => toggleDrawer(false)} activeOpacity={1} />
          )}

          <ScrollView
            style={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
            bounces
            contentContainerStyle={styles.scrollContent}
          >
            <LinearGradient
              colors={[colors.ivy, colors.forest]}
              style={styles.headerGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.headerTopRow}>
                <TouchableOpacity style={styles.menuBtn} onPress={() => toggleDrawer(true)}>
                  <Ionicons name="menu-outline" size={24} color={colors.white} />
                </TouchableOpacity>

                <View style={styles.profileChip}>
                  <Ionicons name="person-circle-outline" size={18} color={colors.sage} />
                  <Text style={styles.profileChipText}>{staffName}</Text>
                </View>
              </View>

              <View style={styles.greetingSection}>
                <Text style={styles.greetingLabel}>
                  WELCOME{' '}
                  <Text style={styles.staffNameLarge}>{staffName}</Text>{' '}
                  <Text style={styles.waveEmoji}>👋</Text>
                </Text>

                <View style={styles.accentLine} />
              </View>

              <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color={colors.sage} style={styles.searchIcon} />
                <TextInput
                  placeholder="Search auto components..."
                  value={search}
                  onChangeText={setSearch}
                  style={styles.searchInput}
                  placeholderTextColor={colors.sage}
                />
                {search.length > 0 && (
                  <TouchableOpacity onPress={() => setSearch('')}>
                    <Ionicons name="close-circle" size={20} color={colors.sage} />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.actionButtonsRow}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => pickImage('gallery')}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={[colors.sage, colors.olive]}
                    style={styles.buttonGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Ionicons name="cloud-upload-outline" size={22} color={colors.white} />
                    <Text style={styles.actionButtonText}>Gallery</Text>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => pickImage('camera')}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={[colors.forest, colors.ivy]}
                    style={styles.buttonGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Ionicons name="camera-outline" size={22} color={colors.white} />
                    <Text style={styles.actionButtonText}>Camera</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              {selectedImage && (
                <Animated.View
                  style={[
                    styles.previewSection,
                    {
                      opacity: imagePreviewAnim,
                      transform: [
                        {
                          scale: imagePreviewAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.96, 1],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <View style={styles.imagePreviewCard}>
                    <Image source={{ uri: selectedImage }} style={styles.previewImage} resizeMode="cover" />
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => {
                        setSelectedImage(null);
                        setImageSource(null);
                        setPrediction(null);
                        setConfidence(null);
                      }}
                    >
                      <Ionicons name="trash-outline" size={20} color={colors.white} />
                    </TouchableOpacity>
                  </View>

                  {loading && (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="large" color={colors.olive} />
                      <Text style={styles.loadingText}>Analyzing component...</Text>
                    </View>
                  )}

                  {prediction && !loading && (
                    <View style={styles.resultCard}>
                      <LinearGradient colors={[colors.ivy, colors.forest]} style={styles.resultGradient}>
                        <View style={styles.resultHeader}>
                          <View style={styles.resultIconWrap}>
                            <Ionicons name="checkmark-circle" size={22} color={colors.sage} />
                          </View>
                          <Text style={styles.resultTitle}>Detection Result</Text>
                        </View>

                        <Text style={styles.predictionLabel}>Component</Text>
                        <Text style={styles.predictionValue}>{prediction}</Text>

                        {confidence !== null && (
                          <>
                            <Text style={styles.confidenceLabel}>Confidence</Text>
                            <View style={styles.confidenceBarContainer}>
                              <View style={styles.confidenceBarBackground}>
                                <LinearGradient
                                  colors={[colors.sage, colors.olive]}
                                  style={[
                                    styles.confidenceBarFill,
                                    { width: `${confidence * 100}%` },
                                  ]}
                                  start={{ x: 0, y: 0 }}
                                  end={{ x: 1, y: 0 }}
                                />
                              </View>
                              <Text style={styles.confidencePercent}>
                                {(confidence * 100).toFixed(1)}%
                              </Text>
                            </View>
                          </>
                        )}
                      </LinearGradient>
                    </View>
                  )}
                </Animated.View>
              )}
            </LinearGradient>

            <View style={styles.gridSection}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Auto Components</Text>
                  <Text style={styles.sectionSubtitle}>
                    {filtered.length} {filtered.length === 1 ? 'component' : 'components'} available
                  </Text>
                </View>
                <View style={styles.gridIndicator}>
                  <View style={styles.gridDot} />
                  <View style={styles.gridDot} />
                  <View style={styles.gridDot} />
                  <View style={styles.gridDot} />
                </View>
              </View>

              <View style={styles.componentsGrid}>
                {filtered.map((item, index) => (
                  <Animated.View
                    key={item.name}
                    style={{
                      transform: [{ scale: scaleAnims[index] || new Animated.Value(1) }],
                    }}
                  >
                    <Pressable
                      style={styles.componentCardWrapper}
                      onPress={() => router.push(`/staff/component/${encodeURIComponent(item.name)}`)}
                      onPressIn={() => handleDoubleTap(item.name)}
                    >
                      <View style={styles.componentCard}>
                        <View style={[styles.colorAccent, { backgroundColor: item.color }]} />

                        <TouchableOpacity
                          style={styles.saveButton}
                          onPress={() => toggleSave(item.name)}
                        >
                          <Ionicons
                            name={savedComponents.includes(item.name) ? 'bookmark' : 'bookmark-outline'}
                            size={20}
                            color={savedComponents.includes(item.name) ? colors.olive : colors.sage}
                          />
                        </TouchableOpacity>

                        <View style={styles.imageContainer}>
                          <Image source={item.image} style={styles.componentImage} resizeMode="contain" />
                        </View>

                        <View style={styles.cardFooter}>
                          <Text style={styles.componentName} numberOfLines={2}>
                            {item.name}
                          </Text>
                          <Ionicons name="arrow-forward" size={16} color={colors.olive} />
                        </View>

                        {animatedCard === item.name && (
                          <Animated.View style={[styles.savedBadge, { opacity: fadeAnim }]}>
                            <Ionicons name="checkmark-circle" size={18} color={colors.white} />
                            <Text style={styles.savedBadgeText}>Saved!</Text>
                          </Animated.View>
                        )}
                      </View>
                    </Pressable>
                  </Animated.View>
                ))}
              </View>
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </PanGestureHandler>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.chalk50 },
  scrollContainer: { flex: 1 },
  scrollContent: { paddingBottom: 20 },
  headerGradient: {
    paddingTop: Platform.OS === 'android' ? 54 : 62,
    paddingBottom: 28,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  headerTopRow: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  menuBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  profileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  profileChipText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  greetingSection: { paddingHorizontal: 20, marginBottom: 20 },
  greetingLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.sage,
    letterSpacing: 2,
    marginBottom: 8,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  staffNameLarge: { fontSize: 17, fontWeight: '800', color: colors.white, letterSpacing: -0.6 },
  waveEmoji: { fontSize: 15 },
  subtitle: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.72)',
    fontSize: 14,
    lineHeight: 20,
    maxWidth: '92%',
  },
  accentLine: {
    width: 58,
    height: 4,
    backgroundColor: colors.sage,
    borderRadius: 2,
    marginTop: 14,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginHorizontal: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, color: colors.white, fontSize: 15, fontWeight: '500' },
  actionButtonsRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, marginBottom: 18 },
  actionButton: { flex: 1, borderRadius: 16, overflow: 'hidden' },
  buttonGradient: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionButtonText: { color: colors.white, fontSize: 15, fontWeight: '800', letterSpacing: 0.3 },
  previewSection: { paddingHorizontal: 20, marginTop: 4 },
  imagePreviewCard: { borderRadius: 24, overflow: 'hidden', backgroundColor: colors.white, marginBottom: 14, position: 'relative' },
  previewImage: { width: '100%', height: 300, backgroundColor: colors.chalk50 },
  deleteButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContainer: {
    backgroundColor: colors.white,
    borderRadius: 18,
    paddingVertical: 20,
    alignItems: 'center',
    marginBottom: 14,
  },
  loadingText: { color: colors.ivy, fontSize: 15, fontWeight: '600', marginTop: 10 },
  resultCard: { borderRadius: 20, overflow: 'hidden' },
  resultGradient: { padding: 20 },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  resultIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(156,199,179,0.10)',
  },
  resultTitle: { fontSize: 18, fontWeight: '800', color: colors.white },
  predictionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.sage,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  predictionValue: { fontSize: 23, fontWeight: '800', color: colors.white, marginBottom: 18 },
  confidenceLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.sage,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
  },
  confidenceBarContainer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  confidenceBarBackground: {
    flex: 1,
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  confidenceBarFill: { height: '100%', borderRadius: 999 },
  confidencePercent: { minWidth: 54, textAlign: 'right', fontSize: 15, fontWeight: '800', color: colors.sage },
  gridSection: { paddingTop: 28, paddingHorizontal: 20 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 22,
  },
  sectionTitle: { fontSize: 26, fontWeight: '800', color: colors.ivy, letterSpacing: -0.4 },
  sectionSubtitle: { fontSize: 13, fontWeight: '500', color: colors.forest, marginTop: 4 },
  gridIndicator: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  gridDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.olive },
  componentsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  componentCardWrapper: { width: cardWidth },
  componentCard: { backgroundColor: colors.white, borderRadius: 20, overflow: 'hidden', position: 'relative' },
  colorAccent: { height: 6, width: '100%' },
  saveButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.96)',
  },
  imageContainer: {
    minHeight: 150,
    paddingHorizontal: 14,
    paddingTop: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  componentImage: { width: '100%', height: 110 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.grey,
  },
  componentName: { flex: 1, fontSize: 14.5, fontWeight: '700', color: colors.ivy, paddingRight: 8 },
  savedBadge: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
    backgroundColor: colors.olive,
    paddingVertical: 9,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  savedBadgeText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  overlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 500,
  },
});