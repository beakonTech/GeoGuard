import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import MapView from "@/components/map-view";
import LoadManagement from "@/components/load-management";
import { 
  Truck, 
  Route, 
  Clock, 
  AlertTriangle, 
  Search, 
  Filter,
  Plus,
  Download,
  Settings,
  ChevronDown,
  User,
  Fuel,
  Bed,
  TriangleAlert
} from "lucide-react";

interface DashboardStats {
  activeTrucks: number;
  inTransit: number;
  delayed: number;
  alerts: number;
}

interface Load {
  id: string;
  loadNumber: string;
  commodity: string;
  weight: string;
  origin: { name: string; location: string };
  destination: { name: string; location: string };
  assignedDriver: { firstName: string; lastName: string } | null;
  status: string;
  estimatedArrival: string;
}

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  createdAt: string;
  severity: string;
}

export default function Dashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [user, authLoading, toast]);

  // Fetch user's assigned accounts
  const { data: agentAccounts = [] } = useQuery({
    queryKey: ["/api/agent-accounts"],
    enabled: !!user && user.role === 'service_agent',
    retry: false,
  });

  // Fetch dashboard stats
  const { data: stats = { activeTrucks: 0, inTransit: 0, delayed: 0, alerts: 0 } } = useQuery({
    queryKey: ["/api/dashboard/stats", selectedAccounts.join(',')],
    enabled: !!user,
    retry: false,
  });

  // Fetch loads
  const { data: loads = [], isLoading: loadsLoading } = useQuery({
    queryKey: ["/api/loads", selectedAccounts.join(',')],
    enabled: !!user,
    retry: false,
  });

  // Fetch notifications
  const { data: notifications = [] } = useQuery({
    queryKey: ["/api/notifications", selectedAccounts.join(',')],
    enabled: !!user,
    retry: false,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch customers for account selection
  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
    enabled: !!user,
    retry: false,
  });

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const filteredLoads = loads.filter((load: Load) =>
    load.loadNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    load.commodity.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'in_transit':
        return 'bg-success-100 text-success-800';
      case 'delayed':
        return 'bg-warning-100 text-warning-800';
      case 'loading':
        return 'bg-primary-100 text-primary-800';
      case 'delivered':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'accident':
        return <TriangleAlert className="text-error-700" size={16} />;
      case 'fuel_stop':
        return <Fuel className="text-warning-600" size={16} />;
      case 'rest_break':
        return <Bed className="text-primary-600" size={16} />;
      default:
        return <AlertTriangle className="text-gray-600" size={16} />;
    }
  };

  const getNotificationBorderColor = (type: string) => {
    switch (type) {
      case 'accident':
        return 'border-error-500 bg-error-50';
      case 'fuel_stop':
        return 'border-warning-500 bg-warning-50';
      case 'rest_break':
        return 'border-primary-500 bg-primary-50';
      default:
        return 'border-gray-500 bg-gray-50';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
                  <Truck className="text-white" size={20} />
                </div>
              </div>
              <div>
                <h1 className="text-xl font-medium text-gray-900">FleetTracker</h1>
                <p className="text-sm text-gray-500">Geolocation Management</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Account Selector for Service Agents */}
              {user.role === 'service_agent' && (
                <Select
                  value={selectedAccounts.join(',')}
                  onValueChange={(value) => setSelectedAccounts(value ? value.split(',') : [])}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select Accounts" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Accounts</SelectItem>
                    {customers.map((customer: any) => (
                      <SelectItem key={customer.id} value={customer.id}>
                        {customer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              
              {/* User Profile */}
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                  <User className="text-primary-600" size={16} />
                </div>
                <div className="text-sm">
                  <div className="text-gray-900 font-medium">
                    {user.firstName} {user.lastName}
                  </div>
                  <div className="text-gray-500 capitalize">{user.role?.replace('_', ' ')}</div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => window.location.href = '/api/logout'}
                >
                  <ChevronDown size={14} />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Dashboard Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                  <Truck className="text-primary-600" size={24} />
                </div>
                <div className="ml-4">
                  <h3 className="text-2xl font-bold text-gray-900">{stats.activeTrucks}</h3>
                  <p className="text-sm text-gray-500">Active Trucks</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-success-100 rounded-lg flex items-center justify-center">
                  <Route className="text-success-600" size={24} />
                </div>
                <div className="ml-4">
                  <h3 className="text-2xl font-bold text-gray-900">{stats.inTransit}</h3>
                  <p className="text-sm text-gray-500">In Transit</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-warning-100 rounded-lg flex items-center justify-center">
                  <Clock className="text-warning-600" size={24} />
                </div>
                <div className="ml-4">
                  <h3 className="text-2xl font-bold text-gray-900">{stats.delayed}</h3>
                  <p className="text-sm text-gray-500">Delayed</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-error-100 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="text-error-700" size={24} />
                </div>
                <div className="ml-4">
                  <h3 className="text-2xl font-bold text-gray-900">{stats.alerts}</h3>
                  <p className="text-sm text-gray-500">Active Alerts</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Map View */}
          <div className="lg:col-span-2">
            <MapView selectedAccounts={selectedAccounts} />
          </div>

          {/* Active Alerts and Quick Actions */}
          <div className="space-y-6">
            {/* Active Alerts */}
            <Card>
              <CardHeader>
                <CardTitle>Active Alerts</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {notifications.slice(0, 3).map((notification: Notification) => (
                  <div
                    key={notification.id}
                    className={`flex items-start space-x-3 p-3 rounded-lg border-l-4 ${getNotificationBorderColor(notification.type)}`}
                  >
                    {getNotificationIcon(notification.type)}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800">{notification.title}</p>
                      <p className="text-sm text-gray-600">{notification.message}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(notification.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <p className="text-sm text-gray-500 text-center py-4">No active alerts</p>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            {(user.role === 'dispatcher' || user.role === 'admin') && (
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button className="w-full bg-primary-600 hover:bg-primary-700">
                    <Plus size={16} className="mr-2" />
                    Add New Load
                  </Button>
                  <Button variant="outline" className="w-full">
                    <Download size={16} className="mr-2" />
                    Export Report
                  </Button>
                  <Button variant="outline" className="w-full">
                    <Settings size={16} className="mr-2" />
                    Manage Plants
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Loads Data Table */}
        <div className="mt-8">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Active Loads</CardTitle>
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                    <Input
                      placeholder="Search loads..."
                      className="pl-10 w-64"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <Button variant="outline">
                    <Filter size={16} className="mr-2" />
                    Filter
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Load Number
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Driver
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Commodity
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Weight
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Origin
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Destination
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        ETA
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {loadsLoading ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-4 text-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                        </td>
                      </tr>
                    ) : filteredLoads.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-4 text-center text-gray-500">
                          No loads found
                        </td>
                      </tr>
                    ) : (
                      filteredLoads.map((load: Load) => (
                        <tr key={load.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">{load.loadNumber}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                                <Truck className="text-primary-600" size={12} />
                              </div>
                              <div className="text-sm text-gray-900">
                                {load.assignedDriver ? 
                                  `${load.assignedDriver.firstName} ${load.assignedDriver.lastName}` : 
                                  'Unassigned'
                                }
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {load.commodity}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {load.weight}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {load.origin?.name} - {load.origin?.location}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {load.destination?.name} - {load.destination?.location}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {load.estimatedArrival ? 
                              new Date(load.estimatedArrival).toLocaleString() : 
                              'TBD'
                            }
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <Badge className={`text-xs font-medium ${getStatusColor(load.status)}`}>
                              {load.status.replace('_', ' ').toUpperCase()}
                            </Badge>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
