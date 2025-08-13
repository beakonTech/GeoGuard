import {
  users,
  plants,
  customers,
  loads,
  locationTracking,
  notifications,
  agentAccounts,
  pushSubscriptions,
  type User,
  type UpsertUser,
  type InsertUser,
  type Plant,
  type InsertPlant,
  type Customer,
  type InsertCustomer,
  type Load,
  type InsertLoad,
  type LocationTracking,
  type InsertLocationTracking,
  type Notification,
  type InsertNotification,
  type AgentAccount,
  type InsertAgentAccount,
  type PushSubscription,
  type InsertPushSubscription,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, inArray, sql } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, data: Partial<InsertUser>): Promise<User>;
  
  // Plant operations
  getAllPlants(): Promise<Plant[]>;
  createPlant(plant: InsertPlant): Promise<Plant>;
  
  // Customer operations
  getAllCustomers(): Promise<Customer[]>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  
  // Load operations
  getAllLoads(): Promise<Load[]>;
  getLoadsByCustomers(customerIds: string[]): Promise<Load[]>;
  getLoadsByDispatcher(dispatcherId: string): Promise<Load[]>;
  getLoadsByDriver(driverId: string): Promise<Load[]>;
  createLoad(load: InsertLoad): Promise<Load>;
  updateLoad(id: string, data: Partial<InsertLoad>): Promise<Load>;
  
  // Location tracking operations
  saveLocation(location: InsertLocationTracking): Promise<LocationTracking>;
  getLatestLocations(customerIds?: string[]): Promise<LocationTracking[]>;
  
  // Notification operations
  getNotificationsByCustomers(customerIds: string[]): Promise<Notification[]>;
  getNotificationsByUser(userId: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationRead(id: string): Promise<Notification>;
  
  // Agent account operations
  getAgentAccounts(agentId: string): Promise<AgentAccount[]>;
  setAgentAccounts(agentId: string, customerIds: string[]): Promise<AgentAccount[]>;
  
  // Driver operations
  getAvailableDrivers(): Promise<User[]>;
  
  // Push notification operations
  savePushSubscription(subscription: InsertPushSubscription): Promise<PushSubscription>;
  deactivatePushSubscription(userId: string, endpoint: string): Promise<void>;
  getUserPushSubscriptions(userId: string): Promise<PushSubscription[]>;
  
  // Dashboard stats
  getDashboardStats(customerIds: string[], userRole: string): Promise<{
    activeTrucks: number;
    inTransit: number;
    delayed: number;
    alerts: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations (mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Plant operations
  async getAllPlants(): Promise<Plant[]> {
    return await db.select().from(plants).orderBy(plants.name);
  }

  async createPlant(plant: InsertPlant): Promise<Plant> {
    const [newPlant] = await db.insert(plants).values(plant).returning();
    return newPlant;
  }

  // Customer operations
  async getAllCustomers(): Promise<Customer[]> {
    return await db.select().from(customers).orderBy(customers.name);
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values(customer).returning();
    return newCustomer;
  }

  // Load operations
  async getAllLoads(): Promise<Load[]> {
    return await db
      .select({
        id: loads.id,
        loadNumber: loads.loadNumber,
        commodity: loads.commodity,
        weight: loads.weight,
        status: loads.status,
        estimatedArrival: loads.estimatedArrival,
        actualArrival: loads.actualArrival,
        createdAt: loads.createdAt,
        updatedAt: loads.updatedAt,
        origin: {
          id: plants.id,
          name: plants.name,
          location: plants.location,
        },
        destination: {
          id: customers.id,
          name: customers.name,
          location: customers.location,
        },
        assignedDriver: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
        },
      })
      .from(loads)
      .leftJoin(plants, eq(loads.originId, plants.id))
      .leftJoin(customers, eq(loads.destinationId, customers.id))
      .leftJoin(users, eq(loads.assignedDriverId, users.id))
      .orderBy(desc(loads.createdAt));
  }

  async getLoadsByCustomers(customerIds: string[]): Promise<Load[]> {
    if (customerIds.length === 0) {
      return this.getAllLoads();
    }
    
    return await db
      .select({
        id: loads.id,
        loadNumber: loads.loadNumber,
        commodity: loads.commodity,
        weight: loads.weight,
        status: loads.status,
        estimatedArrival: loads.estimatedArrival,
        actualArrival: loads.actualArrival,
        createdAt: loads.createdAt,
        updatedAt: loads.updatedAt,
        origin: {
          id: plants.id,
          name: plants.name,
          location: plants.location,
        },
        destination: {
          id: customers.id,
          name: customers.name,
          location: customers.location,
        },
        assignedDriver: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
        },
      })
      .from(loads)
      .leftJoin(plants, eq(loads.originId, plants.id))
      .leftJoin(customers, eq(loads.destinationId, customers.id))
      .leftJoin(users, eq(loads.assignedDriverId, users.id))
      .where(inArray(loads.destinationId, customerIds))
      .orderBy(desc(loads.createdAt));
  }

  async getLoadsByDispatcher(dispatcherId: string): Promise<Load[]> {
    return await db
      .select({
        id: loads.id,
        loadNumber: loads.loadNumber,
        commodity: loads.commodity,
        weight: loads.weight,
        status: loads.status,
        estimatedArrival: loads.estimatedArrival,
        actualArrival: loads.actualArrival,
        createdAt: loads.createdAt,
        updatedAt: loads.updatedAt,
        origin: {
          id: plants.id,
          name: plants.name,
          location: plants.location,
        },
        destination: {
          id: customers.id,
          name: customers.name,
          location: customers.location,
        },
        assignedDriver: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
        },
      })
      .from(loads)
      .leftJoin(plants, eq(loads.originId, plants.id))
      .leftJoin(customers, eq(loads.destinationId, customers.id))
      .leftJoin(users, eq(loads.assignedDriverId, users.id))
      .where(eq(loads.dispatcherId, dispatcherId))
      .orderBy(desc(loads.createdAt));
  }

  async getLoadsByDriver(driverId: string): Promise<Load[]> {
    return await db
      .select({
        id: loads.id,
        loadNumber: loads.loadNumber,
        commodity: loads.commodity,
        weight: loads.weight,
        status: loads.status,
        estimatedArrival: loads.estimatedArrival,
        actualArrival: loads.actualArrival,
        createdAt: loads.createdAt,
        updatedAt: loads.updatedAt,
        origin: {
          id: plants.id,
          name: plants.name,
          location: plants.location,
        },
        destination: {
          id: customers.id,
          name: customers.name,
          location: customers.location,
        },
        assignedDriver: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
        },
      })
      .from(loads)
      .leftJoin(plants, eq(loads.originId, plants.id))
      .leftJoin(customers, eq(loads.destinationId, customers.id))
      .leftJoin(users, eq(loads.assignedDriverId, users.id))
      .where(eq(loads.assignedDriverId, driverId))
      .orderBy(desc(loads.createdAt));
  }

  async createLoad(load: InsertLoad): Promise<Load> {
    const [newLoad] = await db.insert(loads).values(load).returning();
    return newLoad;
  }

  async updateLoad(id: string, data: Partial<InsertLoad>): Promise<Load> {
    const [updatedLoad] = await db
      .update(loads)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(loads.id, id))
      .returning();
    return updatedLoad;
  }

  // Location tracking operations
  async saveLocation(location: InsertLocationTracking): Promise<LocationTracking> {
    const [newLocation] = await db.insert(locationTracking).values(location).returning();
    return newLocation;
  }

  async getLatestLocations(customerIds: string[] = []): Promise<LocationTracking[]> {
    const query = db
      .select({
        id: locationTracking.id,
        driverId: locationTracking.driverId,
        loadId: locationTracking.loadId,
        latitude: locationTracking.latitude,
        longitude: locationTracking.longitude,
        timestamp: locationTracking.timestamp,
        driver: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
        },
        load: {
          id: loads.id,
          loadNumber: loads.loadNumber,
          status: loads.status,
          destination: {
            id: customers.id,
            name: customers.name,
            location: customers.location,
          },
        },
      })
      .from(locationTracking)
      .innerJoin(users, eq(locationTracking.driverId, users.id))
      .leftJoin(loads, eq(locationTracking.loadId, loads.id))
      .leftJoin(customers, eq(loads.destinationId, customers.id))
      .orderBy(desc(locationTracking.timestamp))
      .limit(50);

    if (customerIds.length > 0) {
      return await query.where(inArray(loads.destinationId, customerIds));
    }

    return await query;
  }

  // Notification operations
  async getNotificationsByCustomers(customerIds: string[]): Promise<Notification[]> {
    if (customerIds.length === 0) {
      return await db
        .select()
        .from(notifications)
        .orderBy(desc(notifications.createdAt))
        .limit(100);
    }

    return await db
      .select()
      .from(notifications)
      .innerJoin(loads, eq(notifications.loadId, loads.id))
      .where(inArray(loads.destinationId, customerIds))
      .orderBy(desc(notifications.createdAt))
      .limit(100);
  }

  async getNotificationsByUser(userId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.driverId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db.insert(notifications).values(notification).returning();
    return newNotification;
  }

  async markNotificationRead(id: string): Promise<Notification> {
    const [updatedNotification] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id))
      .returning();
    return updatedNotification;
  }

  // Agent account operations
  async getAgentAccounts(agentId: string): Promise<AgentAccount[]> {
    return await db
      .select()
      .from(agentAccounts)
      .where(eq(agentAccounts.agentId, agentId));
  }

  async setAgentAccounts(agentId: string, customerIds: string[]): Promise<AgentAccount[]> {
    // Delete existing assignments
    await db.delete(agentAccounts).where(eq(agentAccounts.agentId, agentId));

    // Insert new assignments
    if (customerIds.length > 0) {
      const assignments = customerIds.map(customerId => ({
        agentId,
        customerId,
      }));
      
      return await db.insert(agentAccounts).values(assignments).returning();
    }

    return [];
  }

  // Driver operations
  async getAvailableDrivers(): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(and(
        eq(users.role, 'driver'),
        eq(users.isActive, true)
      ))
      .orderBy(users.firstName, users.lastName);
  }

  // Push notification operations
  async savePushSubscription(subscription: InsertPushSubscription): Promise<PushSubscription> {
    // Check if subscription already exists
    const existing = await db
      .select()
      .from(pushSubscriptions)
      .where(
        and(
          eq(pushSubscriptions.userId, subscription.userId),
          eq(pushSubscriptions.endpoint, subscription.endpoint)
        )
      );

    if (existing.length > 0) {
      // Update existing subscription
      const [updated] = await db
        .update(pushSubscriptions)
        .set({
          ...subscription,
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(pushSubscriptions.id, existing[0].id))
        .returning();
      return updated;
    } else {
      // Create new subscription
      const [newSubscription] = await db
        .insert(pushSubscriptions)
        .values(subscription)
        .returning();
      return newSubscription;
    }
  }

  async deactivatePushSubscription(userId: string, endpoint: string): Promise<void> {
    await db
      .update(pushSubscriptions)
      .set({ isActive: false, updatedAt: new Date() })
      .where(
        and(
          eq(pushSubscriptions.userId, userId),
          eq(pushSubscriptions.endpoint, endpoint)
        )
      );
  }

  async getUserPushSubscriptions(userId: string): Promise<PushSubscription[]> {
    return await db
      .select()
      .from(pushSubscriptions)
      .where(
        and(
          eq(pushSubscriptions.userId, userId),
          eq(pushSubscriptions.isActive, true)
        )
      );
  }

  // Dashboard stats
  async getDashboardStats(customerIds: string[], userRole: string): Promise<{
    activeTrucks: number;
    inTransit: number;
    delayed: number;
    alerts: number;
  }> {
    let loadsQuery = db.select().from(loads);
    let notificationsQuery = db.select().from(notifications);

    if (userRole === 'service_agent' && customerIds.length > 0) {
      loadsQuery = loadsQuery.where(inArray(loads.destinationId, customerIds));
      notificationsQuery = notificationsQuery
        .innerJoin(loads, eq(notifications.loadId, loads.id))
        .where(inArray(loads.destinationId, customerIds));
    }

    const [activeLoads, allNotifications] = await Promise.all([
      loadsQuery.where(inArray(loads.status, ['assigned', 'loading', 'in_transit', 'delayed'])),
      notificationsQuery.where(eq(notifications.isRead, false)),
    ]);

    const activeTrucks = new Set(activeLoads.map(load => load.assignedDriverId).filter(Boolean)).size;
    const inTransit = activeLoads.filter(load => load.status === 'in_transit').length;
    const delayed = activeLoads.filter(load => load.status === 'delayed').length;
    const alerts = allNotifications.length;

    return {
      activeTrucks,
      inTransit,
      delayed,
      alerts,
    };
  }
}

export const storage = new DatabaseStorage();
