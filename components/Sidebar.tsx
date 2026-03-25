import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');
export const drawerWidth = width * 0.7;

interface SidebarProps {
  slideAnim: Animated.Value;
  staffName: string;
  onLogout: () => void;
  savedComponents: string[];
  onPressSaved: (name: string) => void;
}

export default function Sidebar({
  slideAnim,
  staffName,
  onLogout,
  savedComponents,
  onPressSaved,
}: SidebarProps) {
  return (
    <Animated.View style={[styles.drawer, { left: slideAnim }]}>
      <LinearGradient
        colors={['#122b2f', '#2d4c4e']}
        style={styles.drawerContent}
      >
        <View>
          <View style={{ alignItems: 'center', marginTop: 40 }}>
            <Ionicons name="person-circle-outline" size={80} color="#fff" />
            <Text style={styles.drawerName}>{staffName}</Text>
          </View>

          <View style={{ marginTop: 30 }}>
            <Text style={styles.savedTitle}>
              Saved ({savedComponents.length})
            </Text>

            {savedComponents.length === 0 ? (
              <Text style={styles.emptyText}>
                No saved components yet
              </Text>
            ) : (
              savedComponents.map((name) => (
                <TouchableOpacity
                  key={name}
                  style={styles.savedItem}
                  onPress={() => onPressSaved(name)}
                >
                  <Ionicons name="star" size={18} color="#9cc7b3" />
                  <Text style={styles.savedText}>{name}</Text>
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Ionicons name="log-out-outline" size={22} color="#122b2f" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  drawer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: drawerWidth,
    zIndex: 2000,
    elevation: 10,
  },

  drawerContent: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },

  drawerName: {
    marginTop: 10,
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },

  savedTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },

  emptyText: {
    color: '#9cc7b3',
    fontSize: 14,
  },

  savedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },

  savedText: {
    color: '#fff',
    fontSize: 15,
  },

  logoutBtn: {
    backgroundColor: '#ecece4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 12,
    marginBottom: 40,
  },

  logoutText: {
    color: '#122b2f',
    marginLeft: 8,
    fontWeight: '600',
  },
});