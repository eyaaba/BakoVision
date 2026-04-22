import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AdminSidebar from '../../components/adminSidebar';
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
  red: '#ef4444',
};

interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_active: string;
  detection_count?: number;
}

export default function UsersScreen() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'detections'>('date');
  
  // Add User Modal
  const [addUserModalVisible, setAddUserModalVisible] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [addingUser, setAddingUser] = useState(false);
  const BACKEND_URL = "http://0.0.0.0:8000";
  const scrollY = useState(new Animated.Value(0))[0];
  const HEADER_HEIGHT = 420;

  const headerTranslate = scrollY.interpolate({
    inputRange: [0, HEADER_HEIGHT],
    outputRange: [0, -HEADER_HEIGHT],
    extrapolate: 'clamp',
  });

  useEffect(() => {
    checkAdminAccess();
    fetchUsers();
  }, []);

  useEffect(() => {
    applyFiltersAndSort();
  }, [users, searchQuery, filterType, sortBy]);

  const checkAdminAccess = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.replace('/');
      return;
    }

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      router.replace('/staff/home');
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      // Fetch all user profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      // Fetch detection counts for each user
      const usersWithCounts = await Promise.all(
        (profiles || []).map(async (profile) => {
          const { count } = await supabase
            .from('staff_history')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', profile.id);

          return {
            ...profile,
            detection_count: count || 0,
          };
        })
      );

      setUsers(usersWithCounts);
    } catch (error) {
      console.error('Error fetching users:', error);
      Alert.alert('Error', 'Failed to load users');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const applyFiltersAndSort = () => {
    let filtered = [...users];

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(
        (user) =>
          user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.full_name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply status filter
    if (filterType !== 'all') {
      filtered = filtered.filter((user) =>
        filterType === 'active' ? user.is_active : !user.is_active
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.full_name.localeCompare(b.full_name);
        case 'detections':
          return (b.detection_count || 0) - (a.detection_count || 0);
        case 'date':
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });

    setFilteredUsers(filtered);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchUsers();
  };

  const handleAddUser = async () => {
  try {
    setAddingUser(true);

    const response = await fetch(`${BACKEND_URL}/admin/add-user`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: newUserEmail,
        password: newUserPassword,
        full_name: newUserName,
        role: "staff",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Failed to add user");
    }

    alert("✅ User added successfully");

    setAddUserModalVisible(false);
    setNewUserEmail("");
    setNewUserName("");
    setNewUserPassword("");

    await fetchUsers(); 

  } catch (error: any) {
    alert("❌ " + error.message);
  } finally {
    setAddingUser(false);
  }
};

   


  const handleToggleUserStatus = async (userId: string, currentStatus: boolean) => {
  try {
    const endpoint = currentStatus
      ? `/admin/deactivate-user/${userId}`
      : `/admin/reactivate-user/${userId}`;

    const response = await fetch(`${BACKEND_URL}${endpoint}`, {
      method: "PATCH",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Error");
    }

    Alert.alert(
      "Success",
      currentStatus ? "User deactivated" : "User reactivated"
    );

    fetchUsers(); 

  } catch (error: any) {
    Alert.alert("Error", error.message);
  }
};

  const handleDeactivateUser = async (userId: string) => {
  try {
    const response = await fetch(
      `${BACKEND_URL}/admin/deactivate-user/${userId}`,
      { method: "PATCH" }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Error");
    }

    alert("🚫 User deactivated");

  } catch (error: any) {
    alert("❌ " + error.message);
  }
};

const handleReactivateUser = async (userId: string) => {
  try {
    const response = await fetch(
      `${BACKEND_URL}/admin/reactivate-user/${userId}`,
      { method: "PATCH" }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Error");
    }

    alert("✅ User reactivated");

  } catch (error: any) {
    alert("❌ " + error.message);
  }
};
 
  const handleViewUserDetails = (userId: string) => {
    router.push(`/admin/user-details/${userId}`);
  }; 
  

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTimeAgo = (dateString: string) => {
    if (!dateString) return 'Never';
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
    return formatDate(dateString);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.olive} />
        <Text style={styles.loadingText}>Loading users...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AdminSidebar isOpen={sidebarOpen} closeSidebar={() => setSidebarOpen(false)} />

<Animated.View
  style={{
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    transform: [{ translateY: headerTranslate }],
  }}
>
        <LinearGradient colors={[colors.ivy, colors.forest]} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.menuBtn} onPress={() => setSidebarOpen(true)}>
            <Ionicons name="menu" size={24} color={colors.white} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.addBtn} onPress={() => setAddUserModalVisible(true)}>
            <Ionicons name="person-add" size={20} color={colors.white} />
          </TouchableOpacity>
        </View>

        <Text style={styles.headerTitle}>Users</Text>
        <Text style={styles.headerSubtitle}>
          Manage staff members and permissions
        </Text>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={colors.sage} style={styles.searchIcon} />
          <TextInput
            placeholder="Search by name or email..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
            placeholderTextColor={colors.sage}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={colors.sage} />
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>

      {/* Filters & Sort */}
      <View style={styles.controlsSection}>
        {/* Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterTabs}>
          <TouchableOpacity
            style={[styles.filterTab, filterType === 'all' && styles.filterTabActive]}
            onPress={() => setFilterType('all')}
          >
            <Text style={[styles.filterTabText, filterType === 'all' && styles.filterTabTextActive]}>
              All ({users.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterTab, filterType === 'active' && styles.filterTabActive]}
            onPress={() => setFilterType('active')}
          >
            <Text style={[styles.filterTabText, filterType === 'active' && styles.filterTabTextActive]}>
              Active ({users.filter((u) => u.is_active).length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterTab, filterType === 'inactive' && styles.filterTabActive]}
            onPress={() => setFilterType('inactive')}
          >
            <Text style={[styles.filterTabText, filterType === 'inactive' && styles.filterTabTextActive]}>
              Inactive ({users.filter((u) => !u.is_active).length})
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Sort Options */}
        <View style={styles.sortContainer}>
          <Text style={styles.sortLabel}>Sort:</Text>
          <TouchableOpacity
            style={[styles.sortBtn, sortBy === 'date' && styles.sortBtnActive]}
            onPress={() => setSortBy('date')}
          >
            <Ionicons
              name="calendar-outline"
              size={16}
              color={sortBy === 'date' ? colors.white : colors.forest}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sortBtn, sortBy === 'name' && styles.sortBtnActive]}
            onPress={() => setSortBy('name')}
          >
            <Ionicons
              name="text-outline"
              size={16}
              color={sortBy === 'name' ? colors.white : colors.forest}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sortBtn, sortBy === 'detections' && styles.sortBtnActive]}
            onPress={() => setSortBy('detections')}
          >
            <Ionicons
              name="stats-chart-outline"
              size={16}
              color={sortBy === 'detections' ? colors.white : colors.forest}
            />
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>

      {/* Users List */}
      <Animated.ScrollView
  style={styles.scrollView}
  showsVerticalScrollIndicator={false}
  refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
  contentContainerStyle={[
    styles.scrollContent,
    { paddingTop: HEADER_HEIGHT } // 🔥 THIS FIXES EVERYTHING
  ]}
  onScroll={Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: true }
  )}
  scrollEventThrottle={16}
