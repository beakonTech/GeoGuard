import { sql, relations } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  decimal,
  integer,
  boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role", { enum: ["service_agent", "dispatcher", "driver", "admin"] }).notNull().default("service_agent"),
  company: varchar("company"),
  phone: varchar("phone"),
  driverLicenseUrl: varchar("driver_license_url"),
  truckPlatesUrl: varchar("truck_plates_url"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Plants/Origins table
export const plants = pgTable("plants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  location: varchar("location").notNull(),
  address: text("address"),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Customer facilities/Destinations table  
export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  location: varchar("location").notNull(),
  address: text("address"),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  contactInfo: varchar("contact_info"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Loads table
export const loads = pgTable("loads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  loadNumber: varchar("load_number").notNull().unique(),
  commodity: varchar("commodity").notNull(),
  weight: decimal("weight", { precision: 8, scale: 2 }).notNull(),
  originId: varchar("origin_id").references(() => plants.id),
  destinationId: varchar("destination_id").references(() => customers.id),
  assignedDriverId: varchar("assigned_driver_id").references(() => users.id),
  dispatcherId: varchar("dispatcher_id").references(() => users.id),
  status: varchar("status", { 
    enum: ["pending", "assigned", "in_progress", "loading", "in_transit", "delayed", "delivered", "cancelled"] 
  }).default("pending"),
  estimatedArrival: timestamp("estimated_arrival"),
  actualArrival: timestamp("actual_arrival"),
  ticketPhotoUrl: varchar("ticket_photo_url"),
  specialInstructions: text("special_instructions"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Location tracking table
export const locationTracking = pgTable("location_tracking", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  driverId: varchar("driver_id").references(() => users.id).notNull(),
  loadId: varchar("load_id").references(() => loads.id),
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  accuracy: decimal("accuracy", { precision: 6, scale: 2 }),
  speed: decimal("speed", { precision: 5, scale: 2 }),
  heading: decimal("heading", { precision: 5, scale: 2 }),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  isOffline: boolean("is_offline").default(false),
});

// Notifications/Alerts table
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  loadId: varchar("load_id").references(() => loads.id),
  driverId: varchar("driver_id").references(() => users.id),
  type: varchar("type", { 
    enum: ["accident", "fuel_stop", "rest_break", "delay", "arrival", "departure", "system"] 
  }).notNull(),
  title: varchar("title").notNull(),
  message: text("message").notNull(),
  severity: varchar("severity", { enum: ["low", "medium", "high", "critical"] }).default("medium"),
  isRead: boolean("is_read").default(false),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Service agent account assignments
export const agentAccounts = pgTable("agent_accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  agentId: varchar("agent_id").references(() => users.id).notNull(),
  customerId: varchar("customer_id").references(() => customers.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Push notification subscriptions
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  endpoint: text("endpoint").notNull(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  assignedLoads: many(loads, { relationName: "driverLoads" }),
  dispatchedLoads: many(loads, { relationName: "dispatcherLoads" }),
  locationHistory: many(locationTracking),
  notifications: many(notifications),
  agentAccounts: many(agentAccounts),
  pushSubscriptions: many(pushSubscriptions),
}));

export const loadsRelations = relations(loads, ({ one, many }) => ({
  origin: one(plants, { fields: [loads.originId], references: [plants.id] }),
  destination: one(customers, { fields: [loads.destinationId], references: [customers.id] }),
  assignedDriver: one(users, { fields: [loads.assignedDriverId], references: [users.id], relationName: "driverLoads" }),
  dispatcher: one(users, { fields: [loads.dispatcherId], references: [users.id], relationName: "dispatcherLoads" }),
  locationTracking: many(locationTracking),
  notifications: many(notifications),
}));

export const plantsRelations = relations(plants, ({ many }) => ({
  loads: many(loads),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  loads: many(loads),
  agentAccounts: many(agentAccounts),
}));

export const locationTrackingRelations = relations(locationTracking, ({ one }) => ({
  driver: one(users, { fields: [locationTracking.driverId], references: [users.id] }),
  load: one(loads, { fields: [locationTracking.loadId], references: [loads.id] }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  load: one(loads, { fields: [notifications.loadId], references: [loads.id] }),
  driver: one(users, { fields: [notifications.driverId], references: [users.id] }),
}));

export const agentAccountsRelations = relations(agentAccounts, ({ one }) => ({
  agent: one(users, { fields: [agentAccounts.agentId], references: [users.id] }),
  customer: one(customers, { fields: [agentAccounts.customerId], references: [customers.id] }),
}));

export const pushSubscriptionsRelations = relations(pushSubscriptions, ({ one }) => ({
  user: one(users, { fields: [pushSubscriptions.userId], references: [users.id] }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPlantSchema = createInsertSchema(plants).omit({
  id: true,
  createdAt: true,
});

export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
});

export const insertLoadSchema = createInsertSchema(loads).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLocationTrackingSchema = createInsertSchema(locationTracking).omit({
  id: true,
  timestamp: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export const insertAgentAccountSchema = createInsertSchema(agentAccounts).omit({
  id: true,
  createdAt: true,
});

export const insertPushSubscriptionSchema = createInsertSchema(pushSubscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Plant = typeof plants.$inferSelect;
export type InsertPlant = z.infer<typeof insertPlantSchema>;
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Load = typeof loads.$inferSelect;
export type InsertLoad = z.infer<typeof insertLoadSchema>;
export type LocationTracking = typeof locationTracking.$inferSelect;
export type InsertLocationTracking = z.infer<typeof insertLocationTrackingSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type AgentAccount = typeof agentAccounts.$inferSelect;
export type InsertAgentAccount = z.infer<typeof insertAgentAccountSchema>;
export type PushSubscription = typeof pushSubscriptions.$inferSelect;
export type InsertPushSubscription = z.infer<typeof insertPushSubscriptionSchema>;
