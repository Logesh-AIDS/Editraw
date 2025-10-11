# EditRaw - Anonymous Video Editor Marketplace

## Overview

EditRaw is a web platform that connects freelance video editors with clients through an anonymous, group-based marketplace. The platform uses a Telegram-like interface where users join price-category groups to post projects and submit bids. It features role-based access (client/editor/admin), real-time communication via WebSockets, and secure project management with escrow payments.

## Recent Changes

**Date: October 11, 2025**
- **Firebase Integration Enhanced**: Fixed Firebase null check issues across firebaseReels.ts for improved type safety
- **Upload Functionality**: Integrated UploadReelModal with actual Firebase Storage upload (previously was simulated)
- **Profile Page Updates**: 
  - Fixed Firestore timestamp conversion to properly handle Date objects when sorting reels
  - Updated to use Firebase AuthContext instead of backend API auth
  - Integrated Firebase signOut for logout functionality
- **Navigation Updates**: 
  - Removed profile button from home page header
  - Added profile navigation to bottom nav bar for better accessibility
- **Authentication**: Aligned profile page to use Firebase authentication throughout for consistency

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- React with TypeScript for type-safe component development
- Vite as the build tool and development server
- Wouter for lightweight client-side routing
- TanStack Query (React Query) for server state management and caching
- Shadcn UI components built on Radix UI primitives
- Tailwind CSS for utility-first styling with custom design tokens

**Key Design Decisions:**
- Single-page application (SPA) architecture for fluid user experience
- Component-based architecture with reusable UI primitives
- Custom hooks pattern for authentication (`useAuth`) and WebSocket management
- Query invalidation strategy for real-time data synchronization
- Path aliases (@/, @shared/, @assets/) for clean imports

### Backend Architecture

**Technology Stack:**
- Node.js with Express.js for the HTTP server
- TypeScript throughout for type safety
- Drizzle ORM for database operations with PostgreSQL
- WebSocket (ws library) for real-time bidirectional communication
- Express sessions with PostgreSQL storage

**Key Design Decisions:**
- RESTful API design for CRUD operations
- WebSocket server alongside HTTP for real-time features
- Session-based authentication with secure cookie storage
- Middleware pattern for request logging and error handling
- Shared schema definitions between client and server via @shared directory

### Authentication & Authorization

**Replit Auth Integration:**
- OpenID Connect (OIDC) strategy via Passport.js
- Session management with connect-pg-simple for PostgreSQL-backed sessions
- Role-based access control (client, editor, admin)
- User profile syncing from Replit authentication claims

**Security Measures:**
- HTTP-only, secure cookies for session management
- 401 unauthorized error handling with automatic re-authentication
- Request authentication middleware (`isAuthenticated`)
- Raw body preservation for webhook verification potential

### Database Architecture

**PostgreSQL with Drizzle ORM:**
- Type-safe schema definitions with automatic TypeScript inference
- Migration support via drizzle-kit
- Neon serverless PostgreSQL driver with WebSocket support

**Core Schema Design:**
- **Users table**: Stores user profiles with role assignment (client/editor/admin)
- **Editor profiles**: Extended profile data for editors (title, bio, specialties, portfolio)
- **Price groups**: Categorized groups based on pricing tiers
- **Group memberships**: Many-to-many relationship between users and groups
- **Projects**: Client project postings linked to specific groups
- **Bids**: Editor proposals for projects with amount and delivery time
- **Messages**: Group chat functionality with anonymous support
- **Escrow payments**: Secure payment handling with status tracking
- **Sessions table**: Required for express-session PostgreSQL storage

**Data Relationships:**
- Users → Editor Profiles (one-to-one for editors)
- Users → Group Memberships → Price Groups (many-to-many)
- Price Groups → Projects (one-to-many)
- Projects → Bids (one-to-many)
- Groups → Messages (one-to-many)
- Projects → Escrow Payments (one-to-one)

### Real-time Communication

**WebSocket Implementation:**
- Dedicated WebSocket server running alongside Express
- Context provider pattern for WebSocket connection management
- Message types for different real-time events (messages, bids, project updates)
- Automatic reconnection handling on the client side

### Storage Layer

**Storage Service Pattern:**
- Abstraction layer (IStorage interface) for all database operations
- Dedicated methods for each entity type (users, projects, bids, etc.)
- Drizzle queries with proper error handling
- Support for complex operations (joins, filters, sorting)

## External Dependencies

### Core Infrastructure
- **Neon Database**: Serverless PostgreSQL hosting with WebSocket support for real-time queries
- **Replit Auth**: OAuth/OIDC authentication provider for user identity management

### Development Tools
- **Vite Plugins**: Runtime error overlay, Replit cartographer, dev banner for enhanced DX
- **Drizzle Kit**: Database schema migration and management tooling

### UI Component Library
- **Shadcn UI**: Pre-built accessible components based on Radix UI
- **Radix UI Primitives**: 20+ headless UI components for dialogs, dropdowns, navigation, etc.
- **Lucide React**: Icon library for consistent iconography

### Form & Validation
- **React Hook Form**: Performant form state management
- **Zod**: Schema validation library
- **@hookform/resolvers**: Integration layer between React Hook Form and Zod

### Utility Libraries
- **class-variance-authority**: Type-safe component variant management
- **clsx & tailwind-merge**: Conditional className utilities
- **date-fns**: Date formatting and manipulation
- **nanoid**: Unique ID generation
- **memoizee**: Function memoization for performance optimization

### Session Management
- **express-session**: Session middleware for Express
- **connect-pg-simple**: PostgreSQL session store adapter