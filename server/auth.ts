import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { storage } from "./storage";
import bcrypt from "bcrypt";
import type { Express, Request, Response, NextFunction } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import type { User, Org, UserRole } from "@shared/schema";

const PgStore = connectPgSimple(session);

// Extend session to include currentOrgId
declare module 'express-session' {
  interface SessionData {
    currentOrgId?: string;
    currentOrgType?: 'buyer' | 'supplier';
    currentRole?: string;
  }
}

// Types for middleware
export type OrgType = 'buyer' | 'supplier';
export type BuyerRole = 'buyer_owner' | 'buyer_admin' | 'buyer_operator' | 'buyer_viewer';
export type SupplierRole = 'supplier_owner' | 'supplier_sales' | 'supplier_viewer';
export type Role = BuyerRole | SupplierRole;

// Permission definitions
const BUYER_WRITE_ROLES: BuyerRole[] = ['buyer_owner', 'buyer_admin', 'buyer_operator'];
const BUYER_ADMIN_ROLES: BuyerRole[] = ['buyer_owner', 'buyer_admin'];
const SUPPLIER_WRITE_ROLES: SupplierRole[] = ['supplier_owner', 'supplier_sales'];
const SUPPLIER_ADMIN_ROLES: SupplierRole[] = ['supplier_owner'];

export function setupAuth(app: Express) {
  const isProduction = process.env.NODE_ENV === "production";
  
  // Session configuration with PostgreSQL store
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || "hub-pedidos-dev-secret-2026",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax", // Required for Stripe checkout/portal return navigation
    },
    store: new PgStore({
      pool,
      tableName: "session",
      createTableIfMissing: true,
      pruneSessionInterval: 60 * 15, // Prune every 15 minutes
    }),
  };

  // Trust proxy in production for secure cookies behind reverse proxy
  if (isProduction) {
    app.set("trust proxy", 1);
  }

  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  // Passport Local Strategy
  passport.use(
    new LocalStrategy(
      {
        usernameField: "email",
        passwordField: "password",
      },
      async (email, password, done) => {
        try {
          const user = await storage.getUserByEmail(email);
          
          if (!user) {
            return done(null, false, { message: "Email ou senha incorretos" });
          }

          const isValid = await bcrypt.compare(password, user.password);
          if (!isValid) {
            return done(null, false, { message: "Email ou senha incorretos" });
          }

          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  passport.serializeUser((user, done) => {
    done(null, (user as User).id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });
}

// Middleware para proteger rotas
export function requireAuth(req: any, res: any, next: any) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Não autenticado" });
}

// Middleware: requires org to be selected in session
export function requireOrgSelected(req: Request, res: Response, next: NextFunction) {
  if (!req.session.currentOrgId) {
    return res.status(403).json({ message: "Nenhuma organização selecionada. Use POST /api/orgs/select." });
  }
  next();
}

// Middleware: requires specific org type (buyer or supplier)
export function requireOrgType(type: OrgType) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.session.currentOrgType !== type) {
      return res.status(403).json({ 
        message: `Acesso negado. Esta rota é exclusiva para ${type === 'buyer' ? 'compradores' : 'fornecedores'}.` 
      });
    }
    next();
  };
}

// Middleware: requires one of the specified roles
export function requireRole(allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const currentRole = req.session.currentRole;
    if (!currentRole || !allowedRoles.includes(currentRole as Role)) {
      return res.status(403).json({ 
        message: "Acesso negado. Você não tem permissão para esta ação." 
      });
    }
    next();
  };
}

// Middleware: requires buyer with write permission
export function requireBuyerWrite(req: Request, res: Response, next: NextFunction) {
  if (req.session.currentOrgType !== 'buyer') {
    return res.status(403).json({ message: "Acesso negado. Rota exclusiva para compradores." });
  }
  if (!BUYER_WRITE_ROLES.includes(req.session.currentRole as BuyerRole)) {
    return res.status(403).json({ message: "Acesso negado. Permissão de escrita necessária." });
  }
  next();
}

// Middleware: requires supplier with write permission
export function requireSupplierWrite(req: Request, res: Response, next: NextFunction) {
  if (req.session.currentOrgType !== 'supplier') {
    return res.status(403).json({ message: "Acesso negado. Rota exclusiva para fornecedores." });
  }
  if (!SUPPLIER_WRITE_ROLES.includes(req.session.currentRole as SupplierRole)) {
    return res.status(403).json({ message: "Acesso negado. Permissão de escrita necessária." });
  }
  next();
}

// Helper: get current org ID from session or throw 403
export function getCurrentOrgOrThrow(req: Request, res: Response): string | null {
  const orgId = req.session.currentOrgId;
  if (!orgId) {
    res.status(403).json({ message: "Nenhuma organização selecionada" });
    return null;
  }
  return orgId;
}

// Helper: validate and set org in session
export async function validateAndSetOrg(
  req: Request, 
  userId: string, 
  orgId: string
): Promise<{ success: boolean; org?: Org; role?: string; error?: string }> {
  // Check if user has role in this org
  const roles = await storage.getUserRoles(userId);
  const userRole = roles.find(r => r.orgId === orgId);
  
  if (!userRole) {
    return { success: false, error: "Você não tem acesso a esta organização" };
  }
  
  // Get org to determine type
  const org = await storage.getOrg(orgId);
  if (!org) {
    return { success: false, error: "Organização não encontrada" };
  }
  
  // Set in session
  req.session.currentOrgId = orgId;
  req.session.currentOrgType = org.type as OrgType;
  req.session.currentRole = userRole.role;
  
  return { success: true, org, role: userRole.role };
}

// Helper para hash de senha
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}
