import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, decimal, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("fiscal_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  plan: text("plan").notNull().default("free"),
  stripeCustomerId: text("stripe_customer_id"),
  subscriptionStatus: text("subscription_status"),
  resetToken: text("reset_token"),
  resetTokenExpiry: timestamp("reset_token_expiry"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const companies = pgTable("fiscal_companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  cnpj: text("cnpj").notNull(),
  cnae: text("cnae"),
  regime: text("regime").notNull().default("simples"),
  state: text("state").notNull().default("SP"),
  sector: text("sector"),
  monthlyRevenue: decimal("monthly_revenue", { precision: 14, scale: 2 }),
  monthlyPayroll: decimal("monthly_payroll", { precision: 14, scale: 2 }),
  monthlyExpenses: decimal("monthly_expenses", { precision: 14, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
});
export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companies.$inferSelect;

export const nfeUploads = pgTable("fiscal_nfe_uploads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  fileName: text("file_name").notNull(),
  status: text("status").notNull().default("processing"),
  totalItems: integer("total_items").default(0),
  issuesFound: integer("issues_found").default(0),
  potentialSavings: decimal("potential_savings", { precision: 14, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertNfeUploadSchema = createInsertSchema(nfeUploads).omit({
  id: true,
  createdAt: true,
});
export type InsertNfeUpload = z.infer<typeof insertNfeUploadSchema>;
export type NfeUpload = typeof nfeUploads.$inferSelect;

export const nfeItems = pgTable("fiscal_nfe_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  uploadId: varchar("upload_id").notNull().references(() => nfeUploads.id),
  companyId: varchar("company_id").notNull().references(() => companies.id),
  productName: text("product_name").notNull(),
  ncmCurrent: text("ncm_current").notNull(),
  ncmSuggested: text("ncm_suggested"),
  cfop: text("cfop"),
  cst: text("cst"),
  unitValue: decimal("unit_value", { precision: 14, scale: 2 }).notNull(),
  quantity: decimal("quantity", { precision: 14, scale: 4 }).notNull(),
  totalValue: decimal("total_value", { precision: 14, scale: 2 }).notNull(),
  icmsRate: decimal("icms_rate", { precision: 5, scale: 2 }),
  icmsValue: decimal("icms_value", { precision: 14, scale: 2 }),
  pisRate: decimal("pis_rate", { precision: 5, scale: 2 }),
  cofinsRate: decimal("cofins_rate", { precision: 5, scale: 2 }),
  ipiRate: decimal("ipi_rate", { precision: 5, scale: 2 }),
  hasIssue: boolean("has_issue").default(false),
  issueType: text("issue_type"),
  issueDescription: text("issue_description"),
  suggestedFix: text("suggested_fix"),
  potentialSaving: decimal("potential_saving", { precision: 14, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertNfeItemSchema = createInsertSchema(nfeItems).omit({
  id: true,
  createdAt: true,
});
export type InsertNfeItem = z.infer<typeof insertNfeItemSchema>;
export type NfeItem = typeof nfeItems.$inferSelect;

export const regimeSimulations = pgTable("fiscal_regime_simulations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id"),
  userId: varchar("user_id").notNull().references(() => users.id),
  annualRevenue: decimal("annual_revenue", { precision: 14, scale: 2 }).notNull(),
  annualPayroll: decimal("annual_payroll", { precision: 14, scale: 2 }).notNull(),
  annualExpenses: decimal("annual_expenses", { precision: 14, scale: 2 }).notNull(),
  profitMargin: decimal("profit_margin", { precision: 5, scale: 2 }),
  sector: text("sector").notNull().default("services"),
  currentRegime: text("current_regime").notNull(),
  simplesTotal: decimal("simples_total", { precision: 14, scale: 2 }),
  simplesRate: decimal("simples_rate", { precision: 5, scale: 2 }),
  presumidoTotal: decimal("presumido_total", { precision: 14, scale: 2 }),
  presumidoRate: decimal("presumido_rate", { precision: 5, scale: 2 }),
  realTotal: decimal("real_total", { precision: 14, scale: 2 }),
  realRate: decimal("real_rate", { precision: 5, scale: 2 }),
  bestRegime: text("best_regime"),
  potentialSaving: decimal("potential_saving", { precision: 14, scale: 2 }),
  details: jsonb("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRegimeSimulationSchema = createInsertSchema(regimeSimulations).omit({
  id: true,
  createdAt: true,
});
export type InsertRegimeSimulation = z.infer<typeof insertRegimeSimulationSchema>;
export type RegimeSimulation = typeof regimeSimulations.$inferSelect;

export * from "./models/chat";
