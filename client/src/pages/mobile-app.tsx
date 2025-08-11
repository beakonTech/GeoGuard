import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MobileDriverInterface from "@/components/mobile-driver-interface";
import MobileDispatcherInterface from "@/components/mobile-dispatcher-interface";
import { Smartphone, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function MobileApp() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(
    user?.role === 'driver' ? 'driver' : user?.role === 'dispatcher' ? 'dispatcher' : 'driver'
  );

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <Button variant="ghost" size="sm">
                  <ArrowLeft size={16} className="mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div className="flex items-center space-x-2">
                <Smartphone className="text-primary-600" size={20} />
                <h1 className="text-xl font-semibold">Mobile Interface</h1>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto">
          {/* Mobile Device Frame */}
          <div className="bg-gray-800 rounded-3xl p-3 shadow-2xl">
            <div className="bg-black rounded-2xl p-1">
              <div className="bg-white rounded-2xl overflow-hidden" style={{ height: '640px' }}>
                
                {/* Role-based Interface */}
                {user.role === 'driver' ? (
                  <MobileDriverInterface />
                ) : user.role === 'dispatcher' ? (
                  <MobileDispatcherInterface />
                ) : (
                  /* Demo interface for other roles */
                  <div className="h-full">
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
                      <div className="bg-primary-600 text-white p-4">
                        <h2 className="text-lg font-semibold">FleetTracker Mobile</h2>
                        <TabsList className="mt-2 bg-primary-700">
                          <TabsTrigger value="driver" className="text-white data-[state=active]:bg-white data-[state=active]:text-primary-600">
                            Driver View
                          </TabsTrigger>
                          <TabsTrigger value="dispatcher" className="text-white data-[state=active]:bg-white data-[state=active]:text-primary-600">
                            Dispatcher View
                          </TabsTrigger>
                        </TabsList>
                      </div>
                      
                      <div className="flex-1 overflow-hidden">
                        <TabsContent value="driver" className="h-full m-0">
                          <MobileDriverInterface />
                        </TabsContent>
                        
                        <TabsContent value="dispatcher" className="h-full m-0">
                          <MobileDispatcherInterface />
                        </TabsContent>
                      </div>
                    </Tabs>
                  </div>
                )}
                
              </div>
            </div>
          </div>
          
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600 mb-2">
              Mobile interface optimized for {user.role === 'driver' ? 'drivers' : user.role === 'dispatcher' ? 'dispatchers' : 'mobile users'}
            </p>
            <div className="flex justify-center space-x-4 text-xs text-gray-500">
              <span>• Real-time GPS tracking</span>
              <span>• Offline capability</span>
              <span>• Push notifications</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
