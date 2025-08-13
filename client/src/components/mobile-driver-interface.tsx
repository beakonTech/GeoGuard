import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  User, 
  MapPin, 
  Flag, 
  Play, 
  Fuel, 
  Bed, 
  TriangleAlert,
  CheckCircle,
  Clock
} from "lucide-react";
import { NotificationSettings } from "./notification-settings";

export default function MobileDriverInterface() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isTracking, setIsTracking] = useState(false);
  const [lastLocationUpdate, setLastLocationUpdate] = useState<Date | null>(null);

  // Fetch driver's current load
  const { data: loads = [] } = useQuery({
    queryKey: ["/api/loads"],
    enabled: !!user && user.role === 'driver',
    retry: false,
  });

  const currentLoad = loads.find((load: any) => 
    load.status === 'assigned' || load.status === 'in_progress' || load.status === 'loading' || load.status === 'in_transit'
  );

  // Location tracking mutation
  const locationMutation = useMutation({
    mutationFn: async (locationData: any) => {
      await apiRequest("POST", "/api/location", locationData);
    },
    onSuccess: () => {
      setLastLocationUpdate(new Date());
    },
    onError: (error) => {
      console.error("Failed to send location:", error);
    },
  });

  // Notification mutation
  const notificationMutation = useMutation({
    mutationFn: async (notificationData: any) => {
      await apiRequest("POST", "/api/notifications", notificationData);
    },
    onSuccess: () => {
      toast({
        title: "Notification Sent",
        description: "Your report has been submitted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update load status mutation
  const updateLoadMutation = useMutation({
    mutationFn: async ({ loadId, status }: { loadId: string; status: string }) => {
      await apiRequest("PUT", `/api/loads/${loadId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/loads"] });
    },
  });

  // Get current location
  const getCurrentLocation = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        resolve,
        reject,
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    });
  };

  // Send location update
  const sendLocationUpdate = async () => {
    if (!currentLoad) return;

    try {
      const position = await getCurrentLocation();
      const locationData = {
        latitude: position.coords.latitude.toString(),
        longitude: position.coords.longitude.toString(),
        accuracy: position.coords.accuracy.toString(),
        speed: position.coords.speed?.toString() || "0",
        heading: position.coords.heading?.toString() || "0",
        loadId: currentLoad.id,
        isOffline: false,
      };

      locationMutation.mutate(locationData);
    } catch (error) {
      console.error("Failed to get location:", error);
      // Store for later sync when online
      const offlineLocation = {
        latitude: "0", // Placeholder - would be stored locally
        longitude: "0",
        loadId: currentLoad.id,
        isOffline: true,
        timestamp: new Date().toISOString(),
      };
      // In a real app, this would be stored in IndexedDB
    }
  };

  // Start trip tracking
  const startTrip = async () => {
    if (!currentLoad) return;

    setIsTracking(true);
    updateLoadMutation.mutate({ loadId: currentLoad.id, status: 'in_transit' });
    
    // Send initial location
    await sendLocationUpdate();
    
    toast({
      title: "Trip Started",
      description: "GPS tracking is now active",
    });
  };

  // Stop trip tracking
  const stopTrip = () => {
    setIsTracking(false);
    if (currentLoad) {
      updateLoadMutation.mutate({ loadId: currentLoad.id, status: 'delivered' });
    }
    
    toast({
      title: "Trip Completed",
      description: "Load has been marked as delivered",
    });
  };

  // Report functions
  const reportIncident = (type: string, title: string) => {
    if (!currentLoad) return;

    notificationMutation.mutate({
      loadId: currentLoad.id,
      type,
      title,
      message: `${title} reported by driver`,
      severity: type === 'accident' ? 'critical' : 'medium',
    });
  };

  // Auto location updates when tracking
  useEffect(() => {
    if (!isTracking || !currentLoad) return;

    const interval = setInterval(() => {
      sendLocationUpdate();
    }, 15 * 60 * 1000); // 15 minutes

    return () => clearInterval(interval);
  }, [isTracking, currentLoad]);

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'assigned':
        return 'bg-blue-100 text-blue-800';
      case 'in_transit':
        return 'bg-success-100 text-success-800';
      case 'loading':
        return 'bg-warning-100 text-warning-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!user || user.role !== 'driver') {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-500">Driver access only</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="bg-primary-600 text-white px-6 py-4">
        <h2 className="text-lg font-semibold">FleetTracker Driver</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Driver Profile */}
        <div className="border-b border-gray-200 pb-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
              <User className="text-gray-600" size={24} />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">
                {user.firstName} {user.lastName}
              </h3>
              <p className="text-sm text-gray-500">Driver ID: {user.id.slice(-6)}</p>
              <Badge className="mt-1 bg-success-100 text-success-800">
                {currentLoad ? 'On Assignment' : 'Available'}
              </Badge>
            </div>
          </div>
        </div>

        {/* Current Load */}
        {currentLoad ? (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Load</h3>
            
            <div className="bg-primary-50 rounded-lg p-4 mb-4 border-l-4 border-primary-500">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-gray-700">Load Number:</span>
                  <span className="text-sm text-gray-900">{currentLoad.loadNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-gray-700">Commodity:</span>
                  <span className="text-sm text-gray-900">{currentLoad.commodity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-gray-700">Weight:</span>
                  <span className="text-sm text-gray-900">{currentLoad.weight} lbs</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-gray-700">Status:</span>
                  <Badge className={getStatusColor(currentLoad.status)}>
                    {currentLoad.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Route Information */}
            <div className="space-y-3 mb-6">
              <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-8 h-8 bg-success-100 rounded-full flex items-center justify-center">
                  <MapPin className="text-success-600" size={16} />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Origin</p>
                  <p className="text-sm font-medium text-gray-900">
                    {currentLoad.origin?.name} - {currentLoad.origin?.location}
                  </p>
                </div>
              </div>
              
              <div className="flex justify-center">
                <div className="h-8 w-0.5 bg-gray-300"></div>
              </div>
              
              <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-8 h-8 bg-error-100 rounded-full flex items-center justify-center">
                  <Flag className="text-error-700" size={16} />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Destination</p>
                  <p className="text-sm font-medium text-gray-900">
                    {currentLoad.destination?.name} - {currentLoad.destination?.location}
                  </p>
                </div>
              </div>
            </div>

            {/* Trip Controls */}
            <div className="space-y-3">
              {!isTracking ? (
                <Button 
                  className="w-full bg-success-600 hover:bg-success-700" 
                  onClick={startTrip}
                  disabled={currentLoad.status === 'delivered'}
                >
                  <Play size={16} className="mr-2" />
                  Start Trip
                </Button>
              ) : (
                <Button 
                  className="w-full bg-error-600 hover:bg-error-700" 
                  onClick={stopTrip}
                >
                  <CheckCircle size={16} className="mr-2" />
                  Complete Delivery
                </Button>
              )}
              
              <div className="grid grid-cols-2 gap-3">
                <Button 
                  variant="outline" 
                  className="bg-warning-50 border-warning-200 text-warning-700 hover:bg-warning-100"
                  onClick={() => reportIncident('fuel_stop', 'Fuel Stop')}
                >
                  <Fuel size={14} className="mr-1" />
                  Fuel Stop
                </Button>
                <Button 
                  variant="outline"
                  className="bg-primary-50 border-primary-200 text-primary-700 hover:bg-primary-100"
                  onClick={() => reportIncident('rest_break', 'Rest Break')}
                >
                  <Bed size={14} className="mr-1" />
                  Rest Break
                </Button>
              </div>
              
              <Button 
                variant="outline"
                className="w-full bg-error-50 border-error-200 text-error-700 hover:bg-error-100"
                onClick={() => reportIncident('accident', 'Incident Report')}
              >
                <TriangleAlert size={16} className="mr-2" />
                Report Incident
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Bed className="text-gray-400" size={32} />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Load</h3>
            <p className="text-sm text-gray-500">
              You're currently available for assignment. Contact dispatch for your next load.
            </p>
          </div>
        )}

        {/* GPS Status */}
        <div className="mt-6">
          <div className={`rounded-lg p-4 border-l-4 ${
            isTracking 
              ? 'bg-success-50 border-success-500' 
              : 'bg-gray-50 border-gray-300'
          }`}>
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${
                isTracking ? 'bg-success-500 animate-pulse' : 'bg-gray-400'
              }`}></div>
              <p className={`text-sm font-medium ${
                isTracking ? 'text-success-800' : 'text-gray-600'
              }`}>
                {isTracking ? 'GPS Active - Location sharing every 15 minutes' : 'GPS Inactive'}
              </p>
            </div>
            {lastLocationUpdate && (
              <p className={`text-xs mt-1 ${
                isTracking ? 'text-success-600' : 'text-gray-500'
              }`}>
                Last update: {lastLocationUpdate.toLocaleString()}
              </p>
            )}
          </div>
        </div>

        {/* Notification Settings */}
        <div className="mt-6">
          <NotificationSettings />
        </div>
      </div>
    </div>
  );
}
