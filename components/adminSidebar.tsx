import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';

const { width } = Dimensions.get('window');
const SIDEBAR_WIDTH = width * 0.75;

interface Props {
  isOpen: boolean;
  closeSidebar: () => void;
}

export default function AdminSidebar({ isOpen, closeSidebar }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const translateX = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;

  useEffect(() => {
    Animated.timing(translateX, {
      toValue: isOpen ? 0 : -SIDEBAR_WIDTH,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [isOpen]);

  const menuItems = [
    { name: 'Dashboard', icon: 'grid-outline', route: '/admin/home' },
    { name: 'Users', icon: 'people-outline', route: '/admin/users' },
    { name: 'Activity', icon: 'time-outline', route: '/admin/activity' },
    { name: 'Statistics', icon: 'stats-chart-outline', route: '/admin/statistics' },
  ];

  return (
    <>
      {isOpen && (
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={closeSidebar}
        />
      )}

      <Animated.View
        style={[
          styles.sidebar,
          { transform: [{ translateX }] },
        ]}
      >
        {/* Profile */}
        <View style={styles.profileSection}>
          <Ionicons name="person-circle" size={70} color="#ecece4" />
          <Text style={styles.adminText}>ADMIN</Text>
        </View>

        {/* Menu */}
        <View>
          {menuItems.map((item) => {
            const active = pathname === item.route;

            return (
              <TouchableOpacity
                key={item.name}
                style={[styles.menuItem, active && styles.activeItem]}
                onPress={() => {
                  router.push(item.route as string);
                  closeSidebar();
                }}
              >
                <Ionicons
                  name={item.icon as any}
                  size={22}
                  color={active ? '#122b2f' : '#ecece4'}
                />
                <Text
                  style={[
                    styles.menuText,
                    active && { color: '#122b2f', fontWeight: '600' },
                  ]}
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => router.replace('/')}
        >
          <Ionicons name="log-out-outline" size={22} color="#122b2f" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 5,
  },
  sidebar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: '#122b2f',
    paddingTop: 60,
    paddingHorizontal: 25,
    justifyContent: 'space-between',
    zIndex: 10,
  },
  profileSection: {
    alignItems: 'center',
  },
  adminText: {
    color: '#ecece4',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 15,
    borderRadius: 14,
    marginBottom: 15,
  },
  activeItem: {
    backgroundColor: '#ecece4',
  },
  menuText: {
    color: '#ecece4',
    fontSize: 16,
  },
  logoutButton: {
    backgroundColor: '#ecece4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 15,
    borderRadius: 16,
    marginBottom: 40,
  },
  logoutText: {
    color: '#122b2f',
    fontWeight: 'bold',
    fontSize: 16,
  },
});