import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertLoadSchema, insertLocationTrackingSchema, insertNotificationSchema, insertPlantSchema, insertCustomerSchema, insertPushSubscriptionSchema } from "@shared/schema";
import { z } from "zod";
import { PushNotificationService } from "./push-notifications";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User management routes
  app.put('/api/users/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const updateData = req.body;
      const user = await storage.updateUser(userId, updateData);
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // Load management routes
  app.get('/api/loads', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      let loads;
      if (user.role === 'admin') {
        loads = await storage.getAllLoads();
      } else if (user.role === 'service_agent') {
        const customerIds = req.query.customerIds ? req.query.customerIds.split(',') : [];
        loads = await storage.getLoadsByCustomers(customerIds);
      } else if (user.role === 'dispatcher') {
        loads = await storage.getLoadsByDispatcher(userId);
      } else if (user.role === 'driver') {
        loads = await storage.getLoadsByDriver(userId);
      } else {
        loads = [];
      }
      
      res.json(loads);
    } catch (error) {
      console.error("Error fetching loads:", error);
      res.status(500).json({ message: "Failed to fetch loads" });
    }
  });

  app.post('/api/loads', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || (user.role !== 'dispatcher' && user.role !== 'admin')) {
        return res.status(403).json({ message: "Unauthorized to create loads" });
      }

      const loadData = insertLoadSchema.parse(req.body);
      const load = await storage.createLoad({ ...loadData, dispatcherId: userId });
      res.json(load);
    } catch (error) {
      console.error("Error creating load:", error);
      res.status(500).json({ message: "Failed to create load" });
    }
  });

  app.put('/api/loads/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const loadId = req.params.id;
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const updateData = req.body;
      const load = await storage.updateLoad(loadId, updateData);
      res.json(load);
    } catch (error) {
      console.error("Error updating load:", error);
      res.status(500).json({ message: "Failed to update load" });
    }
  });

  // Location tracking routes
  app.post('/api/location', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'driver') {
        return res.status(403).json({ message: "Unauthorized to submit location" });
      }

      const locationData = insertLocationTrackingSchema.parse({
        ...req.body,
        driverId: userId,
      });
      
      const location = await storage.saveLocation(locationData);
      res.json(location);
    } catch (error) {
      console.error("Error saving location:", error);
      res.status(500).json({ message: "Failed to save location" });
    }
  });

  app.get('/api/location/latest', isAuthenticated, async (req: any, res) => {
    try {
      const customerIds = req.query.customerIds ? req.query.customerIds.split(',') : [];
      const locations = await storage.getLatestLocations(customerIds);
      res.json(locations);
    } catch (error) {
      console.error("Error fetching locations:", error);
      res.status(500).json({ message: "Failed to fetch locations" });
    }
  });

  // Notification routes
  app.get('/api/notifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      let notifications;
      if (user.role === 'service_agent' || user.role === 'admin') {
        const customerIds = req.query.customerIds ? req.query.customerIds.split(',') : [];
        notifications = await storage.getNotificationsByCustomers(customerIds);
      } else {
        notifications = await storage.getNotificationsByUser(userId);
      }
      
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.post('/api/notifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'driver') {
        return res.status(403).json({ message: "Unauthorized to create notifications" });
      }

      const notificationData = insertNotificationSchema.parse({
        ...req.body,
        driverId: userId,
      });
      
      const notification = await storage.createNotification(notificationData);
      res.json(notification);
    } catch (error) {
      console.error("Error creating notification:", error);
      res.status(500).json({ message: "Failed to create notification" });
    }
  });

  app.put('/api/notifications/:id/read', isAuthenticated, async (req: any, res) => {
    try {
      const notificationId = req.params.id;
      const notification = await storage.markNotificationRead(notificationId);
      res.json(notification);
    } catch (error) {
      console.error("Error updating notification:", error);
      res.status(500).json({ message: "Failed to update notification" });
    }
  });

  // Plants management routes
  app.get('/api/plants', isAuthenticated, async (req, res) => {
    try {
      const plants = await storage.getAllPlants();
      res.json(plants);
    } catch (error) {
      console.error("Error fetching plants:", error);
      res.status(500).json({ message: "Failed to fetch plants" });
    }
  });

  app.post('/api/plants', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || (user.role !== 'admin' && user.role !== 'dispatcher')) {
        return res.status(403).json({ message: "Unauthorized to create plants" });
      }

      const plantData = insertPlantSchema.parse(req.body);
      const plant = await storage.createPlant(plantData);
      res.json(plant);
    } catch (error) {
      console.error("Error creating plant:", error);
      res.status(500).json({ message: "Failed to create plant" });
    }
  });

  // Customer management routes
  app.get('/api/customers', isAuthenticated, async (req, res) => {
    try {
      const customers = await storage.getAllCustomers();
      res.json(customers);
    } catch (error) {
      console.error("Error fetching customers:", error);
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });

  app.post('/api/customers', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || (user.role !== 'admin' && user.role !== 'dispatcher')) {
        return res.status(403).json({ message: "Unauthorized to create customers" });
      }

      const customerData = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer(customerData);
      res.json(customer);
    } catch (error) {
      console.error("Error creating customer:", error);
      res.status(500).json({ message: "Failed to create customer" });
    }
  });

  // Agent account assignments
  app.get('/api/agent-accounts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const accounts = await storage.getAgentAccounts(userId);
      res.json(accounts);
    } catch (error) {
      console.error("Error fetching agent accounts:", error);
      res.status(500).json({ message: "Failed to fetch agent accounts" });
    }
  });

  app.post('/api/agent-accounts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || (user.role !== 'admin' && user.role !== 'service_agent')) {
        return res.status(403).json({ message: "Unauthorized to manage agent accounts" });
      }

      const { customerIds } = req.body;
      const accounts = await storage.setAgentAccounts(userId, customerIds);
      res.json(accounts);
    } catch (error) {
      console.error("Error setting agent accounts:", error);
      res.status(500).json({ message: "Failed to set agent accounts" });
    }
  });

  // Driver availability
  app.get('/api/drivers/available', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || (user.role !== 'dispatcher' && user.role !== 'admin')) {
        return res.status(403).json({ message: "Unauthorized to view drivers" });
      }

      const drivers = await storage.getAvailableDrivers();
      res.json(drivers);
    } catch (error) {
      console.error("Error fetching available drivers:", error);
      res.status(500).json({ message: "Failed to fetch available drivers" });
    }
  });

  // Dashboard stats
  app.get('/api/dashboard/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const customerIds = req.query.customerIds ? req.query.customerIds.split(',') : [];
      const stats = await storage.getDashboardStats(customerIds, user.role);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Push notification routes
  app.post('/api/push/subscribe', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { subscription, userAgent } = req.body;
      
      const subscriptionData = insertPushSubscriptionSchema.parse({
        userId,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        userAgent,
      });
      
      const savedSubscription = await storage.savePushSubscription(subscriptionData);
      res.json({ success: true, subscription: savedSubscription });
    } catch (error) {
      console.error("Error subscribing to push notifications:", error);
      res.status(500).json({ message: "Failed to subscribe to push notifications" });
    }
  });

  app.post('/api/push/unsubscribe', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { endpoint } = req.body;
      
      await storage.deactivatePushSubscription(userId, endpoint);
      res.json({ success: true });
    } catch (error) {
      console.error("Error unsubscribing from push notifications:", error);
      res.status(500).json({ message: "Failed to unsubscribe from push notifications" });
    }
  });

  app.post('/api/push/test', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      await PushNotificationService.sendNotificationToUser(userId, {
        title: 'FleetTracker Test',
        body: 'Push notifications are working correctly!',
        icon: '/icons/truck-icon.png',
        data: {
          type: 'test',
          timestamp: new Date().toISOString(),
        },
      });
      
      res.json({ success: true, message: 'Test notification sent' });
    } catch (error) {
      console.error("Error sending test notification:", error);
      res.status(500).json({ message: "Failed to send test notification" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
