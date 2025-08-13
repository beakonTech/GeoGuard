import webpush from 'web-push';
import { db } from './db';
import { pushSubscriptions, notifications } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import type { InsertNotification } from '@shared/schema';

// Generate VAPID keys if they don't exist
// In production, these should be environment variables
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || 'BEl62iUYgUivxIkv69yViEuiBIa40HticCqJyZ0so5dJ1QfCEHXPk9XQlFgdVHt0DZXNxAJ2hAo8pQ8aZlNY8Zs';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || 'dZ7YGHnL5gHpnqZXZlJ5d0c6VdF3a7z7SzuKl2-hD4U';

// Configure web-push
webpush.setVapidDetails(
  'mailto:noreply@fleettracker.com',
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY
);

export interface PushNotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  data?: any;
  actions?: Array<{
    action: string;
    title: string;
    icon?: string;
  }>;
}

export class PushNotificationService {
  static async subscribeUser(
    userId: string,
    subscription: {
      endpoint: string;
      keys: {
        p256dh: string;
        auth: string;
      };
    },
    userAgent?: string
  ) {
    try {
      // Check if subscription already exists
      const existing = await db
        .select()
        .from(pushSubscriptions)
        .where(
          and(
            eq(pushSubscriptions.userId, userId),
            eq(pushSubscriptions.endpoint, subscription.endpoint)
          )
        );

      if (existing.length > 0) {
        // Update existing subscription
        await db
          .update(pushSubscriptions)
          .set({
            p256dh: subscription.keys.p256dh,
            auth: subscription.keys.auth,
            userAgent,
            isActive: true,
            updatedAt: new Date(),
          })
          .where(eq(pushSubscriptions.id, existing[0].id));
        
        return existing[0];
      } else {
        // Create new subscription
        const [newSubscription] = await db
          .insert(pushSubscriptions)
          .values({
            userId,
            endpoint: subscription.endpoint,
            p256dh: subscription.keys.p256dh,
            auth: subscription.keys.auth,
            userAgent,
          })
          .returning();
        
        return newSubscription;
      }
    } catch (error) {
      console.error('Error subscribing user to push notifications:', error);
      throw error;
    }
  }

  static async unsubscribeUser(userId: string, endpoint: string) {
    try {
      await db
        .update(pushSubscriptions)
        .set({ isActive: false, updatedAt: new Date() })
        .where(
          and(
            eq(pushSubscriptions.userId, userId),
            eq(pushSubscriptions.endpoint, endpoint)
          )
        );
    } catch (error) {
      console.error('Error unsubscribing user from push notifications:', error);
      throw error;
    }
  }

  static async sendNotificationToUser(
    userId: string,
    payload: PushNotificationPayload,
    saveToDatabase = true
  ) {
    try {
      // Get user's active subscriptions
      const subscriptions = await db
        .select()
        .from(pushSubscriptions)
        .where(
          and(
            eq(pushSubscriptions.userId, userId),
            eq(pushSubscriptions.isActive, true)
          )
        );

      if (subscriptions.length === 0) {
        console.log(`No active subscriptions found for user ${userId}`);
        return;
      }

      // Save notification to database if requested
      if (saveToDatabase) {
        await db.insert(notifications).values({
          driverId: userId,
          type: 'system',
          title: payload.title,
          message: payload.body,
          severity: 'medium',
          metadata: payload.data || {},
        });
      }

      // Send push notifications to all user's devices
      const sendPromises = subscriptions.map(async (subscription) => {
        try {
          const pushSubscription = {
            endpoint: subscription.endpoint,
            keys: {
              p256dh: subscription.p256dh,
              auth: subscription.auth,
            },
          };

          await webpush.sendNotification(
            pushSubscription,
            JSON.stringify(payload)
          );
        } catch (error: any) {
          console.error(`Error sending notification to ${subscription.endpoint}:`, error);
          
          // If subscription is invalid, deactivate it
          if (error.statusCode === 410 || error.statusCode === 404) {
            await db
              .update(pushSubscriptions)
              .set({ isActive: false, updatedAt: new Date() })
              .where(eq(pushSubscriptions.id, subscription.id));
          }
        }
      });

      await Promise.allSettled(sendPromises);
    } catch (error) {
      console.error('Error sending notification to user:', error);
      throw error;
    }
  }

  static async sendBulkNotification(
    userIds: string[],
    payload: PushNotificationPayload,
    saveToDatabase = true
  ) {
    const promises = userIds.map(userId =>
      this.sendNotificationToUser(userId, payload, saveToDatabase)
    );
    
    await Promise.allSettled(promises);
  }

  static async sendLoadUpdateNotification(loadId: string, driverId: string, status: string) {
    const statusMessages = {
      assigned: 'You have been assigned a new load',
      in_progress: 'Load pickup has started',
      loading: 'Load is being loaded',
      in_transit: 'Load is in transit',
      delayed: 'Load has been delayed',
      delivered: 'Load has been delivered successfully',
      cancelled: 'Load has been cancelled',
    };

    const message = statusMessages[status as keyof typeof statusMessages] || 'Load status updated';

    await this.sendNotificationToUser(driverId, {
      title: 'Load Update',
      body: message,
      icon: '/icons/truck-icon.png',
      data: {
        type: 'load_update',
        loadId,
        status,
        timestamp: new Date().toISOString(),
      },
      actions: [
        {
          action: 'view_load',
          title: 'View Load',
        },
        {
          action: 'dismiss',
          title: 'Dismiss',
        },
      ],
    });
  }

  static async sendLocationReminderNotification(driverId: string) {
    await this.sendNotificationToUser(driverId, {
      title: 'Location Update',
      body: 'Please update your location for tracking',
      icon: '/icons/location-icon.png',
      data: {
        type: 'location_reminder',
        timestamp: new Date().toISOString(),
      },
      actions: [
        {
          action: 'update_location',
          title: 'Update Now',
        },
        {
          action: 'dismiss',
          title: 'Dismiss',
        },
      ],
    });
  }

  static async sendEmergencyAlert(driverId: string, message: string) {
    await this.sendNotificationToUser(driverId, {
      title: 'Emergency Alert',
      body: message,
      icon: '/icons/emergency-icon.png',
      data: {
        type: 'emergency',
        timestamp: new Date().toISOString(),
      },
    });
  }
}

export { VAPID_PUBLIC_KEY };