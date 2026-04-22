import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { batchApproveDetections } from '../lib/qualityControlService';

const colors = {
  ivy: '#122b2f',
  forest: '#2d4c4e',
  olive: '#577f65',
  sage: '#9cc7b3',
  white: '#ffffff',
  green: '#22c55e',
};

interface BatchReviewModalProps {
  visible: boolean;
  detectionIds: string[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function BatchReviewModal({
  visible,
  detectionIds,
  onClose,
  onSuccess,
}: BatchReviewModalProps) {
  const [processing, setProcessing] = useState(false);

  const handleBatchApprove = async () => {
    setProcessing(true);
    try {
      await batchApproveDetections(detectionIds);
      Alert.alert('Success', `${detectionIds.length} detections approved`);
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error batch approving:', error);
      Alert.alert('Error', 'Failed to approve detections');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>Batch Review</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.ivy} />
            </TouchableOpacity>
          </View>

          <Text style={styles.message}>
            You've selected {detectionIds.length} detection{detectionIds.length !== 1 ? 's' : ''}.
            Would you like to approve all of them?
          </Text>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.approveButton}
              onPress={handleBatchApprove}
              disabled={processing}
            >
              <LinearGradient
                colors={[colors.olive, colors.forest]}
                style={styles.approveButtonGradient}
              >
                {processing ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <>
                    <Ionicons name="checkmark-done" size={20} color={colors.white} />
                    <Text style={styles.approveButtonText}>Approve All</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.ivy,
  },
  message: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.forest,
    lineHeight: 22,
    marginBottom: 24,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.sage + '20',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.forest,
  },
  approveButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  approveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  approveButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.white,
  },
});