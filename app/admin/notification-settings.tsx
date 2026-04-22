import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Switch,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabase';
import Slider from '@react-native-community/slider';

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
  purple: '#a855f7',
  orange: '#d9822b',
  red: '#b84a4a',
};

interface NotificationSettings {
  enable_low_confidence_alerts: boolean;
  enable_new_user_alerts: boolean;
  enable_unusual_activity_alerts: boolean;
  enable_system_alerts: boolean;
  enable_milestone_alerts: boolean;
  enable_daily_digest: boolean;
  enable_weekly_digest: boolean;
  low_confidence_threshold: number;
  unusual_activity_threshold: number;
  in_app_notifications: boolean;
  email_notifications: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
}

const DEFAULT_SETTINGS: NotificationSettings = {
  enable_low_confidence_alerts: true,
  enable_new_user_alerts: true,
  enable_unusual_activity_alerts: true,
  enable_system_alerts: true,
  enable_milestone_alerts: true,
  enable_daily_digest: true,
  enable_weekly_digest: true,
  low_confidence_threshold: 0.5,
  unusual_activity_threshold: 10,
  in_app_notifications: true,
  email_notifications: false,
  quiet_hours_enabled: false,
  quiet_hours_start: '22:00',
  quiet_hours_end: '08:00',
};

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_SETTINGS);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace('/');
        return;
      }

      const { data, error } = await supabase
        .from('notification_settings')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle(); // Use maybeSingle instead of single to avoid error if no row exists

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching settings:', error);
      }

      if (data) {
        setSettings(data as NotificationSettings);
      }
      // If no data, we keep the default settings
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert('Error', 'You must be logged in to save settings');
        return;
      }

      // Use upsert to handle both insert and update
      const { error } = await supabase
        .from('notification_settings')
        .upsert(
          {
            user_id: user.id,
            ...settings,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: 'user_id',
          }
        );

      if (error) throw error;

      setHasChanges(false);
      Alert.alert('Success', 'Settings saved successfully');
    } catch (error: any) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', error.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = <K extends keyof NotificationSettings>(
    key: K,
    value: NotificationSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.olive} />
        <Text style={styles.loadingText}>Loading settings...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={[colors.ivy, colors.forest]} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={colors.white} />
          </TouchableOpacity>

          <View style={styles.headerBadge}>
            <Ionicons name="notifications" size={14} color={colors.sage} />
            <Text style={styles.headerBadgeText}>Preferences</Text>
          </View>
        </View>

        <Text style={styles.headerTitle}>Notification Settings</Text>
        <Text style={styles.headerSubtitle}>Customize your alert preferences</Text>
      </LinearGradient>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Alert Types */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alert Types</Text>
          <Text style={styles.sectionSubtitle}>Choose which notifications you want to receive</Text>

          <View style={styles.settingsCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="warning" size={20} color={colors.orange} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Low Confidence Detections</Text>
                  <Text style={styles.settingDescription}>
                    Alerts when detections are below threshold
                  </Text>
                </View>
              </View>
              <Switch
                value={settings.enable_low_confidence_alerts}
                onValueChange={(value) => updateSetting('enable_low_confidence_alerts', value)}
                trackColor={{ false: colors.grey, true: colors.olive }}
                thumbColor={colors.white}
              />
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="person-add" size={20} color={colors.blue} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>New User Registrations</Text>
                  <Text style={styles.settingDescription}>Alerts when new staff members join</Text>
                </View>
              </View>
              <Switch
                value={settings.enable_new_user_alerts}
                onValueChange={(value) => updateSetting('enable_new_user_alerts', value)}
                trackColor={{ false: colors.grey, true: colors.olive }}
                thumbColor={colors.white}
              />
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="alert-circle" size={20} color={colors.red} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Unusual Activity</Text>
                  <Text style={styles.settingDescription}>Security and suspicious behavior alerts</Text>
                </View>
              </View>
              <Switch
                value={settings.enable_unusual_activity_alerts}
                onValueChange={(value) => updateSetting('enable_unusual_activity_alerts', value)}
                trackColor={{ false: colors.grey, true: colors.olive }}
                thumbColor={colors.white}
              />
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="settings" size={20} color={colors.forest} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>System Alerts</Text>
                  <Text style={styles.settingDescription}>Updates and maintenance notifications</Text>
                </View>
              </View>
              <Switch
                value={settings.enable_system_alerts}
                onValueChange={(value) => updateSetting('enable_system_alerts', value)}
                trackColor={{ false: colors.grey, true: colors.olive }}
                thumbColor={colors.white}
              />
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="trophy" size={20} color={colors.sage} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Milestones</Text>
                  <Text style={styles.settingDescription}>User achievement notifications</Text>
                </View>
              </View>
              <Switch
                value={settings.enable_milestone_alerts}
                onValueChange={(value) => updateSetting('enable_milestone_alerts', value)}
                trackColor={{ false: colors.grey, true: colors.olive }}
                thumbColor={colors.white}
              />
            </View>
          </View>
        </View>

        {/* Thresholds */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alert Thresholds</Text>

          <View style={styles.settingsCard}>
            <View style={styles.sliderSetting}>
              <View style={styles.sliderHeader}>
                <Text style={styles.settingLabel}>Low Confidence Threshold</Text>
                <Text style={styles.sliderValue}>
                  {(settings.low_confidence_threshold * 100).toFixed(0)}%
                </Text>
              </View>
              <Text style={styles.settingDescription}>
                Alert when detection confidence is below this value
              </Text>
              <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={1}
                step={0.05}
                value={settings.low_confidence_threshold}
                onValueChange={(value) => updateSetting('low_confidence_threshold', value)}
                minimumTrackTintColor={colors.olive}
                maximumTrackTintColor={colors.grey}
                thumbTintColor={colors.olive}
              />
            </View>

            <View style={styles.sliderSetting}>
              <View style={styles.sliderHeader}>
                <Text style={styles.settingLabel}>Unusual Activity Threshold</Text>
                <Text style={styles.sliderValue}>{settings.unusual_activity_threshold} attempts</Text>
              </View>
              <Text style={styles.settingDescription}>
                Alert after this many failed login attempts
              </Text>
              <Slider
                style={styles.slider}
                minimumValue={3}
                maximumValue={20}
                step={1}
                value={settings.unusual_activity_threshold}
                onValueChange={(value) => updateSetting('unusual_activity_threshold', value)}
                minimumTrackTintColor={colors.olive}
                maximumTrackTintColor={colors.grey}
                thumbTintColor={colors.olive}
              />
            </View>
          </View>
        </View>

        {/* Digest Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Summary Digests</Text>

          <View style={styles.settingsCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="mail" size={20} color={colors.blue} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Daily Digest</Text>
                  <Text style={styles.settingDescription}>Receive daily activity summary</Text>
                </View>
              </View>
              <Switch
                value={settings.enable_daily_digest}
                onValueChange={(value) => updateSetting('enable_daily_digest', value)}
                trackColor={{ false: colors.grey, true: colors.olive }}
                thumbColor={colors.white}
              />
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="mail-open" size={20} color={colors.sage} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Weekly Digest</Text>
                  <Text style={styles.settingDescription}>Receive weekly performance report</Text>
                </View>
              </View>
              <Switch
                value={settings.enable_weekly_digest}
                onValueChange={(value) => updateSetting('enable_weekly_digest', value)}
                trackColor={{ false: colors.grey, true: colors.olive }}
                thumbColor={colors.white}
              />
            </View>
          </View>
        </View>

        {/* Delivery Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Preferences</Text>

          <View style={styles.settingsCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="phone-portrait" size={20} color={colors.olive} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>In-App Notifications</Text>
                  <Text style={styles.settingDescription}>Show notifications in the app</Text>
                </View>
              </View>
              <Switch
                value={settings.in_app_notifications}
                onValueChange={(value) => updateSetting('in_app_notifications', value)}
                trackColor={{ false: colors.grey, true: colors.olive }}
                thumbColor={colors.white}
              />
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="mail" size={20} color={colors.blue} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Email Notifications</Text>
                  <Text style={styles.settingDescription}>Send notifications to your email</Text>
                </View>
              </View>
              <Switch
                value={settings.email_notifications}
                onValueChange={(value) => updateSetting('email_notifications', value)}
                trackColor={{ false: colors.grey, true: colors.olive }}
                thumbColor={colors.white}
              />
            </View>
          </View>
        </View>

        {/* Quiet Hours */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quiet Hours</Text>

          <View style={styles.settingsCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="moon" size={20} color={colors.purple} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Enable Quiet Hours</Text>
                  <Text style={styles.settingDescription}>Pause non-critical notifications</Text>
                </View>
              </View>
              <Switch
                value={settings.quiet_hours_enabled}
                onValueChange={(value) => updateSetting('quiet_hours_enabled', value)}
                trackColor={{ false: colors.grey, true: colors.olive }}
                thumbColor={colors.white}
              />
            </View>

            {settings.quiet_hours_enabled && (
              <View style={styles.quietHoursInfo}>
                <Text style={styles.quietHoursText}>
                  Quiet hours: {settings.quiet_hours_start} - {settings.quiet_hours_end}
                </Text>
                <Text style={styles.quietHoursSubtext}>Critical alerts will still be delivered</Text>
              </View>
            )}
          </View>
        </View>

        {/* Save Button */}
        <View style={styles.saveSection}>
          <TouchableOpacity
            style={[styles.saveButton, !hasChanges && styles.saveButtonDisabled]}
            onPress={saveSettings}
            disabled={saving || !hasChanges}
          >
            <LinearGradient
              colors={hasChanges ? [colors.olive, colors.forest] : [colors.grey, colors.stone]}
              style={styles.saveButtonGradient}
            >
              {saving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={22} color={colors.white} />
                  <Text style={styles.saveButtonText}>
                    {hasChanges ? 'Save Settings' : 'No Changes'}
                  </Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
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
    paddingBottom: 28,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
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
    color: colors.sage,
    fontSize: 12,
    fontWeight: '700',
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
  },
  scrollView: {
    flex: 1,
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.ivy,
    marginBottom: 6,
  },
  sectionSubtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.forest,
    marginBottom: 16,
  },
  settingsCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.grey,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.chalk50,
  },
  settingInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingText: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ivy,
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.forest,
    lineHeight: 18,
  },
  sliderSetting: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.chalk50,
  },
  sliderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sliderValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.olive,
  },
  slider: {
    marginTop: 12,
  },
  quietHoursInfo: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.chalk50,
  },
  quietHoursText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.forest,
    marginBottom: 4,
  },
  quietHoursSubtext: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.sage,
  },
  saveSection: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  saveButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.white,
  },
 
});