# Hub Pedidos - B2B Procurement Platform

## Overview

Hub Pedidos is a multi-tenant B2B SaaS procurement platform that connects buyers and suppliers. The platform enables buyers to manage inventory, create RFQs (Request for Quotations), compare supplier quotes, and generate purchase orders. Suppliers can respond to RFQs, submit quotes, and manage their sales pipeline. The system supports multiple organizations with role-based access control, multi-language UI (pt-BR, es, en), and Stripe integration for subscription billing.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, built using Vite
- **Routing**: Wouter (lightweight React router)
- **State Management**: React Context API with custom `AppProvider` store
- **Data Fetching**: TanStack React Query for server state management
- **Styling**: Tailwind CSS v4 with shadcn/ui component library (New York style)
- **Theme**: next-themes for dark/light mode support
- **UI Components**: Radix UI primitives wrapped with custom styling

The frontend follows a page-based structure under `client/src/pages/` with separate flows for buyers and suppliers. Dashboard layouts include sidebar navigation and a topbar with user/org context switching.

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Pattern**: RESTful endpoints under `/api/` prefix
- **Session Management**: Express sessions with MemoryStore (development) or connect-pg-simple (production)
- **Authentication**: Passport.js with Local Strategy, bcrypt for password hashing
- **Build System**: esbuild for server bundling, Vite for client

### Database Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` - shared between frontend and backend
- **Migrations**: Drizzle Kit with `db:push` command
- **Key Tables**: users, orgs, user_roles, products, stock_movements, rfqs, rfq_items, rfq_invites, quotes, quote_items, purchase_orders, threads, messages

### Multi-Tenancy Model
- Organizations (orgs) are isolated by CNPJ (Brazilian tax ID)
- Users belong to orgs via `user_roles` junction table
- Each user can have different roles in different organizations
- Data isolation enforced at the storage layer - users can only access data from their associated organizations

### Role-Based Access Control
Buyer roles: buyer_owner, buyer_admin, buyer_operator, buyer_viewer
Supplier roles: supplier_owner, supplier_sales, supplier_viewer

### Authentication Flow
- Session-based authentication using Passport.js
- Users register with organization creation (buyer or supplier type)
- Login returns user + current organization context
- Protected routes require session authentication via `requireAuth` middleware

### MVP Core Features (Quotation Workflow)
- **Quick RFQ**: Paste-to-parse mode creates RFQ items from text list (deterministic regex parser, not LLM)
- **Bulk Invite**: POST /api/rfqs/:id/invite sends invites to multiple suppliers
- **Comparative Analysis**: GET /api/rfqs/:id/analysis auto-aggregates best quotes per item
- **Order Generation**: POST /api/rfqs/:id/generate-orders creates purchase orders by supplier
- **Order Sending**: POST /api/orders/:id/send generates WhatsApp-ready text for copy

### Multi-Tenant Security (P0 Hardening)
- **requireOrgSelected middleware**: Validates user ownership of selected org via DB query (user_roles) on EVERY protected request
- **Request context**: After validation, req.currentOrg and req.currentOrgRole are populated with DB-verified data
- **SQL-level filtering**: Critical endpoints use storage methods with AND(eq(table.id, id), eq(table.orgId, orgId)) predicates
- **Write guards**: requireBuyerWrite/requireSupplierWrite use DB-validated req.currentOrgRole
- **Invite whitelist**: Supplier access to RFQs requires invite status in ['pending', 'viewed', 'quoted']
- **Key storage methods**: getRfqByIdForBuyer, getValidSupplierInvite, getPurchaseOrderByIdForBuyer/Supplier

## External Dependencies

### Database
- **PostgreSQL**: Primary data store via `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe database operations with Zod schema validation

### Payment Processing
- **Stripe**: Subscription billing for buyer organizations
- **stripe-replit-sync**: Manages Stripe schema and webhook synchronization
- Stripe products/prices stored in dedicated `stripe` schema
- Webhook handlers for checkout completion, subscription updates, and payment failures

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Session encryption key (has dev fallback)
- `REPLIT_DOMAINS`: Used for Stripe webhook URL construction
- Stripe credentials managed via Replit connectors

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `express-session` / `passport` / `passport-local`: Authentication
- `bcrypt`: Password hashing
- `@tanstack/react-query`: Frontend data fetching
- `zod` / `drizzle-zod`: Schema validation
- `stripe`: Payment processing SDK