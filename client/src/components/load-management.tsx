import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus, Edit, Truck } from "lucide-react";

const loadSchema = z.object({
  loadNumber: z.string().min(1, "Load number is required"),
  commodity: z.string().min(1, "Commodity is required"),
  weight: z.string().min(1, "Weight is required"),
  originId: z.string().min(1, "Origin is required"),
  destinationId: z.string().min(1, "Destination is required"),
  assignedDriverId: z.string().optional(),
  estimatedArrival: z.string().optional(),
  specialInstructions: z.string().optional(),
});

type LoadFormData = z.infer<typeof loadSchema>;

interface LoadManagementProps {
  userRole: string;
}

export default function LoadManagement({ userRole }: LoadManagementProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingLoad, setEditingLoad] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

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

  // Fetch plants
  const { data: plants = [] } = useQuery({
    queryKey: ["/api/plants"],
    retry: false,
  });

  // Fetch customers
  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
    retry: false,
  });

  // Fetch available drivers
  const { data: drivers = [] } = useQuery({
    queryKey: ["/api/drivers/available"],
    enabled: userRole === 'dispatcher' || userRole === 'admin',
    retry: false,
  });

  // Fetch loads
  const { data: loads = [], isLoading } = useQuery({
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
        description: "Load created successfully",
      });
      setIsCreateDialogOpen(false);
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

  // Update load mutation
  const updateLoadMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<LoadFormData> }) => {
      await apiRequest("PUT", `/api/loads/${id}`, data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Load updated successfully",
      });
      setEditingLoad(null);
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
    if (editingLoad) {
      updateLoadMutation.mutate({ id: editingLoad.id, data });
    } else {
      createLoadMutation.mutate(data);
    }
  };

  const startEdit = (load: any) => {
    setEditingLoad(load);
    form.reset({
      loadNumber: load.loadNumber,
      commodity: load.commodity,
      weight: load.weight.toString(),
      originId: load.originId,
      destinationId: load.destinationId,
      assignedDriverId: load.assignedDriverId || "",
      estimatedArrival: load.estimatedArrival ? new Date(load.estimatedArrival).toISOString().slice(0, 16) : "",
      specialInstructions: load.specialInstructions || "",
    });
  };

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

  if (!['dispatcher', 'admin'].includes(userRole)) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Load Management</h2>
        <Dialog open={isCreateDialogOpen || !!editingLoad} onOpenChange={(open) => {
          if (!open) {
            setIsCreateDialogOpen(false);
            setEditingLoad(null);
            form.reset();
          }
        }}>
          <DialogTrigger asChild>
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus size={16} className="mr-2" />
              Create New Load
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingLoad ? 'Edit Load' : 'Create New Load'}
              </DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="loadNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Load Number</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="LD-2024-001" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="commodity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Commodity</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Steel Coils" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="weight"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Weight (lbs)</FormLabel>
                      <FormControl>
                        <Input {...field} type="number" placeholder="25000" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="originId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Origin Plant</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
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
                        <FormLabel>Destination</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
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
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="assignedDriverId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Assigned Driver</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select driver" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="">Unassigned</SelectItem>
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
                        <FormLabel>Estimated Arrival</FormLabel>
                        <FormControl>
                          <Input {...field} type="datetime-local" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="specialInstructions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Special Instructions</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder="Any special handling instructions..." />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsCreateDialogOpen(false);
                      setEditingLoad(null);
                      form.reset();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createLoadMutation.isPending || updateLoadMutation.isPending}
                  >
                    {createLoadMutation.isPending || updateLoadMutation.isPending ? 'Saving...' : editingLoad ? 'Update' : 'Create'}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Loads Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p>Loading loads...</p>
          </div>
        ) : loads.length === 0 ? (
          <div className="col-span-full text-center py-8 text-gray-500">
            No loads found. Create your first load to get started.
          </div>
        ) : (
          loads.map((load: any) => (
            <Card key={load.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{load.loadNumber}</CardTitle>
                    <p className="text-sm text-gray-500">{load.commodity}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge className={getStatusColor(load.status)}>
                      {load.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => startEdit(load)}
                    >
                      <Edit size={14} />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2 text-sm">
                    <Truck size={14} className="text-gray-400" />
                    <span>
                      {load.assignedDriver ? 
                        `${load.assignedDriver.firstName} ${load.assignedDriver.lastName}` : 
                        'Unassigned'
                      }
                    </span>
                  </div>
                  
                  <div className="text-sm">
                    <div className="font-medium text-gray-700">Weight: {load.weight} lbs</div>
                  </div>
                  
                  <div className="text-sm space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-gray-500">From:</span>
                      <span>{load.origin?.name} - {load.origin?.location}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-gray-500">To:</span>
                      <span>{load.destination?.name} - {load.destination?.location}</span>
                    </div>
                  </div>
                  
                  {load.estimatedArrival && (
                    <div className="text-sm">
                      <span className="text-gray-500">ETA:</span>
                      <span className="ml-2">{new Date(load.estimatedArrival).toLocaleString()}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
