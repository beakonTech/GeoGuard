import { apiRequest } from './queryClient';

const VAPID_PUBLIC_KEY = 'BEl62iUYgUivxIkv69yViEuiBIa40HticCqJyZ0so5dJ1QfCEHXPk9XQlFgdVHt0DZXNxAJ2hAo8pQ8aZlNY8Zs';

export class PushNotificationManager {
  private static instance: PushNotificationManager;
  private registration: ServiceWorkerRegistration | null = null;
  private subscription: PushSubscription | null = null;

  private constructor() {}

  static getInstance(): PushNotificationManager {
    if (!PushNotificationManager.instance) {
      PushNotificationManager.instance = new PushNotificationManager();
    }
    return PushNotificationManager.instance;
  }

  async initialize(): Promise<boolean> {
    try {
      // Check if browser supports service workers and push notifications
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        console.warn('Push notifications not supported in this browser');
        return false;
      }

      // Register service worker
      this.registration = await navigator.serviceWorker.register('/sw.js');
      
      // Wait for service worker to be ready
      await navigator.serviceWorker.ready;

      return true;
    } catch (error) {
      console.error('Failed to initialize push notifications:', error);
      return false;
    }
  }

  async requestPermission(): Promise<boolean> {
    try {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    } catch (error) {
      console.error('Failed to request notification permission:', error);
      return false;
    }
  }

  async subscribe(): Promise<boolean> {
    try {
      if (!this.registration) {
        throw new Error('Service worker not registered');
      }

      // Check if already subscribed
      this.subscription = await this.registration.pushManager.getSubscription();
      
      if (!this.subscription) {
        // Create new subscription
        this.subscription = await this.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: this.urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        });
      }

      // Send subscription to server
      await this.sendSubscriptionToServer(this.subscription);
      
      return true;
    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error);
      return false;
    }
  }

  async unsubscribe(): Promise<boolean> {
    try {
      if (this.subscription) {
        await this.subscription.unsubscribe();
        
        // Notify server
        await apiRequest('/api/push/unsubscribe', {
          method: 'POST',
          body: JSON.stringify({
            endpoint: this.subscription.endpoint,
          }),
        });
        
        this.subscription = null;
      }
      
      return true;
    } catch (error) {
      console.error('Failed to unsubscribe from push notifications:', error);
      return false;
    }
  }

  async isSubscribed(): Promise<boolean> {
    try {
      if (!this.registration) return false;
      
      this.subscription = await this.registration.pushManager.getSubscription();
      return !!this.subscription;
    } catch (error) {
      console.error('Failed to check subscription status:', error);
      return false;
    }
  }

  private async sendSubscriptionToServer(subscription: PushSubscription): Promise<void> {
    const subscriptionData = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: this.arrayBufferToBase64(subscription.getKey('p256dh')!),
        auth: this.arrayBufferToBase64(subscription.getKey('auth')!),
      },
    };

    await apiRequest('/api/push/subscribe', {
      method: 'POST',
      body: JSON.stringify({
        subscription: subscriptionData,
        userAgent: navigator.userAgent,
      }),
    });
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  // Test notification
  async sendTestNotification(): Promise<void> {
    try {
      await apiRequest('/api/push/test', {
        method: 'POST',
      });
    } catch (error) {
      console.error('Failed to send test notification:', error);
    }
  }
}

// Hook for React components
export function usePushNotifications() {
  const pushManager = PushNotificationManager.getInstance();

  const initializeAndSubscribe = async (): Promise<boolean> => {
    const initialized = await pushManager.initialize();
    if (!initialized) return false;

    const hasPermission = await pushManager.requestPermission();
    if (!hasPermission) return false;

    return await pushManager.subscribe();
  };

  return {
    initialize: () => pushManager.initialize(),
    requestPermission: () => pushManager.requestPermission(),
    subscribe: () => pushManager.subscribe(),
    unsubscribe: () => pushManager.unsubscribe(),
    isSubscribed: () => pushManager.isSubscribed(),
    sendTestNotification: () => pushManager.sendTestNotification(),
    initializeAndSubscribe,
  };
}