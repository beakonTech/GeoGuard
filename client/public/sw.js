// Service Worker for Push Notifications
const CACHE_NAME = 'fleettracker-v1';

// Install event
self.addEventListener('install', (event) => {
  console.log('Service Worker installing');
  self.skipWaiting();
});

// Activate event
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating');
  event.waitUntil(self.clients.claim());
});

// Push event - handle incoming push notifications
self.addEventListener('push', (event) => {
  console.log('Push event received:', event);

  if (!event.data) {
    return;
  }

  try {
    const data = event.data.json();
    console.log('Push notification data:', data);

    const options = {
      body: data.body,
      icon: data.icon || '/icons/truck-icon.png',
      badge: data.badge || '/icons/badge-icon.png',
      image: data.image,
      tag: data.tag || 'fleettracker-notification',
      data: data.data || {},
      actions: data.actions || [],
      requireInteraction: data.requireInteraction || false,
      silent: data.silent || false,
      vibrate: data.vibrate || [200, 100, 200],
    };

    event.waitUntil(
      self.registration.showNotification(data.title, options)
    );
  } catch (error) {
    console.error('Error handling push notification:', error);
    
    // Fallback notification
    event.waitUntil(
      self.registration.showNotification('FleetTracker Update', {
        body: 'You have a new notification',
        icon: '/icons/truck-icon.png',
        tag: 'fleettracker-fallback',
      })
    );
  }
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event);

  event.notification.close();

  const action = event.action;
  const notificationData = event.notification.data || {};

  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      // Check if app is already open
      let appClient = null;
      for (const client of clients) {
        if (client.url.includes(self.location.origin)) {
          appClient = client;
          break;
        }
      }

      // Handle notification actions
      if (action === 'view_load' && notificationData.loadId) {
        const url = `${self.location.origin}/mobile?load=${notificationData.loadId}`;
        if (appClient) {
          appClient.navigate(url);
          appClient.focus();
        } else {
          await self.clients.openWindow(url);
        }
      } else if (action === 'update_location') {
        const url = `${self.location.origin}/mobile?action=location`;
        if (appClient) {
          appClient.navigate(url);
          appClient.focus();
        } else {
          await self.clients.openWindow(url);
        }
      } else if (action === 'dismiss') {
        // Just close the notification (already closed above)
        return;
      } else {
        // Default action - open app
        if (appClient) {
          appClient.focus();
        } else {
          await self.clients.openWindow(self.location.origin);
        }
      }

      // Send message to client about notification interaction
      if (appClient) {
        appClient.postMessage({
          type: 'NOTIFICATION_CLICKED',
          action,
          data: notificationData,
        });
      }
    })()
  );
});

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('Background sync event:', event.tag);

  if (event.tag === 'location-update') {
    event.waitUntil(syncLocationUpdate());
  } else if (event.tag === 'load-status-update') {
    event.waitUntil(syncLoadStatusUpdate());
  }
});

// Sync functions
async function syncLocationUpdate() {
  try {
    // Get pending location updates from IndexedDB
    const pendingUpdates = await getPendingLocationUpdates();
    
    for (const update of pendingUpdates) {
      try {
        const response = await fetch('/api/location', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(update),
        });

        if (response.ok) {
          await removePendingLocationUpdate(update.id);
        }
      } catch (error) {
        console.error('Failed to sync location update:', error);
      }
    }
  } catch (error) {
    console.error('Error in syncLocationUpdate:', error);
  }
}

async function syncLoadStatusUpdate() {
  try {
    // Get pending load status updates from IndexedDB
    const pendingUpdates = await getPendingLoadStatusUpdates();
    
    for (const update of pendingUpdates) {
      try {
        const response = await fetch(`/api/loads/${update.loadId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: update.status }),
        });

        if (response.ok) {
          await removePendingLoadStatusUpdate(update.id);
        }
      } catch (error) {
        console.error('Failed to sync load status update:', error);
      }
    }
  } catch (error) {
    console.error('Error in syncLoadStatusUpdate:', error);
  }
}

// IndexedDB helpers (simplified for this example)
async function getPendingLocationUpdates() {
  // In a real implementation, this would use IndexedDB
  return [];
}

async function removePendingLocationUpdate(id) {
  // In a real implementation, this would remove from IndexedDB
}

async function getPendingLoadStatusUpdates() {
  // In a real implementation, this would use IndexedDB
  return [];
}

async function removePendingLoadStatusUpdate(id) {
  // In a real implementation, this would remove from IndexedDB
}