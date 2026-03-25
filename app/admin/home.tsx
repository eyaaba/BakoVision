import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import AdminSidebar from '../../components/adminSidebar';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function AdminHome() {
  const [isOpen, setIsOpen] = useState(false);

  // Static demo data
  const totalUsers = 50;
  const activeUsers = 38;
  const admins = 5;

  const activePercent = (activeUsers / totalUsers) * 100;
  const adminPercent = (admins / totalUsers) * 100;
  const engagement = 72;

  return (
    <View style={styles.screen}>
      <AdminSidebar isOpen={isOpen} closeSidebar={() => setIsOpen(false)} />

      {/* GREEN HEADER */}
      <View style={styles.greenHeader}>
        <TouchableOpacity onPress={() => setIsOpen(true)}>
          <Ionicons name="menu" size={28} color="#fff" />
        </TouchableOpacity>

        <View>
          <Text style={styles.welcomeWhite}>Welcome, ADMIN 👋</Text>
          <Text style={styles.subtitleWhite}>System running smoothly</Text>
        </View>
      </View>

      {/* MAIN CONTAINER */}
      <View style={styles.mainContainer}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* STATISTICS SECTION */}
          <Text style={styles.sectionTitle}>System Overview</Text>

          <View style={styles.statsWrapper}>
            <View style={styles.statsRow}>
              <ProgressCircle
                percent={activePercent}
                color="#2e7d32"
                label="Active Users"
              />
              <ProgressCircle
                percent={adminPercent}
                color="#1565c0"
                label="Admin Ratio"
              />
              <ProgressCircle
                percent={engagement}
                color="#ef6c00"
                label="Engagement"
              />
            </View>
          </View>

          {/* ACTIVITY CARD */}
          <View style={styles.activityCard}>
            <Text style={styles.activityTitle}>Recent Activity</Text>

            <Text style={styles.activityItem}>
              • Ahmed viewed Engine component
            </Text>
            <Text style={styles.activityItem}>• Sara saved Battery</Text>
            <Text style={styles.activityItem}>• Admin created new user</Text>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

// ✅ Progress Circle Component
function ProgressCircle({ percent, color, label }: any) {
  const radius = 45;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const progress = circumference - (percent / 100) * circumference;

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={100} height={100}>
        <Circle
          stroke="#d3d3d3"
          cx={50}
          cy={50}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          stroke={color}
          cx={50}
          cy={50}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={progress}
          strokeLinecap="round"
        />
      </Svg>
      <Text style={{ marginTop: 8, fontWeight: 'bold', color: '#122b2f' }}>
        {label}
      </Text>
      <Text style={{ color: '#122b2f' }}>{percent.toFixed(0)}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#122b2f',
  },

  greenHeader: {
    paddingTop: 60,
    paddingHorizontal: 25,
    paddingBottom: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    backgroundColor: '#1f4d4f',
  },

  welcomeWhite: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },

  subtitleWhite: {
    fontSize: 13,
    color: '#d7f2ec',
  },

  mainContainer: {
    flex: 1,
    backgroundColor: '#ecece4',
    borderTopLeftRadius: 35,
    borderTopRightRadius: 35,
    padding: 25,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
    color: '#122b2f',
  },

  statsWrapper: {
    backgroundColor: '#e6f4f1',
    padding: 20,
    borderRadius: 25,
    marginBottom: 30,
  },

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  activityCard: {
    backgroundColor: '#f5f5ef',
    padding: 20,
    borderRadius: 25,
    elevation: 3,
  },

  activityTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#122b2f',
  },

  activityItem: {
    marginBottom: 8,
    color: '#2C3E3A',
  },
});