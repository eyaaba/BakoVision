import { supabase } from './supabase';

export type ActivityType =
  | 'login'
  | 'logout'
  | 'detection'
  | 'component_save'
  | 'component_unsave'
  | 'upload_gallery'
  | 'upload_camera';

interface LogActivityParams {
  activityType: ActivityType;
  description: string;
  componentName?: string;
  metadata?: Record<string, any>;
}

export const logActivity = async ({
  activityType,
  description,
  componentName,
  metadata,
}: LogActivityParams) => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    await supabase.from('activity_logs').insert({
      user_id: user.id,
      activity_type: activityType,
      activity_description: description,
      component_name: componentName,
      metadata: metadata || {},
    });
  } catch (error) {
    console.error('Error logging activity:', error);
  }
};

// Convenience functions
export const logLogin = () =>
  logActivity({
    activityType: 'login',
    description: 'User logged in',
  });

export const logLogout = () =>
  logActivity({
    activityType: 'logout',
    description: 'User logged out',
  });

export const logDetection = (componentName: string, confidence: number, imageSource: 'camera' | 'gallery') =>
  logActivity({
    activityType: 'detection',
    description: `Detected ${componentName} with ${(confidence * 100).toFixed(1)}% confidence`,
    componentName,
    metadata: { confidence, imageSource },
  });

export const logComponentSave = (componentName: string) =>
  logActivity({
    activityType: 'component_save',
    description: `Saved ${componentName} to favorites`,
    componentName,
  });

export const logComponentUnsave = (componentName: string) =>
  logActivity({
    activityType: 'component_unsave',
    description: `Removed ${componentName} from favorites`,
    componentName,
  });

export const logUploadGallery = (componentName?: string) =>
  logActivity({
    activityType: 'upload_gallery',
    description: 'Uploaded image from gallery',
    componentName,
  });

export const logUploadCamera = (componentName?: string) =>
  logActivity({
    activityType: 'upload_camera',
    description: 'Captured image with camera',
    componentName,
  });