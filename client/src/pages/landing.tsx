import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Truck, MapPin, Clock, Shield } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center mb-6">
            <div className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center mr-4">
              <Truck className="text-white text-2xl" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900">FleetTracker</h1>
          </div>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Advanced geolocation management system for truck fleet operations. 
            Real-time tracking, load management, and driver coordination in one platform.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardHeader>
              <MapPin className="w-12 h-12 text-primary-600 mx-auto mb-4" />
              <CardTitle className="text-lg">Real-time Tracking</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Monitor truck locations with 15-minute GPS updates and interactive mapping.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardHeader>
              <Clock className="w-12 h-12 text-success-600 mx-auto mb-4" />
              <CardTitle className="text-lg">Load Management</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Assign loads, track commodities, and manage delivery schedules efficiently.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardHeader>
              <Shield className="w-12 h-12 text-warning-600 mx-auto mb-4" />
              <CardTitle className="text-lg">Safety Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Instant notifications for accidents, delays, and route updates.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardHeader>
              <Truck className="w-12 h-12 text-error-700 mx-auto mb-4" />
              <CardTitle className="text-lg">Driver Interface</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Mobile-optimized interface for drivers with offline capability.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="text-center">
          <Card className="max-w-lg mx-auto">
            <CardHeader>
              <CardTitle className="text-2xl">Get Started</CardTitle>
              <p className="text-gray-600">
                Access your fleet management dashboard with your authorized account.
              </p>
            </CardHeader>
            <CardContent>
              <Button 
                size="lg" 
                className="w-full bg-primary-600 hover:bg-primary-700"
                onClick={() => window.location.href = '/api/login'}
              >
                Sign In to Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Role Information */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-primary-600">Service Agents</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Monitor assigned customer accounts</li>
                <li>• Real-time truck location tracking</li>
                <li>• Load status and ETA monitoring</li>
                <li>• Alert management and notifications</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-success-600">Dispatchers</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Create and assign loads to drivers</li>
                <li>• Manage driver pool and availability</li>
                <li>• Upload origin tickets and documentation</li>
                <li>• Coordinate pickup and delivery schedules</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-warning-600">Drivers</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• View assigned loads and routes</li>
                <li>• Start/stop trip tracking</li>
                <li>• Report stops, delays, and incidents</li>
                <li>• Automatic GPS location sharing</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
