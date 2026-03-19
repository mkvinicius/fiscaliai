# FiscalAI - Inteligência Tributária com IA

## Overview

FiscalAI is an AI-powered tax intelligence SaaS platform for Brazilian businesses (PMEs) and accounting firms. The platform audits fiscal classifications (NCM/CFOP), simulates the optimal tax regime (Simples Nacional/Lucro Presumido/Lucro Real), and identifies recoverable tax credits. Uses Claude AI (Anthropic) for intelligent analysis. Plans: Free (diagnostic), R$99/month Starter, R$299/month Pro, R$599/month Business.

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
- `/` - Landing page (value prop, features, pricing with Stripe checkout, CTA)
- `/auth/login` - Login page (with "Esqueci minha senha" link)
- `/auth/register` - Registration page
- `/auth/forgot-password` - Request password reset link (dev: shows link inline)
- `/auth/reset-password` - Set new password via token
- `/app/dashboard` - Main dashboard with stats overview + recent simulations
- `/app/auditor` - NCM Auditor (upload XML/CSV/Excel, AI-powered analysis, PDF reports)
- `/app/simulador` - Tax Regime Simulator (Simples vs Presumido vs Real + Fator R + CNAE auto-detection + AI analysis with markdown rendering)
- `/app/empresas` - Company management (CRUD)

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Pattern**: RESTful endpoints under `/api/`
- **AI Integration**: Anthropic Claude via Replit AI Integrations (no API key needed)
  - Claude Haiku: fast NCM auditing and CSV column detection
  - Claude Sonnet: deep regime analysis and complex document processing
- **Payments**: Stripe integration for subscription billing (checkout sessions, webhooks, billing portal)
- **Session Management**: Express sessions with connect-pg-simple (PostgreSQL)
- **Authentication**: Passport.js with Local Strategy, bcrypt for password hashing
- **File Upload**: Multer (memory storage, 50MB limit) for XML, CSV, Excel
- **File Parsing**: xml2js for NF-e XML, xlsx for CSV/Excel spreadsheets
- **Reports**: Server-side HTML report generation for audit results (print-to-PDF via browser)
- **Build System**: esbuild for server bundling, Vite for client

### AI Service Layer (`server/ai-service.ts`)
- `auditNcmWithAI()` / `auditNcmBatchWithAI()`: AI-powered NCM classification audit (batches of 20)
- `analyzeRegimeWithAI()`: Executive tax regime recommendation with risks and next steps
- `analyzeCsvDataWithAI()`: Intelligent column detection for unknown spreadsheet formats
- Fallback to rule-based analysis if AI is unavailable

### File Parser (`server/file-parser.ts`)
- Parses CSV, XLS, XLSX files using `xlsx` library
- Auto-detects columns (product name, NCM, CFOP, quantities, values)
- Normalizes Brazilian number formats (R$ 1.234,56)
- Falls back to AI column detection when headers don't match patterns

### Stripe Integration
- **Client**: `server/stripeClient.ts` - Stripe SDK initialization with env var fallback
- **Webhooks**: `server/webhookHandlers.ts` - Handles checkout.session.completed, subscription updates, payment failures
- **Webhook route**: Registered before express.json() in `server/index.ts` for raw body parsing
- **Checkout flow**: Landing page plan buttons → `/api/stripe/create-checkout` → Stripe hosted checkout → webhook updates user plan
- **Billing portal**: `/api/stripe/portal` → Stripe customer portal for managing subscriptions

### Database Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts`
- **Table prefix**: `fiscal_` (to avoid conflicts with legacy tables)
- **Key Tables**: fiscal_users (with stripeCustomerId, subscriptionStatus), fiscal_companies, fiscal_nfe_uploads, fiscal_nfe_items, fiscal_regime_simulations, conversations, messages

### Authentication
- Simple user-based auth (no multi-tenant/multi-org)
- Session-based with Passport.js
- Users own companies (1:N relationship)
- Protected routes require `requireAuth` middleware

### Core Features

#### 1. NCM Auditor (AI-Powered)
- Upload NF-e XML, CSV, or Excel files
- Parse files to extract items (product name, NCM, CFOP, CST, values, tax rates)
- AI audits each NCM using Claude Haiku (with legal basis citations)
- Detects: incorrect NCM, generic NCM, incomplete NCM, better classification options
- Calculates potential savings per item
- Falls back to rule-based detection if AI unavailable
- HTML report generation for audit results (printable/PDF)

