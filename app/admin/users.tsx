import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import AdminSidebar from '../../components/adminSidebar';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

interface User {
  id: string;
  email: string;
  role?: string;
  email_confirmed_at?: string;
  created_at: string;
}

export default function Users() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('https://vnjhgpqzhkbhdsntsqwu.supabase.co/functions/v1/list_users', {
       headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ! }
      });
      const data = await res.json();
      setUsers(data.users || data); // adjust based on edge function return
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter((user) =>
    user.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#ecece4' }}>
      <AdminSidebar />

      <ScrollView style={styles.content}>
        <Text style={styles.title}>Users</Text>

        {/* Search Box */}
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={20} color="#2e7d32" />
          <TextInput
            placeholder="Search users..."
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholderTextColor="#577f65"
          />
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#2e7d32" style={{ marginTop: 50 }} />
        ) : filteredUsers.length === 0 ? (
          <Text style={{ textAlign: 'center', marginTop: 50, color: '#122b2f' }}>
            No users found.
          </Text>
        ) : (
          <FlatList
            data={filteredUsers}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 30 }}
            renderItem={({ item }) => (
              <View style={styles.userCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.email}>{item.email}</Text>
                  <Text style={styles.role}>Role: {item.role || 'user'}</Text>
                  <Text style={styles.status}>
                    {item.email_confirmed_at ? 'Verified' : 'Not verified'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => alert(`Edit ${item.email}`)}
                >
                  <Ionicons name="pencil-outline" size={20} color="#fff" />
                </TouchableOpacity>
              </View>
            )}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: 25,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#122b2f',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e6f4f1',
    paddingHorizontal: 15,
    borderRadius: 25,
    height: 45,
    marginBottom: 20,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#122b2f',
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#d4edda', // green-tinted card
    padding: 20,
    marginBottom: 12,
    borderRadius: 15,
    elevation: 3,
    borderLeftWidth: 5,
    borderLeftColor: '#2e7d32', // dark green accent
  },
  email: { fontSize: 16, fontWeight: '600', color: '#122b2f' },
  role: { fontSize: 14, color: '#2C3E3A', marginTop: 2 },
  status: { fontSize: 14, color: '#2C3E3A', marginTop: 2 },
  actionBtn: {
    backgroundColor: '#2e7d32',
    padding: 10,
    borderRadius: 10,
  },
});