import { supabase } from './supabase';
import { notifyAllAdmins } from './notificationService';

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'corrected';

interface CreateReviewParams {
  detectionId: string;
  status: ReviewStatus;
  originalPrediction: string;
  originalConfidence: number;
  correctedPrediction?: string;
  notes?: string;
  flagForRetraining?: boolean;
}

interface DetectionReview {
  id: string;
  detection_id: string;
  reviewed_by: string;
  status: ReviewStatus;
  original_prediction: string;
  corrected_prediction: string | null;
  original_confidence: number;
  notes: string | null;
  flagged_for_retraining: boolean;
  reviewed_at: string;
  created_at: string;
}

interface ReviewQueueItem {
  detection_id: string;
  component_name: string;
  confidence: number;
  image_uri: string;
  detected_at: string;
  user_id: string;
  staff_name: string;
  staff_email: string;
  review_id: string | null;
  review_status: ReviewStatus | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
}

// Submit a review
export const submitReview = async (params: CreateReviewParams) => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('detection_reviews')
      .insert({
        detection_id: params.detectionId,
        reviewed_by: user.id,
        status: params.status,
        original_prediction: params.originalPrediction,
        corrected_prediction: params.correctedPrediction || null,
        original_confidence: params.originalConfidence,
        notes: params.notes || null,
        flagged_for_retraining: params.flagForRetraining || false,
      })
      .select()
      .single();

    if (error) throw error;

    // Send notification if flagged for retraining
    if (params.flagForRetraining) {
      await notifyAllAdmins(
        'warning',
        'system',
        'Detection Flagged for Retraining',
        `A ${params.originalPrediction} detection has been flagged for AI model improvement`,
        '/admin/quality-control',
        {
          detection_id: params.detectionId,
          review_id: data.id,
        }
      );
    }

     // Send success notification for corrections
    if (params.status === 'corrected' && params.correctedPrediction) {
      await notifyAllAdmins(
        'success',
        'system',
        'Detection Corrected',
        `${params.originalPrediction} was corrected to ${params.correctedPrediction}`,
        '/admin/quality-control',
        {
          detection_id: params.detectionId,
          review_id: data.id,
          original: params.originalPrediction,
          corrected: params.correctedPrediction,
        }
      );
    }

    return data;
  } catch (error) {
    console.error('Error submitting review:', error);
    throw error;
  }
};

// Fetch review queue
export const fetchReviewQueue = async (filters?: {
  confidenceMin?: number;
  confidenceMax?: number;
  component?: string;
  status?: ReviewStatus;
}) => {
  try {
    let query = supabase.from('review_queue').select('*');

    if (filters?.confidenceMin !== undefined) {
      query = query.gte('confidence', filters.confidenceMin);
    }

    if (filters?.confidenceMax !== undefined) {
      query = query.lte('confidence', filters.confidenceMax);
    }

    if (filters?.component) {
      query = query.eq('component_name', filters.component);
    }

    if (filters?.status) {
      query = query.eq('review_status', filters.status);
    }

    const { data, error } = await query.order('detected_at', { ascending: false }).limit(100);

    if (error) throw error;
    return (data as ReviewQueueItem[]) || [];
  } catch (error) {
    console.error('Error fetching review queue:', error);
    return [];
  }
};

// Get review statistics
export const getReviewStats = async () => {
  try {
    // Total pending reviews
    const { count: pendingCount } = await supabase
      .from('review_queue')
      .select('*', { count: 'exact', head: true })
      .is('review_id', null);

    // Total reviewed
    const { count: reviewedCount } = await supabase
      .from('detection_reviews')
      .select('*', { count: 'exact', head: true });

    // Approved count
    const { count: approvedCount } = await supabase
      .from('detection_reviews')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'approved');

    // Rejected count
    const { count: rejectedCount } = await supabase
      .from('detection_reviews')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'rejected');

    // Corrected count
    const { count: correctedCount } = await supabase
      .from('detection_reviews')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'corrected');

    // Flagged for retraining
    const { count: flaggedCount } = await supabase
      .from('detection_reviews')
      .select('*', { count: 'exact', head: true })
      .eq('flagged_for_retraining', true);

    // Accuracy rate
    const accuracyRate =
      reviewedCount && reviewedCount > 0 ? ((approvedCount || 0) / reviewedCount) * 100 : 0;

    return {
      pending: pendingCount || 0,
      reviewed: reviewedCount || 0,
      approved: approvedCount || 0,
      rejected: rejectedCount || 0,
      corrected: correctedCount || 0,
      flagged: flaggedCount || 0,
      accuracyRate,
    };
  } catch (error) {
    console.error('Error fetching review stats:', error);
    return {
      pending: 0,
      reviewed: 0,
      approved: 0,
      rejected: 0,
      corrected: 0,
      flagged: 0,
      accuracyRate: 0,
    };
  }
};

// Get most commonly corrected components
export const getMostCorrectedComponents = async () => {
  try {
    const { data, error } = await supabase
      .from('detection_reviews')
      .select('original_prediction, corrected_prediction')
      .eq('status', 'corrected')
      .not('corrected_prediction', 'is', null);

    if (error) throw error;

    // Count corrections per component
    const correctionMap = new Map<string, number>();
    (data || []).forEach((review) => {
      const key = `${review.original_prediction} → ${review.corrected_prediction}`;
      correctionMap.set(key, (correctionMap.get(key) || 0) + 1);
    });

    // Sort by count
    const sorted = Array.from(correctionMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([key, count]) => {
        const [from, to] = key.split(' → ');
        return { from, to, count };
      });

    return sorted;
  } catch (error) {
    console.error('Error fetching most corrected:', error);
    return [];
  }
};

// Batch approve low-confidence detections
export const batchApproveDetections = async (detectionIds: string[]) => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const reviews = detectionIds.map((detectionId) => ({
      detection_id: detectionId,
      reviewed_by: user.id,
      status: 'approved' as ReviewStatus,
    }));

    const { error } = await supabase.from('detection_reviews').insert(reviews);

    if (error) throw error;
  } catch (error) {
    console.error('Error batch approving:', error);
    throw error;
  }
};

// Export training dataset for AI model retraining
export const exportTrainingDataset = async () => {
  try {
    const { data, error } = await supabase
      .from('ai_training_dataset')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Format for AI training (adjust based on your AI model requirements)
    const trainingData = (data || []).map((item) => ({
      image_url: item.image_uri,
      label: item.correct_label,
      confidence: item.original_confidence,
      metadata: {
        original_prediction: item.original_prediction,
        flagged: item.flagged_for_retraining,
        reviewed_at: item.created_at,
      },
    }));

    return trainingData;
  } catch (error) {
    console.error('Error exporting training dataset:', error);
    return [];
  }
};

// Mark training data as used
export const markTrainingDataAsUsed = async (ids: string[]) => {
  try {
    const { error } = await supabase
      .from('ai_training_dataset')
      .update({ status: 'used_in_training', updated_at: new Date().toISOString() })
      .in('id', ids);

    if (error) throw error;
  } catch (error) {
    console.error('Error marking training data:', error);
    throw error;
  }
};