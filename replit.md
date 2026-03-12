# FiscalAI - Inteligência Tributária com IA

## Overview

FiscalAI is an AI-powered tax intelligence SaaS platform for Brazilian businesses (PMEs) and accounting firms. The platform audits fiscal classifications (NCM/CFOP), simulates the optimal tax regime (Simples Nacional/Lucro Presumido/Lucro Real), and identifies recoverable tax credits. Plans: Free (diagnostic), R$99/month Starter, R$299/month Pro, R$599/month Business.

## User Preferences

Preferred communication style: Simple, everyday language (Portuguese/Brazilian).

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, built using Vite
- **Routing**: Wouter (lightweight React router)
- **State Management**: React Context API with `AppProvider`
- **Data Fetching**: TanStack React Query
- **Styling**: Tailwind CSS v4 with shadcn/ui component library
- **Theme**: next-themes for dark/light mode support

### Frontend Page Structure
- `/` - Landing page (value prop, features, pricing, CTA)
- `/auth/login` - Login page
- `/auth/register` - Registration page
- `/app/dashboard` - Main dashboard with stats overview
- `/app/auditor` - NCM Auditor (upload XML NF-e, analysis results)
- `/app/simulador` - Tax Regime Simulator (Simples vs Presumido vs Real)
- `/app/empresas` - Company management (CRUD)

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Pattern**: RESTful endpoints under `/api/`
- **Session Management**: Express sessions with connect-pg-simple (PostgreSQL)
- **Authentication**: Passport.js with Local Strategy, bcrypt for password hashing
- **File Upload**: Multer (memory storage) for NF-e XML uploads
- **Build System**: esbuild for server bundling, Vite for client

### Database Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts`
- **Table prefix**: `fiscal_` (to avoid conflicts with legacy tables)
- **Key Tables**: fiscal_users, fiscal_companies, fiscal_nfe_uploads, fiscal_nfe_items, fiscal_regime_simulations

### Authentication
- Simple user-based auth (no multi-tenant/multi-org)
- Session-based with Passport.js
- Users own companies (1:N relationship)
- Protected routes require `requireAuth` middleware

### Core Features

#### 1. NCM Auditor
- Upload NF-e XML files
- Parse XML to extract items (product name, NCM, CFOP, CST, values, tax rates)
- Audit each NCM against known issue database
- Detect: incorrect NCM, generic NCM (ending in 00/90/99), incomplete NCM
- Calculate potential savings per item
- Display results with suggested corrections

#### 2. Tax Regime Simulator
- Input: annual revenue, payroll, expenses, sector, current regime
- Calculates: Simples Nacional, Lucro Presumido, Lucro Real
- Simples: progressive rates based on revenue brackets
- Presumido: sector-based presumption rates + IRPJ + CSLL + PIS/COFINS
- Real: actual profit-based + PIS/COFINS credits
- Outputs: best regime recommendation + potential annual savings

#### 3. Dashboard
- Total companies, uploads, issues found, potential savings
- Quick access to auditor and simulator
- Recent simulation history

### API Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Current user session
- `GET /api/companies` - List user's companies
- `POST /api/companies` - Create company
- `PATCH /api/companies/:id` - Update company
- `DELETE /api/companies/:id` - Delete company
- `POST /api/nfe/upload` - Upload and audit NF-e XML (multipart/form-data)
- `GET /api/nfe/uploads/:companyId` - List uploads for company
- `GET /api/nfe/items/:uploadId` - Get audit results for upload
- `POST /api/simulator/regime` - Run regime simulation
- `GET /api/simulator/history` - Simulation history
- `GET /api/dashboard` - Dashboard stats

## External Dependencies

### Database
- **PostgreSQL**: Primary data store via `DATABASE_URL`
- **Drizzle ORM**: Type-safe database operations with Zod schema validation

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `express-session` / `passport` / `passport-local`: Authentication
- `bcrypt`: Password hashing
- `multer`: File upload handling
- `@tanstack/react-query`: Frontend data fetching
- `zod` / `drizzle-zod`: Schema validation

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Session encryption key (has dev fallback)
- Stripe credentials (available but not yet integrated in MVP)
