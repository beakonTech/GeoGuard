# FleetTracker - Geolocation Fleet Management System

## Overview

FleetTracker is a comprehensive geolocation service for truck fleet management consisting of two main applications: a web-based dashboard for service agents and dispatchers, and a mobile application for drivers. The system provides real-time GPS tracking, load management, route optimization, and communication between dispatchers and drivers.

The web dashboard allows service agents to monitor truck locations with 15-minute GPS updates, manage customer accounts, assign loads, and track delivery progress. The mobile application enables drivers to receive load assignments, send location updates, report incidents, and communicate delivery status.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React + TypeScript**: Modern React application using TypeScript for type safety
- **Vite**: Fast build tool and development server with hot module replacement
- **Wouter**: Lightweight client-side routing library for navigation
- **TanStack Query**: Server state management with caching, synchronization, and background updates
- **shadcn/ui + Radix UI**: Component library built on Radix primitives with Tailwind CSS styling
- **React Hook Form + Zod**: Form management with schema validation

### Backend Architecture
- **Express.js**: RESTful API server with middleware for logging, error handling, and request processing
- **Node.js with ES Modules**: Modern JavaScript runtime using native ES module syntax
- **Session-based Authentication**: Secure session management with PostgreSQL session storage
- **Role-based Access Control**: Four user roles (service_agent, dispatcher, driver, admin) with different permissions
- **RESTful API Design**: Clean API endpoints for user management, load operations, location tracking, and notifications

### Database Architecture
- **PostgreSQL**: Primary database using Neon serverless PostgreSQL
- **Drizzle ORM**: Type-safe database operations with schema-first approach
- **Database Schema**: Comprehensive schema including users, plants, customers, loads, location tracking, notifications, and agent account relationships
- **Connection Pooling**: Efficient database connections using Neon's connection pooling

### Authentication System
- **Replit OIDC Integration**: OAuth-based authentication using Replit's identity provider
- **Passport.js Strategy**: OIDC strategy for handling authentication flows
- **Session Management**: Secure session storage in PostgreSQL with configurable TTL
- **User Profile Management**: Automatic user creation and profile updates from OIDC claims

### Real-time Features
- **Google Maps Integration**: Interactive map visualization with real-time truck locations and custom markers
- **Location Tracking**: GPS coordinate storage with timestamp and driver association
- **Periodic Updates**: 15-minute interval updates for location data
- **Push Notifications**: Browser-based push notifications with service worker support for real-time alerts
- **Notification System**: Event-driven notifications for load status, delays, incidents, and arrivals
- **Dashboard Refresh**: Automatic data refresh on the dashboard for real-time monitoring

### Mobile-First Design
- **Responsive UI**: Mobile-optimized interface with device-specific layouts
- **Progressive Web App**: Web-based mobile interface accessible through browsers
- **Geolocation API**: Browser-based GPS tracking for driver location updates
- **Offline Capability**: Local storage for data persistence during network interruptions

### Data Management
- **Load Management**: Complete load lifecycle from creation to delivery completion
- **Customer Accounts**: Multi-tenant support with agent-to-customer account assignments
- **Plant/Destination Management**: Origin and destination location management with geofencing capabilities
- **Driver Pool**: Available driver management and automatic load assignment

### Security Features
- **HTTPS Enforcement**: Secure communication with SSL/TLS
- **CORS Configuration**: Proper cross-origin resource sharing setup
- **Input Validation**: Comprehensive request validation using Zod schemas
- **SQL Injection Prevention**: Parameterized queries through Drizzle ORM
- **Authentication Middleware**: Protected routes requiring valid authentication

## External Dependencies

### Database Services
- **Neon PostgreSQL**: Serverless PostgreSQL database with connection pooling and automatic scaling
- **Drizzle Kit**: Database migration and schema management tools

### Authentication Provider
- **Replit OIDC**: OAuth 2.0/OpenID Connect identity provider for user authentication and profile management

### Mapping and Location Services
- **Google Maps JavaScript API**: Interactive map visualization with custom markers for real-time truck tracking
- **Google Places API**: Enhanced location search and geocoding capabilities
- **Browser Geolocation API**: GPS coordinate access for real-time driver location updates

### Notification Services
- **Web Push API**: Browser-based push notifications with VAPID authentication
- **Service Worker**: Background script for handling push notifications and offline capabilities
- **Notification API**: Native browser notification display and interaction handling

### Development Tools
- **Replit Development Environment**: Cloud-based IDE with integrated deployment and runtime error handling
- **Vite Development Server**: Fast development server with hot module replacement and cartographer plugin for Replit integration

### UI Component Libraries
- **Radix UI**: Unstyled, accessible component primitives for building the design system
- **Tailwind CSS**: Utility-first CSS framework for responsive design and theming
- **Lucide React**: Icon library providing consistent iconography across the application

### Form and Data Management
- **React Hook Form**: Performant form library with minimal re-renders
- **Zod**: TypeScript-first schema validation for runtime type checking
- **TanStack Query**: Server state management with intelligent caching and background synchronization

### Styling and Theming
- **Class Variance Authority**: Type-safe variant styling for component libraries
- **clsx & tailwind-merge**: Utility functions for conditional CSS class composition
- **CSS Variables**: Custom color theming system with light/dark mode support