import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Bell, BellOff, Smartphone, AlertTriangle } from 'lucide-react';
import { usePushNotifications } from '@/lib/push-notifications';
import { useToast } from '@/hooks/use-toast';

export function NotificationSettings() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  
  const {
    initialize,
    requestPermission,
    subscribe,
    unsubscribe,
    isSubscribed,
    sendTestNotification,
    initializeAndSubscribe,
  } = usePushNotifications();

  useEffect(() => {
    checkSupport();
    checkSubscriptionStatus();
  }, []);

  const checkSupport = async () => {
    const supported = 'serviceWorker' in navigator && 'PushManager' in window;
    setIsSupported(supported);
    
    if (!supported) {
      toast({
        title: "Push Notifications Not Supported",
        description: "Your browser doesn't support push notifications",
        variant: "destructive",
      });
    }
  };

  const checkSubscriptionStatus = async () => {
    try {
      const subscribed = await isSubscribed();
      setIsEnabled(subscribed);
    } catch (error) {
      console.error('Failed to check subscription status:', error);
    }
  };

  const handleToggleNotifications = async () => {
    if (!isSupported) return;

    setIsLoading(true);
    try {
      if (isEnabled) {
        // Unsubscribe from notifications
        await unsubscribe();
        setIsEnabled(false);
        toast({
          title: "Notifications Disabled",
          description: "You will no longer receive push notifications",
        });
      } else {
        // Subscribe to notifications
        const success = await initializeAndSubscribe();
        if (success) {
          setIsEnabled(true);
          toast({
            title: "Notifications Enabled",
            description: "You will now receive push notifications for important updates",
          });
        } else {
          toast({
            title: "Failed to Enable Notifications",
            description: "Please check your browser settings and try again",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('Failed to toggle notifications:', error);
      toast({
        title: "Error",
        description: "Failed to update notification settings",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestNotification = async () => {
    if (!isEnabled) {
      toast({
        title: "Notifications Disabled",
        description: "Please enable notifications first",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      await sendTestNotification();
      toast({
        title: "Test Notification Sent",
        description: "Check if you received the notification",
      });
    } catch (error) {
      console.error('Failed to send test notification:', error);
      toast({
        title: "Failed to Send Test",
        description: "Unable to send test notification",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          {isEnabled ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
          <span>Push Notifications</span>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {!isSupported ? (
          <div className="flex items-center space-x-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-yellow-600" />
            <span className="text-sm text-yellow-800">
              Push notifications are not supported in your browser
            </span>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Smartphone className="h-5 w-5 text-gray-500" />
                <div>
                  <p className="text-sm font-medium">Real-time Alerts</p>
                  <p className="text-xs text-gray-500">
                    Get notified about load updates, delays, and emergencies
                  </p>
                </div>
              </div>
              <Switch
                checked={isEnabled}
                onCheckedChange={handleToggleNotifications}
                disabled={isLoading}
              />
            </div>

            {isEnabled && (
              <div className="pt-3 border-t border-gray-200">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleTestNotification}
                  disabled={isLoading}
                  className="w-full"
                >
                  {isLoading ? 'Sending...' : 'Send Test Notification'}
                </Button>
              </div>
            )}

            <div className="text-xs text-gray-500 space-y-1">
              <p>• Load assignment notifications</p>
              <p>• Status update alerts</p>
              <p>• Emergency communications</p>
              <p>• Location update reminders</p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}