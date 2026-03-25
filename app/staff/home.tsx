import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  TextInput,
  Alert,
  Animated,
  Dimensions,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import Sidebar, { drawerWidth } from '../../components/Sidebar';
import { supabase } from '../../lib/supabase';
import {
  GestureHandlerRootView,
  PanGestureHandler,
} from 'react-native-gesture-handler';

const { width } = Dimensions.get('window');
const cardWidth = (width - 48) / 2;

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
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const components = [
    { name: 'Engine', image: require('../../assets/images/engine.png') },
    { name: 'Battery', image: require('../../assets/images/battery.png') },
    { name: 'Exhaust System', image: require('../../assets/images/exhaust_system.png') },
    { name: 'Radiator', image: require('../../assets/images/radiator.png') },
    { name: 'Suspension', image: require('../../assets/images/suspension.png') },
    { name: 'Transmission', image: require('../../assets/images/transmission.png') },
  ];

  const toggleDrawer = (open?: boolean) => {
    const toValue =
      open !== undefined ? (open ? 0 : -drawerWidth) : drawerOpen ? -drawerWidth : 0;

    Animated.timing(slideAnim, {
      toValue,
      duration: 300,
      useNativeDriver: false,
    }).start();

    setDrawerOpen(open !== undefined ? open : !drawerOpen);
  };

  const logout = async () => {
    await supabase.auth.signOut();
    router.replace('/');
  };

  const toggleSave = (name: string) => {
    setSavedComponents((prev) =>
      prev.includes(name)
        ? prev.filter((item) => item !== name)
        : [...prev, name]
    );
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
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
    ]).start(() => setAnimatedCard(null));
  };

  const pickImage = async (type: 'camera' | 'gallery') => {
    const permission =
      type === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission required');
      return;
    }

    const result =
      type === 'camera'
        ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  const filtered = components.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) {
        setStaffName(data.user.email.split('@')[0].toUpperCase());
      }
    });
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PanGestureHandler
        onGestureEvent={({ nativeEvent }) => {
          if (nativeEvent.translationX > 20 && !drawerOpen) toggleDrawer(true);
        }}
      >
        <View style={styles.container}>
          <Sidebar
            slideAnim={slideAnim}
            staffName={staffName}
            onLogout={logout}
            savedComponents={savedComponents}
            onPressSaved={(name) =>
              router.push(`/staff/component/${encodeURIComponent(name)}` as string)
            }
          />

          {drawerOpen && (
            <TouchableOpacity
              style={styles.overlay}
              onPress={() => toggleDrawer(false)}
            />
          )}

          {/* TOP SECTION RESTORED */}
          <LinearGradient colors={['#122b2f', '#2d4c4e']} style={styles.topSection}>
            <View style={styles.headerTopRight}>
              <Text style={styles.welcome}>HELLO,</Text>
              <Text style={styles.staffName}>{staffName} 👋</Text>
            </View>

            <View style={styles.topControls}>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={24} color="#577f65" />
                <TextInput
                  placeholder="Search components..."
                  value={search}
                  onChangeText={setSearch}
                  style={{ flex: 1, marginLeft: 10, color: '#fff', fontSize: 16 }}
                  placeholderTextColor="#9cc7b3"
                />
              </View>

              <View style={styles.buttonRow}>
                <TouchableOpacity style={styles.actionBtnLarge} onPress={() => pickImage('gallery')}>
                  <Ionicons name="cloud-upload-outline" size={26} color="#fff" />
                  <Text style={styles.btnText}>UPLOAD</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionBtnLarge} onPress={() => pickImage('camera')}>
                  <Ionicons name="camera-outline" size={26} color="#fff" />
                  <Text style={styles.btnText}>CAMERA</Text>
                </TouchableOpacity>
              </View>

              {selectedImage && (
                <View style={styles.uploadPreviewContainer}>
                  <Image source={{ uri: selectedImage }} style={styles.previewLarge} resizeMode="contain" />
                  <TouchableOpacity style={styles.trashBtn} onPress={() => setSelectedImage(null)}>
                    <Ionicons name="trash-outline" size={24} color="white" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </LinearGradient>

          {/* GRID */}
          <Text style={styles.gridTitle}>Components</Text>

          <FlatList
            data={filtered}
            numColumns={2}
            keyExtractor={(item) => item.name}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
            renderItem={({ item }) => (
              <Pressable
                style={{ margin: 8 }}
                onPress={() =>
                  router.push(`/staff/component/${encodeURIComponent(item.name)}` as string)
                }
                onPressIn={() => handleDoubleTap(item.name)}
              >
                <View style={[styles.card, { width: cardWidth }]}>
                  <LinearGradient
                    colors={['#9cc7b3', '#577f65']}
                    style={styles.cardGradient}
                  />

                  <TouchableOpacity
                    style={styles.saveIcon}
                    onPress={() => toggleSave(item.name)}
                  >
                    <Ionicons
                      name={
                        savedComponents.includes(item.name)
                          ? 'star'
                          : 'star-outline'
                      }
                      size={20}
                      color="#fff"
                    />
                  </TouchableOpacity>

                  <Image source={item.image} style={styles.cardImage} resizeMode="contain" />
                  <Text style={styles.cardText}>{item.name}</Text>

                  {animatedCard === item.name && (
                    <Animated.View style={[styles.savedBadge, { opacity: fadeAnim }]}>
                      <Text style={styles.savedBadgeText}>Saved!</Text>
                    </Animated.View>
                  )}
                </View>
              </Pressable>
            )}
          />
        </View>
      </PanGestureHandler>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ecece4' },

  topSection: {
    padding: 20,
    paddingTop: 60,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },

  headerTopRight: { alignItems: 'flex-end', marginBottom: 20 },

  welcome: { color: '#9cc7b3', fontSize: 16, fontWeight: '600' },
  staffName: { color: '#fff', fontSize: 26, fontWeight: 'bold' },

  topControls: { gap: 15 },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 30,
    paddingHorizontal: 15,
    height: 50,
  },

  buttonRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 10 },

  actionBtnLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    gap: 10,
  },

  btnText: { fontWeight: '700', color: '#fff', fontSize: 16 },

  uploadPreviewContainer: { alignItems: 'center', marginTop: 15 },
  previewLarge: { width: '100%', height: 250, borderRadius: 20, backgroundColor: '#ecece4' },
  trashBtn: { marginTop: 8, backgroundColor: '#2d4c4e', padding: 10, borderRadius: 20 },

  gridTitle: { fontSize: 22, fontWeight: 'bold', margin: 20, color: '#2C3E3A' },

  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    alignItems: 'center',
    paddingBottom: 12,
    elevation: 6,
  },

  cardGradient: {
    height: 8,
    width: '100%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },

  cardImage: { width: '100%', height: 140 },

  cardText: {
    marginTop: 10,
    fontWeight: '700',
    color: '#122b2f',
    textAlign: 'center',
  },

  saveIcon: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#2d4c4e',
    padding: 6,
    borderRadius: 20,
    zIndex: 10,
  },

  savedBadge: {
    position: 'absolute',
    bottom: 10,
    backgroundColor: '#122b2f',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },

  savedBadgeText: {
    color: '#fff',
    fontWeight: '600',
  },

  overlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 500,
  },
});