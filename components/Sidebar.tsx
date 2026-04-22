import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react'; 
import { supabase } from '../lib/supabase'; 
import { COLORS } from '../constants/theme'; 
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');
export const drawerWidth = Math.min(width * 0.82, 340);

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

interface SidebarProps {
  slideAnim: Animated.Value;
  staffName: string;
  onLogout: () => void;
  savedComponents: string[];
  onPressSaved: (name: string) => void;
  onPressHistory?: (item: any) => void;

}

export default function Sidebar({
  slideAnim,
  staffName,
  onLogout,
  savedComponents,
  onPressSaved,
}: SidebarProps) {
  const router = useRouter();
const [history, setHistory] = useState<any[]>([]);    
  useEffect(() => {
    fetchStaffHistory();
  }, []);

   const fetchStaffHistory = async () => {
    const { data } = await supabase
      .from('staff_history')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);
    setHistory(data || []);
  };

  const onPressHistory = (item: any) => {
    onPressSaved(item.component_name);
  };
  return (
    <Animated.View style={[styles.drawer, { left: slideAnim }]}>
      <LinearGradient colors={[colors.ivy, colors.forest]} style={styles.drawerContent}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={styles.profileCard}>
            <LinearGradient colors={[colors.sage, colors.olive]} style={styles.avatarWrap}>
              <Ionicons name="person" size={34} color={colors.ivy} />
            </LinearGradient>

            <Text style={styles.drawerName} numberOfLines={1}>
              {staffName}
            </Text>
            <Text style={styles.roleText}>Staff member</Text>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.savedTitle}>Saved</Text>
              <View style={styles.countPill}>
                <Text style={styles.countText}>{savedComponents.length}</Text>
              </View>
            </View>

            <View style={styles.listCard}>
              {savedComponents.length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIcon}>
                    <Ionicons name="bookmark-outline" size={20} color={colors.sage} />
                  </View>
                  <Text style={styles.emptyText}>No saved components yet</Text>
                  <Text style={styles.emptySubText}>Save items here to access them quickly.</Text>
                </View>
              ) : (
                savedComponents.map((name, index) => (
                  <TouchableOpacity
                    key={name}
                    style={[
                      styles.savedItem,
                      index === savedComponents.length - 1 && styles.savedItemLast,
                    ]}
                    onPress={() => onPressSaved(name)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.savedIconWrap}>
                      <Ionicons name="star" size={16} color={colors.white} />
                    </View>

                    <Text style={styles.savedText} numberOfLines={1}>
                      {name}
                    </Text>

                    <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.45)" />
                  </TouchableOpacity>
                ))
              )}
            </View>
          </View>

            <View style={styles.section}>
  <TouchableOpacity
    style={styles.historyButton}
    onPress={() => {
      // Close drawer and navigate
      router.push('/staff/history');
    }}
    activeOpacity={0.85}
  >
    <LinearGradient
      colors={['rgba(156,199,179,0.08)', 'rgba(87,127,101,0.08)']}
      style={styles.historyButtonGradient}
    >
      <View style={styles.historyButtonContent}>
        <View style={styles.historyIconWrap}>
          <Ionicons name="time-outline" size={20} color={colors.olive} />
        </View>
        <View style={styles.historyTextContent}>
          <Text style={styles.historyButtonTitle}>View History</Text>
          <Text style={styles.historyButtonSubtitle}>
            {history.length} detection{history.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.sage} />
      </View>
    </LinearGradient>
  </TouchableOpacity>
</View>


        </ScrollView>

        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout} activeOpacity={0.85}>
          <Ionicons name="log-out-outline" size={20} color={colors.ivy} />
          <Text style={styles.logoutText}>Log Out</Text>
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
    elevation: 12,
    shadowColor: colors.black,
    shadowOpacity: 0.25,
    shadowOffset: { width: 6, height: 0 },
    shadowRadius: 18,
  },
  drawerContent: {
    flex: 1,
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  scrollContent: { paddingBottom: 24 },
  profileCard: {
    borderRadius: 22,
    paddingVertical: 22,
    paddingHorizontal: 18,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 18,
  },
  avatarWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  drawerName: { fontSize: 20, fontWeight: '800', color: colors.white, letterSpacing: 0.2 },
  roleText: { marginTop: 4, fontSize: 13, color: 'rgba(255,255,255,0.65)' },
  section: { marginTop: 4 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  savedTitle: { color: colors.white, fontSize: 17, fontWeight: '700', letterSpacing: 0.2 },
  countPill: {
    minWidth: 30,
    paddingHorizontal: 10,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(156,199,179,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(156,199,179,0.22)',
  },
  countText: { color: colors.sage, fontSize: 12, fontWeight: '700' },
  listCard: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  emptyState: { paddingVertical: 24, paddingHorizontal: 16, alignItems: 'center' },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    backgroundColor: 'rgba(156,199,179,0.12)',
  },
  emptyText: { color: colors.white, fontSize: 15, fontWeight: '600', textAlign: 'center' },
  emptySubText: {
    marginTop: 6,
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  savedItem: {
    minHeight: 54,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  savedItemLast: { borderBottomWidth: 0 },
  savedIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(156,199,179,0.12)',
  },
  savedText: { flex: 1, color: colors.white, fontSize: 15, fontWeight: '500' },
  logoutBtn: {
    marginTop: 'auto',
    backgroundColor: colors.chalk,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
  },
  logoutText: { color: colors.ivy, fontSize: 15, fontWeight: '700', letterSpacing: 0.2 },
 historyTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginBottom: 8,
  },
  historyIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.olive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyContent: { flex: 1 },
  historyName: { 
    color: COLORS.white, 
    fontSize: 15, 
    fontWeight: '600' 
  },
  historyConfidence: { 
    color: COLORS.sage, 
    fontSize: 13, 
    marginTop: 2 
  },
  historyDate: { 
    color: 'rgba(255,255,255,0.6)', 
    fontSize: 13 
  },
historyButton: {
  borderRadius: 18,
  overflow: 'hidden',
  marginTop: 12,
},
historyButtonGradient: {
  borderWidth: 1,
  borderColor: 'rgba(156,199,179,0.12)',
  borderRadius: 18,
},
historyButtonContent: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingVertical: 16,
  paddingHorizontal: 16,
  gap: 12,
},
historyIconWrap: {
  width: 40,
  height: 40,
  borderRadius: 20,
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: 'rgba(156,199,179,0.14)',
},
historyTextContent: {
  flex: 1,
},
historyButtonTitle: {
  fontSize: 15,
  fontWeight: '700',
  color: colors.white,
  marginBottom: 2,
},
historyButtonSubtitle: {
  fontSize: 12,
  fontWeight: '600',
  color: colors.sage,
},
});