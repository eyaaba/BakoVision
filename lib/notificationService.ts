import { supabase } from './supabase';

export type NotificationType = 'info' | 'warning' | 'critical' | 'success';
export type NotificationCategory = 'detection' | 'user' | 'system' | 'security' | 'milestone';

interface CreateNotificationParams {
  userId: string;
  type: NotificationType;
  category: NotificationCategory;
  title: string;
  message: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
}

interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  category: NotificationCategory;
  title: string;
  message: string;
  action_url: string | null;
  metadata: any;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

// Create a notification
export const createNotification = async (params: CreateNotificationParams) => {
  try {
    const { data, error } = await supabase.rpc('create_notification', {
      p_user_id: params.userId,
      p_type: params.type,
      p_category: params.category,
      p_title: params.title,
      p_message: params.message,
      p_action_url: params.actionUrl || null,
      p_metadata: params.metadata || {},
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
};

// Notify all admins
export const notifyAllAdmins = async (
  type: NotificationType,
  category: NotificationCategory,
  title: string,
  message: string,
  actionUrl?: string,
  metadata?: Record<string, any>
) => {
  try {
    const { error } = await supabase.rpc('notify_all_admins', {
      p_type: type,
      p_category: category,
      p_title: title,
      p_message: message,
      p_action_url: actionUrl || null,
      p_metadata: metadata || {},
    });

    if (error) throw error;
  } catch (error) {
    console.error('Error notifying admins:', error);
  }
};

// Fetch user notifications
export const fetchNotifications = async (limit: number = 50) => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data as Notification[]) || [];
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }
};

// Get unread count
export const getUnreadCount = async () => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return 0;

    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false);

    if (error) throw error;
    return count || 0;
  } catch (error) {
    console.error('Error getting unread count:', error);
    return 0;
  }
};

// Mark notification as read
export const markAsRead = async (notificationId: string) => {
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', notificationId);

    if (error) throw error;
  } catch (error) {
    console.error('Error marking as read:', error);
  }
};

// Mark all as read
export const markAllAsRead = async () => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('is_read', false);

    if (error) throw error;
  } catch (error) {
    console.error('Error marking all as read:', error);
  }
};

// Delete notification
export const deleteNotification = async (notificationId: string) => {
  try {
    const { error } = await supabase.from('notifications').delete().eq('id', notificationId);

    if (error) throw error;
  } catch (error) {
    console.error('Error deleting notification:', error);
  }
};

// Delete all notifications
export const deleteAllNotifications = async () => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from('notifications').delete().eq('user_id', user.id);

    if (error) throw error;
  } catch (error) {
    console.error('Error deleting all notifications:', error);
  }
};

// Subscribe to real-time notifications
export const subscribeToNotifications = (
  userId: string,
  callback: (notification: Notification) => void
) => {
  const channel = supabase
    .channel('notifications')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        callback(payload.new as Notification);
      }
    )
    .subscribe();

  return channel;
};