#### 2. Tax Regime Simulator (AI-Enhanced)
- Input: annual revenue, payroll, expenses, sector, current regime, client profile (B2B/B2C/mixed), CNAE (optional)
- CNAE auto-detects sector: maps 2-digit CNAE division (41-43 → construction/Anexo IV, 69-75 → services_liberal, etc.)
- Fator R: for "services" sector, calculates payroll/revenue ratio; ≥28% → Anexo III, <28% → Anexo V
- Calculates: Simples Nacional, Lucro Presumido, Lucro Real (deterministic)
- AI generates executive analysis with risks, recommendations, and next steps (enriched with 2026 reform context)
- Markdown-aware rendering of AI analysis (headings, numbered lists, bold text)
- Simples: ALL 5 Anexos properly implemented:
  - Anexo I: Comércio | Anexo II: Indústria | Anexo III: Serviços/Transporte (Fator R ≥28%) 
  - Anexo IV: Construção Civil/Limpeza/Vigilância (CPP paga fora do DAS)
  - Anexo V: Serviços intelectuais/liberais/TI (Fator R <28%)
- Presumido: IRPJ e CSLL com bases de presunção CORRETAS e SEPARADAS:
  - IRPJ: 8% comércio/indústria, 16% transporte passageiros, 32% serviços
  - CSLL: 12% comércio/indústria/transporte, 32% serviços (diferente do IRPJ)
  - LC 224/2025: +10% na presunção para receita > R$5M (vigente desde 2026) — aviso na UI
  - IRPJ adicional de 10% sobre base > R$240k/ano (= R$60k/trimestre)
- Real: actual profit-based + PIS/COFINS credits (9.25% non-cumulative)
- Outputs: best regime recommendation + potential annual savings + AI parecer + Fator R display + LC224 alert

#### 3. Dashboard
- Total companies, uploads, issues found, potential savings
- Onboarding checklist for new users (create company → upload NF-e → run simulation), disappears when all done
- Quick access to auditor and simulator
- Recent simulation history with formatted regime labels and dates

#### 4. Stripe Subscriptions
- Free, Starter (R$99), Pro (R$299), Business (R$599) plans
- Stripe Checkout for subscription creation
- Webhook handling for plan activation/cancellation
- Billing portal for subscription management

### API Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Current user session
- `POST /api/auth/forgot-password` - Generate password reset token (returns link in dev)
- `POST /api/auth/reset-password` - Reset password with token
- `GET /api/companies` - List user's companies
- `POST /api/companies` - Create company
- `PATCH /api/companies/:id` - Update company
- `DELETE /api/companies/:id` - Delete company
- `POST /api/nfe/upload` - Upload and audit file (XML/CSV/XLSX, multipart/form-data, AI-powered)
- `GET /api/nfe/uploads/:companyId` - List uploads for company
- `GET /api/nfe/items/:uploadId` - Get audit results for upload
- `POST /api/simulator/regime` - Run regime simulation (with AI analysis)
- `GET /api/simulator/history` - Simulation history
- `GET /api/dashboard` - Dashboard stats
- `POST /api/stripe/create-checkout` - Create Stripe checkout session for plan upgrade
- `POST /api/stripe/portal` - Open Stripe billing portal
- `GET /api/stripe/status` - Get current subscription status
- `POST /api/stripe/webhook` - Stripe webhook handler (raw body)
- `GET /api/reports/audit/:uploadId` - HTML audit report (printable)
- `GET /api/reports/credits/:uploadId?regime=&clientProfile=` - HTML credits report (printable)

## External Dependencies

### AI
- **Anthropic Claude**: Via Replit AI Integrations (AI_INTEGRATIONS_ANTHROPIC_BASE_URL/API_KEY)
- Models: claude-haiku-4-5 (fast/cheap), claude-sonnet-4-6 (capable)

### Payments
- **Stripe**: Subscription billing via Stripe Checkout + Webhooks
- Uses env vars STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET

### Database
- **PostgreSQL**: Primary data store via `DATABASE_URL`
- **Drizzle ORM**: Type-safe database operations with Zod schema validation

### Key NPM Packages
- `@anthropic-ai/sdk`: Anthropic Claude AI client
- `stripe`: Stripe payment integration
- `xlsx`: Excel/CSV file parsing
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `express-session` / `passport` / `passport-local`: Authentication
- `bcrypt`: Password hashing
- `multer`: File upload handling (50MB limit)
- `@tanstack/react-query`: Frontend data fetching
- `zod` / `drizzle-zod`: Schema validation
- `p-limit` / `p-retry`: Rate limiting and retry for AI calls

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Session encryption key (has dev fallback)
- `AI_INTEGRATIONS_ANTHROPIC_BASE_URL`: Anthropic API proxy (auto-set by Replit)
- `AI_INTEGRATIONS_ANTHROPIC_API_KEY`: Anthropic API key (auto-set by Replit)
- `STRIPE_SECRET_KEY`: Stripe secret key for API calls
- `STRIPE_PUBLISHABLE_KEY`: Stripe publishable key for frontend
- `STRIPE_WEBHOOK_SECRET`: Stripe webhook signature verification
