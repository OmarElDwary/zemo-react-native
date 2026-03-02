# Zemo - Replit Agent Guide

## Overview

Zemo is a cross-platform transportation coordination app built with Expo (React Native) and an Express.js backend server. The app organizes group trips with multi-stop routes, trip-level role-based access (organizer/driver/passenger per-trip), and flexible driver coordination. Features phone-based authentication, tab-based interface, and a 9-step trip creation wizard.

### Create Trip Wizard (9 Steps)
1. **Trip Details** - Name (optional) + type (one-way / round trip)
2. **Pickup Hub** - Search input, "Pin on Map" area, recently used hubs
3. **Drop-off Hub** - Same layout as pickup hub
4. **Stop Points** - Add intermediate stops (pickup for riders without app, rest stops). Optional step.
5. **Vehicles** - Select one or more vehicles
6. **Drivers** - Assign each driver to a vehicle + route segment (from/to). Expandable assignment panels. Supports multi-driver trips with different segments, and round-trip with split drivers (one outbound, one return).
7. **Schedule** - Start Now, Schedule, Recurring, or Draft
8. **Join Code** - Generated trip code with copy/share options
9. **Review** - Summary of all selections including route with stops, driver assignments

### Join Trip Flow
1. User enters join code on join-trip screen
2. App looks up trip via `GET /api/trips/lookup?code=X`
3. User enters their pickup/dropoff locations
4. App submits join request via `POST /api/trips/:id/join-request`
5. Organizer sees pending requests on trip detail page
6. Organizer can accept/reject via `POST /api/join-requests/:id/accept` or `/reject`

### Key Data Structures
- **Trip**: `{ id, name, type, pickupHub, dropoffHub, stopPoints, vehicles, driverAssignments, scheduleType, scheduleDate, scheduleTime, endTime, returnTime, returnEndTime, joinCode, organizerPhone, organizerName, createdAt }`
- **JoinRequest**: `{ id, tripId, requesterPhone, requesterName, pickup, dropoff, status: "pending" | "accepted" | "rejected", createdAt }`
- **StopPoint**: `{ id, name, type: "pickup" | "dropoff" | "rest", riderFirstName, riderLastName, riderPhone, order }`
- **DriverAssignment**: `{ id, driverPhone, vehicleId, segmentFrom, segmentTo }`
- Route segments derived from: pickupHub + stopPoints + dropoffHub

### API Endpoints
- `GET /api/my-trips?phone=X` - Get all trips for a user (organizer/driver/rider)
- `GET /api/trips/:id` - Get trip details with join requests
- `POST /api/trips` - Create a new trip
- `GET /api/trips/lookup?code=X` - Look up trip by join code
- `POST /api/trips/:id/join-request` - Submit join request
- `POST /api/join-requests/:id/accept` - Accept join request
- `POST /api/join-requests/:id/reject` - Reject join request
- `PATCH /api/trips/:id/vehicles/:vehicleId` - Update vehicle name/seats
- `POST /api/trips/:id/skip-tomorrow` - Skip recurring trip for tomorrow
- `POST /api/trips/:id/skip-me-tomorrow` - Skip yourself from tomorrow's trip
- `POST /api/trips/:id/leave` - Leave a trip (remove accepted join request)
- `GET /api/user-stats?phone=X` - Get user stats (tripCount, driverCount, riderCount)
- `GET /api/users/lookup-phone?phone=X` - Look up user by phone

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (Mobile App)
- **Framework**: Expo SDK 54 with React Native 0.81, using the new architecture (`newArchEnabled: true`)
- **Routing**: Expo Router v6 with file-based routing (files in `app/` directory define routes)
- **State Management**: TanStack React Query for server state; React's built-in state for local UI state
- **Styling**: React Native StyleSheet (no CSS-in-JS library)
- **Fonts**: Google Fonts (Outfit family) loaded via `@expo-google-fonts/outfit`
- **Animations**: React Native Reanimated for smooth animations
- **Keyboard Handling**: `react-native-keyboard-controller` with a compatibility wrapper component (`KeyboardAwareScrollViewCompat`)
- **Error Handling**: Class-based ErrorBoundary component wrapping the entire app
- **Platform Support**: iOS, Android, and Web (uses `react-native-web`)

