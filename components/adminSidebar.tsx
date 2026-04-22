import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../lib/supabase';

const { width, height } = Dimensions.get('window');
const SIDEBAR_WIDTH = Math.min(width * 0.82, 340);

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
  purple: '#7a5ca8',
  orange: '#c99122',
  green: '#69e092',

};

interface Props {
  isOpen: boolean;
  closeSidebar: () => void;
}

export default function AdminSidebar({ isOpen, closeSidebar }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const translateX = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  const [adminEmail, setAdminEmail] = useState('ADMIN');

  useEffect(() => {
    fetchAdminInfo();
  }, []);

  useEffect(() => {
    if (isOpen) {
      Animated.parallel([
        Animated.spring(translateX, {
          toValue: 0,
          friction: 8,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: -SIDEBAR_WIDTH,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.95,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isOpen]);

  const fetchAdminInfo = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user?.email) {
      setAdminEmail(user.email.split('@')[0].toUpperCase());
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace('/');
  };

  const menuItems = [
    {
      name: 'Dashboard',
      icon: 'grid',
      route: '/admin/home',
      color: colors.sage,
      bgColor: 'rgba(156,199,179,0.12)',
    },
    {
      name: 'Users',
      icon: 'people',
      route: '/admin/users',
      color: colors.blue,
      bgColor: 'rgba(42,95,171,0.12)',
    },
    {
      name: 'Activity',
      icon: 'pulse',
      route: '/admin/activity',
      color: colors.olive,
      bgColor: 'rgba(87,127,101,0.12)',
    },
    {
      name: 'Statistics',
      icon: 'stats-chart',
      route: '/admin/statistics',
      color: colors.forest,
      bgColor: 'rgba(210, 211, 232, 0.69)',
    },
      { name: 'Notifications', icon: 'notifications', route: '/admin/notifications', color: colors.purple, bgColor: 'rgba(168,85,247,0.12)' }, 
      { name: 'Quality Control', icon: 'checkmark-done', route: '/admin/quality-control', color: colors.green, bgColor: 'rgba(34,197,94,0.12)' }, 
  { name: 'Image Gallery', icon: 'images', route: '/admin/image-gallery', color: colors.orange, bgColor: 'rgba(249,115,22,0.12)' }, 

  ];

  const handleNavigation = (route: string) => {
    closeSidebar();
    setTimeout(() => {
      router.push(route as any);
    }, 300);
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <Animated.View
          style={[
            styles.overlay,
            {
              opacity: overlayOpacity,
            },
          ]}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closeSidebar}
          />
        </Animated.View>
      )}

      {/* Sidebar */}
      <Animated.View
        style={[
          styles.sidebar,
          {
            transform: [{ translateX }, { scale: scaleAnim }],
          },
        ]}
      >
        <LinearGradient
          colors={[colors.ivy, colors.forest, colors.forest]}
          style={styles.sidebarGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {/* Decorative Elements */}
          <View style={styles.decorativeCircle1} />
          <View style={styles.decorativeCircle2} />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Profile Section */}
            <View style={styles.profileSection}>
              <LinearGradient
                colors={[colors.sage, colors.olive]}
                style={styles.avatarGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Ionicons name="shield-checkmark" size={42} color={colors.ivy} />
              </LinearGradient>

              <View style={styles.adminInfo}>
                <Text style={styles.adminLabel}>ADMINISTRATOR</Text>
                <Text style={styles.adminName} numberOfLines={1}>
                  {adminEmail}
                </Text>
              </View>

             
            </View>

            {/* Menu Items */}
            <View style={styles.menuSection}>
              <Text style={styles.menuSectionTitle}>NAVIGATION</Text>

              <View style={styles.menuList}>
                {menuItems.map((item, index) => {
                  const active = pathname === item.route;

                  return (
                    <TouchableOpacity
                      key={item.name}
                      style={[styles.menuItem, active && styles.activeMenuItem]}
                      onPress={() => handleNavigation(item.route)}
                      activeOpacity={0.8}
                    >
                      {active && (
                        <LinearGradient
                          colors={['rgba(156,199,179,0.15)', 'rgba(156,199,179,0.08)']}
                          style={styles.activeMenuGradient}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                        />
                      )}

                      <View style={styles.menuItemContent}>
                        <View
                          style={[
                            styles.menuIconWrap,
                            active && styles.activeMenuIconWrap,
                            { backgroundColor: active ? item.color : item.bgColor },
                          ]}
                        >
                          <Ionicons
                            name={item.icon as any}
                            size={20}
                            color={active ? colors.white : item.color}
                          />
                        </View>

                        <Text style={[styles.menuText, active && styles.activeMenuText]}>
                          {item.name}
                        </Text>

                        {active && (
                          <View style={styles.activeIndicator}>
                            <Ionicons name="chevron-forward" size={18} color={colors.sage} />
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Quick Stats */}
            <View style={styles.statsSection}>
              <View style={styles.statCard}>
                <LinearGradient
                  colors={['rgba(156,199,179,0.08)', 'rgba(87,127,101,0.08)']}
                  style={styles.statCardGradient}
                >
                  <View style={styles.statIconWrap}>
                    <Ionicons name="time-outline" size={18} color={colors.sage} />
                  </View>
                  <View style={styles.statInfo}>
                    <Text style={styles.statLabel}>Session</Text>
                    <Text style={styles.statValue}>Active</Text>
                  </View>
                </LinearGradient>
              </View>

              <View style={styles.statCard}>
                <LinearGradient
                  colors={['rgba(156,199,179,0.08)', 'rgba(87,127,101,0.08)']}
                  style={styles.statCardGradient}
                >
                  <View style={styles.statIconWrap}>
                    <Ionicons name="settings-outline" size={18} color={colors.sage} />
                  </View>
                  <View style={styles.statInfo}>
                    <Text style={styles.statLabel}>Access</Text>
                    <Text style={styles.statValue}>Full</Text>
                  </View>
                </LinearGradient>
              </View>
            </View>
          </ScrollView>

          {/* Logout Button */}
          <View style={styles.bottomSection}>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={[colors.chalk, colors.white]}
                style={styles.logoutGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={styles.logoutIconWrap}>
                  <Ionicons name="log-out-outline" size={20} color={colors.ivy} />
                </View>
                <Text style={styles.logoutText}>Log Out</Text>
              </LinearGradient>
            </TouchableOpacity>

          </View>
        </LinearGradient>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    zIndex: 999,
  },
  sidebar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
    zIndex: 1000,
    elevation: 20,
    shadowColor: colors.black,
    shadowOffset: { width: 8, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  sidebarGradient: {
    flex: 1,
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
    position: 'relative',
    overflow: 'hidden',
  },
  decorativeCircle1: {
    position: 'absolute',
    top: -890,
    right: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(153, 20, 82, 0.06)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: -40,
    left: -70,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(87,127,101,0.05)',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },

  // Profile Section
  profileSection: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 24,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  avatarGradient: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    elevation: 6,
    shadowColor: colors.sage,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  adminInfo: {
    alignItems: 'center',
    marginBottom: 12,
  },
  adminLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.sage,
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  adminName: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: 0.3,
  },
 
  // Menu Section
  menuSection: {
    marginBottom: 24,
  },
  menuSectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 1.5,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  menuList: {
    gap: 8,
  },
  menuItem: {
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  activeMenuItem: {
    elevation: 2,
    shadowColor: colors.sage,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  activeMenuGradient: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 18,
  },
  menuItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 14,
  },
  menuIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeMenuIconWrap: {
    elevation: 4,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  menuText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
  },
  activeMenuText: {
    color: colors.white,
    fontWeight: '700',
  },
  activeIndicator: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(156,199,179,0.12)',
  },

  // Stats Section
  statsSection: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  statCardGradient: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(156,199,179,0.12)',
  },
  statInfo: {
    flex: 1,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },

  // Bottom Section
  bottomSection: {
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 32 : 20,
    gap: 12,
  },
  logoutButton: {
    borderRadius: 18,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  logoutGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 10,
  },
  logoutIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(18,43,47,0.08)',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ivy,
    letterSpacing: 0.3,
  },

});