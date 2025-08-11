import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Truck, Clock } from "lucide-react";

interface MapViewProps {
  selectedAccounts: string[];
}

interface LocationData {
  id: string;
  latitude: number;
  longitude: number;
  driverId: string;
  driver: {
    firstName: string;
    lastName: string;
  };
  load: {
    loadNumber: string;
    status: string;
    destination: {
      name: string;
      location: string;
    };
  } | null;
  timestamp: string;
}

export default function MapView({ selectedAccounts }: MapViewProps) {
  const { data: locations = [], isLoading } = useQuery({
    queryKey: ["/api/location/latest", selectedAccounts.join(',')],
    refetchInterval: 15 * 60 * 1000, // 15 minutes
    retry: false,
  });

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'in_transit':
        return 'bg-success-500';
      case 'delayed':
        return 'bg-warning-500';
      case 'loading':
        return 'bg-primary-600';
      default:
        return 'bg-gray-400';
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const hours = Math.floor(diffInMinutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-gray-200">
        <div className="flex justify-between items-center">
          <CardTitle>Live Truck Locations</CardTitle>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <div className="w-2 h-2 bg-success-500 rounded-full animate-pulse"></div>
            <span>Updates every 15 minutes</span>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        {/* Map Container */}
        <div className="h-96 bg-gradient-to-br from-blue-50 to-blue-100 relative flex items-center justify-center">
          {isLoading ? (
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading truck locations...</p>
            </div>
          ) : (
            <>
              <div className="text-center">
                <MapPin className="text-6xl text-primary-300 mb-4 mx-auto" />
                <p className="text-gray-600 mb-2">Interactive Map View</p>
                <p className="text-sm text-gray-500">Real-time truck locations with 15-minute updates</p>
                <p className="text-sm text-primary-600 mt-2 font-medium">
                  {locations.length} active trucks
                </p>
              </div>
              
              {/* Simulated truck markers positioned around the map */}
              {locations.slice(0, 3).map((location: LocationData, index) => {
                const positions = [
                  { top: '20%', left: '15%' },
                  { top: '30%', right: '20%' },
                  { bottom: '25%', left: '25%' },
                ];
                const position = positions[index] || positions[0];
                
                return (
                  <div
                    key={location.id}
                    className="absolute flex items-center space-x-2 group cursor-pointer"
                    style={position}
                  >
                    <div className={`${getStatusColor(location.load?.status || '')} text-white px-3 py-1 rounded-full text-xs font-medium shadow-lg flex items-center space-x-1`}>
                      <Truck size={12} />
                      <span>{location.load?.loadNumber || `${location.driver.firstName} ${location.driver.lastName}`}</span>
                    </div>
                    
                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-black text-white text-xs rounded py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      <div className="font-medium">{location.driver.firstName} {location.driver.lastName}</div>
                      {location.load && (
                        <>
                          <div>Load: {location.load.loadNumber}</div>
                          <div>To: {location.load.destination.name}</div>
                          <div className="flex items-center space-x-1">
                            <Clock size={10} />
                            <span>{formatTimeAgo(location.timestamp)}</span>
                          </div>
                        </>
                      )}
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-black"></div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
        
        {/* Location List */}
        {locations.length > 0 && (
          <div className="border-t border-gray-200 p-4 max-h-48 overflow-y-auto">
            <h4 className="text-sm font-medium text-gray-900 mb-3">Recent Updates</h4>
            <div className="space-y-2">
              {locations.slice(0, 5).map((location: LocationData) => (
                <div key={location.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 ${getStatusColor(location.load?.status || '')} rounded-full`}></div>
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {location.driver.firstName} {location.driver.lastName}
                      </div>
                      {location.load && (
                        <div className="text-xs text-gray-500">
                          {location.load.loadNumber} → {location.load.destination.name}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-gray-500">
                    {formatTimeAgo(location.timestamp)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
