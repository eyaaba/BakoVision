import { View, Text, StyleSheet, FlatList, Image, Dimensions, Animated, Platform,   TouchableOpacity,
 } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');
const HEADER_MAX_HEIGHT = 200;
const HEADER_MIN_HEIGHT = 90;
const HEADER_SCROLL_DISTANCE = HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT;

const colors = {
  ivy: '#122b2f',
  forest: '#2d4c4e',
  sage: '#9cc7b3',
  white: '#ffffff',
  chalk50: '#f5f8f1',
};

export default function ComponentDetails() {
  const { component, data } = useLocalSearchParams();
  const parsedData = JSON.parse(data as string);
    const router = useRouter();
  
  const scrollY = new Animated.Value(0);

  const getConfidenceLabel = (confidence: number) => {
    if (confidence > 0.8) return 'High';
    if (confidence > 0.5) return 'Medium';
    return 'Low';
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence > 0.8) return '#4CAF50';
    if (confidence > 0.5) return '#FFC107';
    return '#F44336';
  };

  const formatTimeAgo = (dateString: string) => {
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
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const headerHeight = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE],
    outputRange: [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
    extrapolate: 'clamp',
  });

  const subtitleOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
    outputRange: [1, 0.5, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <Animated.View style={[styles.header, { height: headerHeight }]}>
        <LinearGradient
          colors={[colors.ivy, colors.forest]}
          style={styles.headerGradient}
        >
         <View style={styles.headerTop}>
  <TouchableOpacity 
    style={styles.backBtn} 
    onPress={() => router.push('/admin/home')}
  >
    <Ionicons name="arrow-back" size={24} color={colors.white} />
  </TouchableOpacity>
</View>

          <Text style={styles.headerTitle}>Component Details</Text>
          <Animated.Text style={[styles.headerSubtitle, { opacity: subtitleOpacity }]}>
            {component}
          </Animated.Text>
        </LinearGradient>
      </Animated.View>

      {/* Content */}
      <Animated.FlatList
        contentContainerStyle={{ paddingTop: HEADER_MAX_HEIGHT + 16, paddingBottom: 40 }}
        data={parsedData}
        keyExtractor={(item) => item.id}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        renderItem={({ item }) => {
          const confidenceColor = getConfidenceColor(item.confidence);
          return (
            <View style={styles.card}>
              <Image source={{ uri: item.image_uri }} style={styles.image} />
              <View style={styles.info}>
                <Text style={styles.email}>{item.user_email}</Text>
                <Text style={styles.date}>
                  {formatTimeAgo(item.created_at)} • {new Date(item.created_at).toLocaleString()}
                </Text>
                {item.device && (
                  <Text style={styles.device}>
                    <Ionicons name="phone-portrait-outline" size={14} /> Uploaded via {item.device}
                  </Text>
                )}
                {item.location && (
                  <Text style={styles.device}>
                    <Ionicons name="location-outline" size={14} /> {item.location}
                  </Text>
                )}
                <View style={[styles.confidenceBadge, { backgroundColor: confidenceColor + '20' }]}>
                  <View style={[styles.confidenceDot, { backgroundColor: confidenceColor }]} />
                  <Text style={[styles.confidenceText, { color: confidenceColor }]}>
                    {getConfidenceLabel(item.confidence)} ({(item.confidence * 100).toFixed(1)}%)
                  </Text>
                </View>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.chalk50 },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    elevation: 4,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  headerGradient: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? 54 : 62,
    paddingBottom: 28,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginBottom: 12,
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#7CFF9B',
    marginRight: 8,
  },
  headerBadgeText: { color: colors.white, fontWeight: '600' },
  headerTitle: {
    color: colors.white,
    fontSize: 30,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.85)',
    marginTop: 6,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 14,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  image: { width: width - 32, height: 180 },
  info: { padding: 12 },
  email: { fontWeight: '600', fontSize: 14, color: colors.ivy },
  date: { color: '#777', fontSize: 12, marginTop: 4 },
  device: { fontSize: 12, color: '#555', marginTop: 2, flexDirection: 'row', alignItems: 'center' },
  confidenceBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 6, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 12, alignSelf: 'flex-start' },
  confidenceDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  confidenceText: { fontWeight: '600', fontSize: 12 },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
});