### Backend (API Server)
- **Framework**: Express.js v5 running on Node.js
- **Development**: Uses `tsx` for TypeScript execution in development
- **Production Build**: Uses `esbuild` to bundle server code to `server_dist/`
- **CORS**: Custom middleware handling Replit domains and localhost origins
- **API Pattern**: All routes should be prefixed with `/api`
- **Storage**: Currently uses in-memory storage (`MemStorage` class) implementing an `IStorage` interface. This is designed to be swapped out for a database-backed implementation.

### Shared Code
- **Location**: `shared/` directory contains code shared between frontend and backend
- **Schema**: `shared/schema.ts` defines database schemas using Drizzle ORM with PostgreSQL dialect, and Zod validation schemas via `drizzle-zod`
- **Path Aliases**: `@shared/*` maps to `./shared/*`, `@/*` maps to project root

### Database
- **ORM**: Drizzle ORM configured for PostgreSQL
- **Schema Location**: `shared/schema.ts`
- **Migrations**: Output to `./migrations` directory
- **Push Command**: `npm run db:push` to push schema changes
- **Current Schema**: A `users` table with `id` (UUID, auto-generated), `username` (unique text), and `password` (text)
- **Note**: The storage layer currently uses in-memory storage (`MemStorage`). When connecting to Postgres, implement the `IStorage` interface with Drizzle queries in `server/storage.ts`.

### Development Workflow
- **Expo Dev**: `npm run expo:dev` - starts the Expo development server with Replit domain configuration
- **Server Dev**: `npm run server:dev` - starts the Express API server with tsx
- **Production**: Build with `npm run server:build` and `npm run expo:static:build`, then run with `npm run server:prod`
- **The server proxies to the Expo Metro bundler in development mode** using `http-proxy-middleware`

### Key Design Decisions
1. **Monorepo structure**: Frontend and backend share the same repo and the `shared/` directory for type safety across the stack
2. **Interface-based storage**: `IStorage` interface allows swapping between in-memory and database-backed storage without changing route handlers
3. **File-based routing**: Expo Router provides Next.js-style file-based routing for the mobile app
4. **API communication**: The frontend uses a centralized `apiRequest` helper and `getQueryFn` factory in `lib/query-client.ts` for all API calls, with the base URL derived from `EXPO_PUBLIC_DOMAIN`

### Project Structure
```
app/           → Expo Router screens (file-based routing)
components/    → Reusable React Native components
constants/     → App constants (colors, etc.)
lib/           → Frontend utilities (API client, query client)
server/        → Express.js backend
  routes.ts    → API route definitions
  storage.ts   → Data access layer
  templates/   → HTML templates for web landing page
shared/        → Shared code (schemas, types)
scripts/       → Build scripts
migrations/    → Drizzle database migrations
assets/        → Images, icons, fonts
```

## External Dependencies

### Core Services
- **PostgreSQL**: Database (configured via `DATABASE_URL` environment variable). Drizzle ORM manages schema and queries.
- **Replit Environment**: Uses Replit-specific env vars (`REPLIT_DEV_DOMAIN`, `REPLIT_DOMAINS`, `REPLIT_INTERNAL_APP_DOMAIN`) for URL configuration and CORS

### Key NPM Packages
- **expo** (~54.0.27): Core mobile framework
- **express** (^5.0.1): Backend API server
- **drizzle-orm** (^0.39.3) + **drizzle-zod**: ORM and validation
- **@tanstack/react-query** (^5.83.0): Server state management
- **pg** (^8.16.3): PostgreSQL client driver
- **react-native-reanimated** (~4.1.1): Animations
- **react-native-gesture-handler** (~2.28.0): Gesture handling
- **expo-router** (~6.0.17): File-based navigation
- **http-proxy-middleware** (^3.0.5): Dev server proxy to Metro bundler

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `EXPO_PUBLIC_DOMAIN`: Public domain for API requests from the mobile app
- `REPLIT_DEV_DOMAIN`: Replit development domain (auto-set by Replit)