>
        {filteredUsers.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={64} color={colors.sage} />
            <Text style={styles.emptyTitle}>No users found</Text>
            <Text style={styles.emptyText}>
              {searchQuery
                ? 'Try adjusting your search criteria'
                : 'Add your first staff member to get started'}
            </Text>
          </View>
        ) : (
          filteredUsers.map((user, index) => (
            <View key={user.id} style={styles.userCard}>
              <TouchableOpacity
                style={styles.userCardContent}
                onPress={() => handleViewUserDetails(user.id)}
                activeOpacity={0.7}
              >
                {/* User Avatar */}
                <LinearGradient
                  colors={user.is_active ? [colors.sage, colors.olive] : [colors.stone, colors.grey]}
                  style={styles.userAvatar}
                >
                  <Ionicons
                    name={user.role === 'admin' ? 'shield-checkmark' : 'person'}
                    size={28}
                    color={colors.white}
                  />
                </LinearGradient>

                {/* User Info */}
                <View style={styles.userInfo}>
                  <View style={styles.userNameRow}>
                    <Text style={styles.userName} numberOfLines={1}>
                      {user.full_name}
                    </Text>
                    {user.role === 'admin' && (
                      <View style={styles.adminBadge}>
                        <Text style={styles.adminBadgeText}>Admin</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.userEmail} numberOfLines={1}>
                    {user.email}
                  </Text>

                  <View style={styles.userMetaRow}>
                    <View style={styles.userMetaItem}>
                      <Ionicons name="calendar-outline" size={12} color={colors.sage} />
                      <Text style={styles.userMetaText}>
                        Joined {formatDate(user.created_at)}
                      </Text>
                    </View>

                    <View style={styles.userMetaItem}>
                      <Ionicons name="camera-outline" size={12} color={colors.sage} />
                      <Text style={styles.userMetaText}>
                        {user.detection_count} detections
                      </Text>
                    </View>
                  </View>

                  {user.last_active && (
                    <Text style={styles.lastActive}>
                      Last active {formatTimeAgo(user.last_active)}
                    </Text>
                  )}
                </View>

                {/* Status Indicator */}
                <View style={styles.userActions}>
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: user.is_active ? '#4ade80' : colors.stone },
                    ]}
                  />
                </View>
              </TouchableOpacity>

              {/* Action Buttons */}
              {user.role !== 'admin' && (
                <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.actionBtnToggle]}
                      onPress={() => handleToggleUserStatus(user.id, user.is_active)}
                    >
                      <Ionicons
                        name={user.is_active ? 'pause-circle-outline' : 'play-circle-outline'}
                        size={18}
                        color={user.is_active ? colors.forest : colors.olive}
                      />
                      <Text style={styles.actionBtnText}>
                        {user.is_active ? 'Deactivate' : 'Activate'}
                      </Text>
                    </TouchableOpacity>
                  </View>
              )}
            </View>
          ))
        )}

        <View style={{ height: 40 }} />
      </Animated.ScrollView>

      {/* Add User Modal */}
      <Modal
        visible={addUserModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setAddUserModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Staff Member</Text>
              <TouchableOpacity onPress={() => setAddUserModalVisible(false)}>
                <Ionicons name="close" size={28} color={colors.ivy} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Full Name</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="person-outline" size={20} color={colors.sage} />
                  <TextInput
                    style={styles.input}
                    placeholder="John Doe"
                    value={newUserName}
                    onChangeText={setNewUserName}
                    placeholderTextColor={colors.sage}
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Email Address</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="mail-outline" size={20} color={colors.sage} />
                  <TextInput
                    style={styles.input}
                    placeholder="john@example.com"
                    value={newUserEmail}
                    onChangeText={setNewUserEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholderTextColor={colors.sage}
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Password</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="lock-closed-outline" size={20} color={colors.sage} />
                  <TextInput
                    style={styles.input}
                    placeholder="Minimum 6 characters"
                    value={newUserPassword}
                    onChangeText={setNewUserPassword}
                    secureTextEntry
                    placeholderTextColor={colors.sage}
                  />
                </View>
              </View>

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleAddUser}
                disabled={addingUser}
              >
                <LinearGradient
                  colors={[colors.olive, colors.forest]}
                  style={styles.submitBtnGradient}
                >
                  {addingUser ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <>
                      <Ionicons name="person-add" size={20} color={colors.white} />
                      <Text style={styles.submitBtnText}>Add User</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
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
    paddingBottom: 24,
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
  addBtn: {
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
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
    marginBottom: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: colors.white,
    fontSize: 15,
    fontWeight: '500',
  },
  controlsSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.grey,
  },
  filterTabs: {
    marginBottom: 12,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 8,
    backgroundColor: colors.chalk50,
    borderWidth: 1,
    borderColor: colors.grey,
  },
  filterTabActive: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.forest,
  },
  filterTabTextActive: {
    color: colors.white,
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sortLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.forest,
  },
  sortBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.chalk50,
    borderWidth: 1,
    borderColor: colors.grey,
  },
  sortBtnActive: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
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
    lineHeight: 20,
  },
  userCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.grey,
    elevation: 2,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  userCardContent: {
    flexDirection: 'row',
    padding: 16,
    gap: 14,
  },
  userAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfo: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  userName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ivy,
    flex: 1,
  },
  adminBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: colors.blue,
  },
  adminBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.white,
  },
  userEmail: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.forest,
    marginBottom: 8,
  },
  userMetaRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 4,
  },
  userMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  userMetaText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.sage,
  },
  lastActive: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.sage,
    marginTop: 4,
  },
  userActions: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  actionButtons: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.grey,
    gap: 1,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  actionBtnToggle: {
    backgroundColor: colors.chalk50,
  },
  actionBtnDelete: {
    backgroundColor: colors.white,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.forest,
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
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.ivy,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.forest,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.chalk50,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.grey,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: colors.ivy,
  },
  submitBtn: {
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 8,
  },
  submitBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  submitBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.white,
  },
});