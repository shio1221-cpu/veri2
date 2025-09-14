# VeriCrew - K-Beauty Product Validation Platform

## Overview

VeriCrew is an insights platform that helps promising K-beauty brands maximize their chances of success in the U.S. market by providing real user data and User-Generated Content (UGC). The platform connects Korean beauty brands with global beauty "prosumers" who provide authentic reviews and validation data, moving from gut-feeling to data-driven product decisions.

The current MVP focuses on centralizing the core workflow of crew recruitment, review submission, and result verification from scattered tools (Google Forms, email, spreadsheets) into a unified platform.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, built using Vite
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent design system
- **State Management**: TanStack Query for server state and caching
- **Routing**: Wouter for client-side routing
- **Forms**: React Hook Form with Zod validation for type-safe form handling
- **UI Components**: Radix UI primitives with custom styling through shadcn/ui

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Build System**: esbuild for production builds, tsx for development
- **File Structure**: Monorepo structure with shared types between client and server

### Authentication & Authorization
- **Provider**: Replit Auth with OpenID Connect integration
- **Session Management**: PostgreSQL-backed session storage with connect-pg-simple
- **Role System**: User-based roles (admin/crew) with profile completion tracking
- **Security**: HTTP-only cookies, CSRF protection, secure session handling

### Database Design
- **Primary Database**: PostgreSQL with Neon serverless driver
- **Schema Management**: Drizzle migrations with push-based deployments
- **Core Entities**:
  - Users with profile data (skin type, concerns, location)
  - Products for testing campaigns
  - Campaigns linking products to testing periods
  - Campaign assignments tracking user participation
  - Reviews with ratings, recommendations, and media uploads
  - Sessions for authentication state

### File Storage & Media
- **Provider**: Google Cloud Storage for object storage
- **Upload System**: Direct-to-cloud uploads using Uppy with AWS S3-compatible interface
- **Access Control**: Custom ACL system with permission-based access (read/write)
- **File Management**: Replit sidecar integration for credential management

### API Architecture
- **Style**: RESTful API with Express.js routes
- **Structure**: Route-based organization with middleware layers
- **Error Handling**: Centralized error handling with structured responses
- **Request/Response**: JSON-based communication with typed interfaces

### Development Workflow
- **Environment**: Development server with Vite HMR and Express API
- **Type Safety**: Shared schema validation using Zod across client/server boundary
- **Code Organization**: Path aliases for clean imports (@/, @shared/, @assets/)
- **Build Process**: Client bundling with Vite, server bundling with esbuild

### User Experience Flow
1. **Onboarding**: 3-step process (account creation → profile setup → dashboard access)
2. **Admin Functions**: Crew management, product registration, manual campaign assignment
3. **Crew Functions**: Campaign participation, shipping confirmation, review submission
4. **Review System**: Multi-step review process with ratings, photos, and detailed feedback
5. **Rewards Integration**: All gamification and rewards functionality consolidated into CrewDashboard for simplified UX

## External Dependencies

### Core Infrastructure
- **Database**: Neon PostgreSQL serverless database
- **Authentication**: Replit Auth service with OpenID Connect
- **File Storage**: Google Cloud Storage with Replit sidecar authentication
- **Hosting**: Replit deployment platform

### Third-Party Libraries
- **UI Framework**: React with Radix UI component primitives
- **Styling**: Tailwind CSS with PostCSS processing
- **File Uploads**: Uppy file uploader with dashboard interface
- **Form Validation**: Zod schema validation library
- **HTTP Client**: Fetch API with TanStack Query for caching
- **Session Storage**: connect-pg-simple for PostgreSQL session management

### Development Tools
- **Build Tools**: Vite for frontend, esbuild for backend
- **Type Checking**: TypeScript with strict configuration
- **Database Tools**: Drizzle Kit for schema management and migrations
- **Code Quality**: ESLint configuration with TypeScript support