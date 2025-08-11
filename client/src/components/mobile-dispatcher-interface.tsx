import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Plus, 
  Truck, 
  User, 
  MapPin, 
  Flag, 
  Clock,
  CheckCircle,
  AlertCircle
} from "lucide-react";

const loadSchema = z.object({
  loadNumber: z.string().min(1, "Load number is required"),
  commodity: z.string().min(1, "Commodity is required"),
  weight: z.string().min(1, "Weight is required"),
  originId: z.string().min(1, "Origin is required"),
  destinationId: z.string().min(1, "Destination is required"),
  assignedDriverId: z.string().min(1, "Driver is required"),
  estimatedArrival: z.string().optional(),
  specialInstructions: z.string().optional(),
});

type LoadFormData = z.infer<typeof loadSchema>;

export default function MobileDispatcherInterface() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);

  const form = useForm<LoadFormData>({
    resolver: zodResolver(loadSchema),
    defaultValues: {
      loadNumber: "",
      commodity: "",
      weight: "",
      originId: "",
      destinationId: "",
      assignedDriverId: "",
      estimatedArrival: "",
      specialInstructions: "",
    },
  });

  // Fetch data
  const { data: plants = [] } = useQuery({
    queryKey: ["/api/plants"],
    retry: false,
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
    retry: false,
  });

  const { data: drivers = [] } = useQuery({
    queryKey: ["/api/drivers/available"],
    retry: false,
  });

  const { data: loads = [] } = useQuery({
    queryKey: ["/api/loads"],
    retry: false,
  });

  // Create load mutation
  const createLoadMutation = useMutation({
    mutationFn: async (data: LoadFormData) => {
      await apiRequest("POST", "/api/loads", data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Load assigned successfully",
      });
      setShowCreateForm(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/loads"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: LoadFormData) => {
    createLoadMutation.mutate(data);
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'assigned':
        return 'bg-blue-100 text-blue-800';
      case 'in_transit':
        return 'bg-success-100 text-success-800';
      case 'loading':
        return 'bg-warning-100 text-warning-800';
      case 'delivered':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!user || user.role !== 'dispatcher') {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-500">Dispatcher access only</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="bg-primary-600 text-white px-6 py-4">
        <h2 className="text-lg font-semibold">FleetTracker Dispatch</h2>
      </div>

      <div className="flex-1 overflow-y-auto">
        <Tabs defaultValue="loads" className="h-full">
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="loads">Active Loads</TabsTrigger>
            <TabsTrigger value="drivers">Drivers</TabsTrigger>
            <TabsTrigger value="create">New Load</TabsTrigger>
          </TabsList>
          
          <TabsContent value="loads" className="p-4 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold">Active Loads</h3>
              <Badge variant="outline">{loads.length} total</Badge>
            </div>
            
            <div className="space-y-3">
              {loads.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Truck className="mx-auto mb-2" size={32} />
                  <p className="text-sm">No active loads</p>
                </div>
              ) : (
                loads.map((load: any) => (
                  <Card key={load.id} className="border-l-4 border-primary-500">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-medium text-sm">{load.loadNumber}</h4>
                          <p className="text-xs text-gray-500">{load.commodity}</p>
                        </div>
                        <Badge className={getStatusColor(load.status)}>
                          {load.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                      
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center space-x-2">
                          <User size={12} className="text-gray-400" />
                          <span>
                            {load.assignedDriver ? 
                              `${load.assignedDriver.firstName} ${load.assignedDriver.lastName}` : 
                              'Unassigned'
                            }
                          </span>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <MapPin size={12} className="text-success-600" />
                          <span>{load.origin?.name}</span>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <Flag size={12} className="text-error-600" />
                          <span>{load.destination?.name}</span>
                        </div>
                        
                        {load.estimatedArrival && (
                          <div className="flex items-center space-x-2">
                            <Clock size={12} className="text-gray-400" />
                            <span>{new Date(load.estimatedArrival).toLocaleString()}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="drivers" className="p-4 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold">Available Drivers</h3>
              <Badge variant="outline">{drivers.length} available</Badge>
            </div>
            
            <div className="space-y-3">
              {drivers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <User className="mx-auto mb-2" size={32} />
                  <p className="text-sm">No available drivers</p>
                </div>
              ) : (
                drivers.map((driver: any) => (
                  <Card key={driver.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                          <User size={16} className="text-primary-600" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-sm">
                            {driver.firstName} {driver.lastName}
                          </h4>
                          <p className="text-xs text-gray-500">
                            ID: {driver.id.slice(-6)} • {driver.phone}
                          </p>
                          <div className="flex items-center space-x-2 mt-1">
                            <CheckCircle size={12} className="text-success-600" />
                            <span className="text-xs text-success-600 font-medium">Available</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="create" className="p-4">
            <div className="space-y-4">
              <h3 className="font-semibold">Create New Load</h3>
              
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="loadNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Load Number</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="LD-2024-001" className="text-sm" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="commodity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Commodity</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Steel Coils" className="text-sm" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="weight"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Weight (lbs)</FormLabel>
                          <FormControl>
                            <Input {...field} type="number" placeholder="25000" className="text-sm" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="originId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Origin Plant</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="text-sm">
                              <SelectValue placeholder="Select origin" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {plants.map((plant: any) => (
                              <SelectItem key={plant.id} value={plant.id}>
                                {plant.name} - {plant.location}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="destinationId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Destination</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="text-sm">
                              <SelectValue placeholder="Select destination" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {customers.map((customer: any) => (
                              <SelectItem key={customer.id} value={customer.id}>
                                {customer.name} - {customer.location}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="assignedDriverId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Assign to Driver</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="text-sm">
                              <SelectValue placeholder="Select driver" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {drivers.map((driver: any) => (
                              <SelectItem key={driver.id} value={driver.id}>
                                {driver.firstName} {driver.lastName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="estimatedArrival"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Estimated Arrival</FormLabel>
                        <FormControl>
                          <Input {...field} type="datetime-local" className="text-sm" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="specialInstructions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Special Instructions</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="Any special instructions..." className="text-sm" rows={3} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={createLoadMutation.isPending}
                  >
                    {createLoadMutation.isPending ? 'Creating...' : 'Assign Load'}
                  </Button>
                </form>
              </Form>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
