import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const componentsData: Record<
  string,
  { description: string; tips: string[]; image: any }
> = {
  Engine: {
    description:
      'The engine is the heart of the car, producing power to move the vehicle.',
    tips: [
      'Regularly check oil levels.',
      'Keep the engine clean to prevent overheating.',
      'Schedule routine maintenance.',
    ],
    image: require('../../../assets/images/engine.png'),
  },
  Battery: {
    description: 'The battery powers all electrical components of the car.',
    tips: [
      'Check voltage regularly.',
      'Keep terminals clean.',
      'Replace every 3-5 years or as needed.',
    ],
    image: require('../../../assets/images/battery.png'),
  },
  'Exhaust System': {
    description: 'Removes engine gases and reduces noise and emissions.',
    tips: ['Inspect for leaks.', 'Replace rusted parts.', 'Use recommended fuel.'],
    image: require('../../../assets/images/exhaust_system.png'),
  },
  Radiator: {
    description: 'Cools the engine by dissipating heat from coolant.',
    tips: ['Check coolant level.', 'Flush periodically.', 'Inspect hoses and clamps.'],
    image: require('../../../assets/images/radiator.png'),
  },
  Suspension: {
    description: 'Provides comfort and stability by absorbing shocks.',
    tips: ['Check shocks and struts.', 'Inspect bushings.', 'Align wheels regularly.'],
    image: require('../../../assets/images/suspension.png'),
  },
  Transmission: {
    description: 'Transfers power from engine to wheels.',
    tips: ['Check fluid level.', 'Avoid harsh shifts.', 'Follow maintenance schedule.'],
    image: require('../../../assets/images/transmission.png'),
  },
};

export default function ComponentDetails() {
  const router = useRouter();
  const { name } = useLocalSearchParams<{ name: string }>();
  const componentName = name ? decodeURIComponent(name) : '';
  const component = componentsData[componentName];

  if (!component) return <Text>Component not found</Text>;

  return (
    <ScrollView style={styles.container}>
      {/* Gradient Header */}
      <LinearGradient colors={['#122b2f', '#2d4c4e']} style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back-outline" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{componentName.toUpperCase()}</Text>
      </LinearGradient>

      {/* Floating Card */}
      <View style={styles.card}>
        <Image source={component.image} style={styles.image} resizeMode="contain" />
        <Text style={styles.name}>{componentName}</Text>
        <Text style={styles.description}>{component.description}</Text>

        <Text style={styles.tipsTitle}>Tips:</Text>
        {component.tips.map((tip, index) => (
          <View key={index} style={styles.tipRow}>
            <Ionicons name="checkmark-circle-outline" size={18} color="#577f65" />
            <Text style={styles.tipItem}>{tip}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ecece4' },
  header: {
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  backBtn: {
    position: 'absolute',
    top: 60,
    left: 20,
    backgroundColor: '#2d4c4e',
    padding: 8,
    borderRadius: 25,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: -60,
    borderRadius: 20,
    padding: 20,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
  },
  image: { width: '100%', height: 220, borderRadius: 20, marginBottom: 15 },
  name: { fontSize: 24, fontWeight: 'bold', color: '#122b2f', marginBottom: 10 },
  description: { fontSize: 16, color: '#2C3E3A', marginBottom: 15 },
  tipsTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 8, color: '#2C3E3A' },
  tipRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  tipItem: { fontSize: 16, color: '#2C3E3A', marginLeft: 6 },
});