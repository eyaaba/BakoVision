import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SIZES } from '../../../constants/theme'; // ← YOUR SHARED THEME

const componentsData: Record<
  string,
  { description: string; tips: string[]; image: any }
> = { 
  Engine: {
    description: 'The engine is the heart of the car, producing power to move the vehicle.',
    tips: [
      'Regularly check oil levels.',
      'Keep the engine clean to prevent overheating.',
      'Schedule routine maintenance.',
    ],
    image: require('../../../assets/images/engine.png'),
  },
  Wheel: {
    description: 'Wheels support the vehicle weight, maintain tire integrity, and ensure smooth road contact for safety and performance.',
    tips: [
      'Check tire pressure monthly (cold tires).',
      'Inspect for cracks, dents, or curb rash.',
      'Tighten lug nuts to manufacturer specs.',
      'Rotate tires every 5,000-7,000 miles.',
      'Balance wheels after tire rotation.',
    ],
    image: require('../../../assets/images/wheel.png'),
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
   Motor: {
     description: 'The motor/engine converts fuel energy into mechanical power to drive the vehicle.',
  tips: [
    'Change oil every 5,000-7,500 miles.',
    'Replace air filter every 15,000 miles.',
    'Check spark plugs every 30,000 miles.',
    'Monitor coolant levels regularly.',
    'Inspect timing belt every 60,000 miles.',
  ],
    image: require('../../../assets/images/motor.png'),
  },
};

export default function ComponentDetails() {
  const router = useRouter();
  const { name, confidence, imageUri } = useLocalSearchParams<{
    name: string;
    confidence?: string;
    imageUri?: string;
  }>();

  const componentName = name ? decodeURIComponent(name as string) : '';
  const component = componentsData[componentName.charAt(0).toUpperCase() + componentName.slice(1)] || componentsData[componentName];  const detectedConfidence = confidence ? parseFloat(confidence as string) : null;
  const uploadedImageUri = imageUri as string;

  if (!component) {
    return (
      <View style={styles.notFound}>
        <Ionicons name="alert-circle-outline" size={54} color={COLORS.olive} />
        <Text style={styles.notFoundTitle}>Component not found</Text>
        <Text style={styles.notFoundText}>
          The selected component does not exist or was removed.
        </Text>
        <TouchableOpacity style={styles.notFoundBtn} onPress={() => router.back()}>
          <Text style={styles.notFoundBtnText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.ivy} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <LinearGradient colors={[COLORS.ivy, COLORS.forest]} style={styles.header}>
          <View style={styles.headerTopRow}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back-outline" size={24} color={COLORS.white} />
            </TouchableOpacity>

            <View style={styles.headerBadge}>
              <Ionicons name="construct-outline" size={14} color={COLORS.sage} />
              <Text style={styles.headerBadgeText}>
                {uploadedImageUri ? 'AI Detection' : 'Component details'}
              </Text>
            </View>
          </View>

          <Text style={styles.headerTitle} numberOfLines={2}>
            {componentName}
          </Text>
          <Text style={styles.headerSubtitle}>
            {uploadedImageUri 
              ? 'AI-detected from your photo with professional maintenance guidance' 
              : 'Quick info, maintenance tips, and essential care guidance'
            }
          </Text>
        </LinearGradient>

        <View style={styles.card}>
          {/*  DETECTED IMAGE (from Home upload) */}
          {uploadedImageUri && (
            <View style={styles.detectedImageWrap}>
              <Image 
                source={{ uri: uploadedImageUri }} 
                style={styles.detectedImage} 
                resizeMode="cover" 
              />
              <View style={styles.detectionBadge}>
                <Ionicons name="camera-outline" size={14} color={COLORS.white} />
                <Text style={styles.detectionBadgeText}>AI Detected</Text>
              </View>
            </View>
          )}

          {/*  CONFIDENCE BAR (when detected from Home) */}
          {detectedConfidence !== null && (
            <View style={styles.confidenceSection}>
              <Text style={styles.confidenceLabel}>Detection Confidence</Text>
              <View style={styles.confidenceBarContainer}>
                <View style={styles.confidenceBarBackground}>
                  <LinearGradient
                    colors={[COLORS.sage, COLORS.olive]}
                    style={[
                      styles.confidenceBarFill,
                      { width: `${detectedConfidence * 100}%` },
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  />
                </View>
                <Text style={styles.confidencePercent}>
                  {(detectedConfidence * 100).toFixed(1)}%
                </Text>
              </View>
            </View>
          )}

          {!uploadedImageUri && (
            <View style={styles.imageWrap}>
              <Image source={component.image} style={styles.image} resizeMode="contain" />
            </View>
          )}

          <View style={styles.infoBlock}>
            <Text style={styles.name}>{componentName}</Text>
            <Text style={styles.description}>{component.description}</Text>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="checkmark-done-outline" size={18} color={COLORS.olive} />
              <Text style={styles.tipsTitle}>Maintenance tips</Text>
            </View>

            <View style={styles.tipsList}>
              {component.tips.map((tip, index) => (
                <View key={index} style={styles.tipRow}>
                  <View style={styles.tipIcon}>
                    <Ionicons name="checkmark" size={14} color={COLORS.white} />
                  </View>
                  <Text style={styles.tipItem}>{tip}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { 
    flex: 1, 
    backgroundColor: COLORS.chalk50 
  },
  content: { 
    paddingBottom: 24 
  },
  header: {
    paddingTop: Platform.OS === 'android' ? 56 : 68,
    paddingHorizontal: 20,
    paddingBottom: 34,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(156,199,179,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(156,199,179,0.16)',
  },
  headerBadgeText: { 
    color: COLORS.sage, 
    fontSize: 12, 
    fontWeight: '700' 
  },
  headerTitle: { 
    color: COLORS.white, 
    fontSize: 28, 
    lineHeight: 34, 
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.72)',
    fontSize: 14,
    lineHeight: 20,
    maxWidth: '92%',
  },
  card: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginTop: -22,
    borderRadius: SIZES.radiusXl,
    padding: 20,
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
  },
  
  detectedImageWrap: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 18,
    position: 'relative',
    height: 220,
  },
  detectedImage: {
    width: '100%',
    height: '100%',
  },
  detectionBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: COLORS.olive,
    borderRadius: 14,
  },
  detectionBadgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  confidenceSection: {
    marginBottom: 20,
  },
  confidenceLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.forest,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
  },
  confidenceBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  confidenceBarBackground: {
    flex: 1,
    height: 12,
    backgroundColor: COLORS.grey,
    borderRadius: 6,
    overflow: 'hidden',
  },
  confidenceBarFill: {
    height: '100%',
    borderRadius: 6,
  },
  confidencePercent: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.olive,
    minWidth: 60,
    textAlign: 'right',
  },

  imageWrap: {
    backgroundColor: COLORS.chalk50,
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { 
    width: '100%', 
    height: 220 
  },
  infoBlock: { 
    marginBottom: 20 
  },
  name: { 
    fontSize: 24, 
    fontWeight: '800', 
    color: COLORS.ivy, 
    marginBottom: 10 
  },
  description: { 
    fontSize: 16, 
    lineHeight: 24, 
    color: COLORS.forest 
  },
  section: { 
    marginTop: 4 
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  tipsTitle: { 
    fontSize: 18, 
    fontWeight: '800', 
    color: COLORS.forest 
  },
  tipsList: { 
    gap: 12 
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: COLORS.chalk50,
    borderWidth: 1,
    borderColor: COLORS.grey,
  },
  tipIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.olive,
    marginTop: 1,
    flexShrink: 0,
  },
  tipItem: { 
    flex: 1, 
    fontSize: 15, 
    lineHeight: 22, 
    color: COLORS.forest 
  },
  
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: COLORS.chalk50,
  },
  notFoundTitle: { 
    marginTop: 16, 
    fontSize: 22, 
    fontWeight: '800', 
    color: COLORS.ivy 
  },
  notFoundText: {
    marginTop: 10,
    fontSize: 15,
    color: COLORS.forest,
    textAlign: 'center',
    lineHeight: 22,
  },
  notFoundBtn: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.ivy,
  },
  notFoundBtnText: { 
    color: COLORS.white, 
    fontSize: 15, 
    fontWeight: '700' 
  },
});