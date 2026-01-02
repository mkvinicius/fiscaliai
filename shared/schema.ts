import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, decimal, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// ===== USERS =====
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  currentOrgId: varchar("current_org_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// ===== ORGANIZATIONS =====
export const orgs = pgTable("orgs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  cnpj: text("cnpj").notNull().unique(),
  type: text("type").notNull(), // 'buyer' | 'supplier'
  currency: text("currency").notNull().default('BRL'),
  locale: text("locale").notNull().default('pt-BR'),
  referralCode: text("referral_code"), // For suppliers
  stripeCustomerId: text("stripe_customer_id"), // Stripe integration
  subscriptionPlan: text("subscription_plan"), // 'starter' | 'pro'
  subscriptionStatus: text("subscription_status"), // 'active' | 'canceled' | 'past_due'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertOrgSchema = createInsertSchema(orgs).omit({
  id: true,
  createdAt: true,
});

export type InsertOrg = z.infer<typeof insertOrgSchema>;
export type Org = typeof orgs.$inferSelect;

// ===== USER ROLES (junction table) =====
export const userRoles = pgTable("user_roles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  orgId: varchar("org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  role: text("role").notNull(), // 'buyer_owner' | 'buyer_admin' | etc.
}, (table) => ({
  userOrgIdx: index("user_roles_user_org_idx").on(table.userId, table.orgId),
}));

export const insertUserRoleSchema = createInsertSchema(userRoles).omit({
  id: true,
});

export type InsertUserRole = z.infer<typeof insertUserRoleSchema>;
export type UserRole = typeof userRoles.$inferSelect;

// ===== PRODUCTS =====
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sku: text("sku").notNull(),
  description: text("description"),
  unit: text("unit").notNull(),
  minQty: integer("min_qty").notNull().default(0),
  targetQty: integer("target_qty").notNull().default(0),
  currentQty: integer("current_qty").notNull().default(0),
  price: decimal("price", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  orgSkuIdx: index("products_org_sku_idx").on(table.orgId, table.sku),
}));

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
});

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

// ===== STOCK MOVEMENTS =====
export const stockMovements = pgTable("stock_movements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'IN' | 'OUT' | 'ADJUST' | 'COUNT'
  quantity: integer("quantity").notNull(),
  date: timestamp("date").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  productIdx: index("stock_movements_product_idx").on(table.productId),
}));

export const insertStockMovementSchema = createInsertSchema(stockMovements).omit({
  id: true,
  createdAt: true,
});

export type InsertStockMovement = z.infer<typeof insertStockMovementSchema>;
export type StockMovement = typeof stockMovements.$inferSelect;

// ===== RFQs (Requests for Quotation) =====
export const rfqs = pgTable("rfqs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: varchar("org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  status: text("status").notNull().default('draft'), // 'draft' | 'open' | 'closed' | 'awarded'
  dueDate: timestamp("due_date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  orgIdx: index("rfqs_org_idx").on(table.orgId),
}));

export const insertRfqSchema = createInsertSchema(rfqs).omit({
  id: true,
  createdAt: true,
});

export type InsertRfq = z.infer<typeof insertRfqSchema>;
export type Rfq = typeof rfqs.$inferSelect;

// ===== RFQ ITEMS =====
export const rfqItems = pgTable("rfq_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  rfqId: varchar("rfq_id").notNull().references(() => rfqs.id, { onDelete: "cascade" }),
  productId: varchar("product_id").notNull().references(() => products.id),
  quantity: integer("quantity").notNull(),
  unit: text("unit").notNull(),
  notes: text("notes"),
}, (table) => ({
  rfqIdx: index("rfq_items_rfq_idx").on(table.rfqId),
}));

export const insertRfqItemSchema = createInsertSchema(rfqItems).omit({
  id: true,
});

export type InsertRfqItem = z.infer<typeof insertRfqItemSchema>;
export type RfqItem = typeof rfqItems.$inferSelect;

// ===== RFQ INVITES =====
export const rfqInvites = pgTable("rfq_invites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  rfqId: varchar("rfq_id").notNull().references(() => rfqs.id, { onDelete: "cascade" }),
  supplierOrgId: varchar("supplier_org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  status: text("status").notNull().default('pending'), // 'pending' | 'viewed' | 'declined' | 'quoted'
  sentAt: timestamp("sent_at").defaultNow().notNull(),
  viewedAt: timestamp("viewed_at"),
}, (table) => ({
  rfqSupplierIdx: index("rfq_invites_rfq_supplier_idx").on(table.rfqId, table.supplierOrgId),
}));

export const insertRfqInviteSchema = createInsertSchema(rfqInvites).omit({
  id: true,
  sentAt: true,
});

export type InsertRfqInvite = z.infer<typeof insertRfqInviteSchema>;
export type RfqInvite = typeof rfqInvites.$inferSelect;

// ===== QUOTES =====
export const quotes = pgTable("quotes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  rfqId: varchar("rfq_id").notNull().references(() => rfqs.id, { onDelete: "cascade" }),
  supplierOrgId: varchar("supplier_org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  status: text("status").notNull().default('draft'), // 'draft' | 'submitted' | 'accepted' | 'declined'
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  paymentTerms: text("payment_terms"),
  freightCost: decimal("freight_cost", { precision: 10, scale: 2 }),
  submittedAt: timestamp("submitted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  rfqIdx: index("quotes_rfq_idx").on(table.rfqId),
}));

export const insertQuoteSchema = createInsertSchema(quotes).omit({
  id: true,
  createdAt: true,
});

export type InsertQuote = z.infer<typeof insertQuoteSchema>;
export type Quote = typeof quotes.$inferSelect;

// ===== QUOTE ITEMS =====
export const quoteItems = pgTable("quote_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quoteId: varchar("quote_id").notNull().references(() => quotes.id, { onDelete: "cascade" }),
  rfqItemId: varchar("rfq_item_id").notNull().references(() => rfqItems.id),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  leadTime: text("lead_time"),
  notes: text("notes"),
}, (table) => ({
  quoteIdx: index("quote_items_quote_idx").on(table.quoteId),
}));

export const insertQuoteItemSchema = createInsertSchema(quoteItems).omit({
  id: true,
});

export type InsertQuoteItem = z.infer<typeof insertQuoteItemSchema>;
export type QuoteItem = typeof quoteItems.$inferSelect;

// ===== PURCHASE ORDERS =====
export const purchaseOrders = pgTable("purchase_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  buyerOrgId: varchar("buyer_org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  supplierOrgId: varchar("supplier_org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  rfqId: varchar("rfq_id").references(() => rfqs.id),
  quoteId: varchar("quote_id").references(() => quotes.id),
  status: text("status").notNull().default('pending'), // 'pending' | 'accepted' | 'in_delivery' | 'delivered' | 'canceled'
  items: jsonb("items").notNull(), // OrderItem[]
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  history: jsonb("history").notNull().default('[]'), // { status, date, userId }[]
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  buyerIdx: index("purchase_orders_buyer_idx").on(table.buyerOrgId),
  supplierIdx: index("purchase_orders_supplier_idx").on(table.supplierOrgId),
}));

export const insertPurchaseOrderSchema = createInsertSchema(purchaseOrders).omit({
  id: true,
  createdAt: true,
  history: true,
});

export type InsertPurchaseOrder = z.infer<typeof insertPurchaseOrderSchema>;
export type PurchaseOrder = typeof purchaseOrders.$inferSelect;

// ===== THREADS (Messages) =====
export const threads = pgTable("threads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  buyerOrgId: varchar("buyer_org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  supplierOrgId: varchar("supplier_org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  contextType: text("context_type").notNull(), // 'general' | 'rfq' | 'po'
  contextId: varchar("context_id"),
  lastMessageAt: timestamp("last_message_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertThreadSchema = createInsertSchema(threads).omit({
  id: true,
  createdAt: true,
});

export type InsertThread = z.infer<typeof insertThreadSchema>;
export type Thread = typeof threads.$inferSelect;

// ===== MESSAGES =====
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  threadId: varchar("thread_id").notNull().references(() => threads.id, { onDelete: "cascade" }),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  attachments: jsonb("attachments"), // { name: string; url: string }[]
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  threadIdx: index("messages_thread_idx").on(table.threadId),
}));

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

// ===== SUPPLIER REFERRALS =====
export const supplierReferrals = pgTable("supplier_referrals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  supplierOrgId: varchar("supplier_org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).notNull().default('5.00'), // % de comissão
  isActive: text("is_active").notNull().default('true'),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  supplierIdx: index("supplier_referrals_supplier_idx").on(table.supplierOrgId),
  codeIdx: index("supplier_referrals_code_idx").on(table.code),
}));

export const insertSupplierReferralSchema = createInsertSchema(supplierReferrals).omit({
  id: true,
  createdAt: true,
});

export type InsertSupplierReferral = z.infer<typeof insertSupplierReferralSchema>;
export type SupplierReferral = typeof supplierReferrals.$inferSelect;

// ===== REFERRAL REGISTRATIONS (buyers that registered with a referral code) =====
export const referralRegistrations = pgTable("referral_registrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  referralId: varchar("referral_id").notNull().references(() => supplierReferrals.id, { onDelete: "cascade" }),
  buyerOrgId: varchar("buyer_org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  buyerUserId: varchar("buyer_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull().default('active'), // 'active' | 'inactive'
  registeredAt: timestamp("registered_at").defaultNow().notNull(),
}, (table) => ({
  referralIdx: index("referral_registrations_referral_idx").on(table.referralId),
  buyerIdx: index("referral_registrations_buyer_idx").on(table.buyerOrgId),
}));

export const insertReferralRegistrationSchema = createInsertSchema(referralRegistrations).omit({
  id: true,
  registeredAt: true,
});

export type InsertReferralRegistration = z.infer<typeof insertReferralRegistrationSchema>;
export type ReferralRegistration = typeof referralRegistrations.$inferSelect;

// ===== COMMISSION ENTRIES =====
export const commissionEntries = pgTable("commission_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  referralId: varchar("referral_id").notNull().references(() => supplierReferrals.id, { onDelete: "cascade" }),
  referralRegistrationId: varchar("referral_registration_id").notNull().references(() => referralRegistrations.id, { onDelete: "cascade" }),
  purchaseOrderId: varchar("purchase_order_id").notNull().references(() => purchaseOrders.id, { onDelete: "cascade" }),
  orderAmount: decimal("order_amount", { precision: 10, scale: 2 }).notNull(),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).notNull(),
  commissionAmount: decimal("commission_amount", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default('pending'), // 'pending' | 'earned' | 'paid'
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  referralIdx: index("commission_entries_referral_idx").on(table.referralId),
  statusIdx: index("commission_entries_status_idx").on(table.status),
}));

export const insertCommissionEntrySchema = createInsertSchema(commissionEntries).omit({
  id: true,
  createdAt: true,
  paidAt: true,
});

export type InsertCommissionEntry = z.infer<typeof insertCommissionEntrySchema>;
export type CommissionEntry = typeof commissionEntries.$inferSelect;

// ===== RELATIONS =====
export const usersRelations = relations(users, ({ many }) => ({
  roles: many(userRoles),
  messagesSent: many(messages),
}));

export const orgsRelations = relations(orgs, ({ many }) => ({
  userRoles: many(userRoles),
  products: many(products),
  rfqs: many(rfqs),
  quotes: many(quotes),
  purchaseOrdersAsBuyer: many(purchaseOrders, { relationName: "buyer" }),
  purchaseOrdersAsSupplier: many(purchaseOrders, { relationName: "supplier" }),
}));

export const rfqsRelations = relations(rfqs, ({ one, many }) => ({
  org: one(orgs, {
    fields: [rfqs.orgId],
    references: [orgs.id],
  }),
  items: many(rfqItems),
  invites: many(rfqInvites),
  quotes: many(quotes),
}));

export const rfqItemsRelations = relations(rfqItems, ({ one, many }) => ({
  rfq: one(rfqs, {
    fields: [rfqItems.rfqId],
    references: [rfqs.id],
  }),
  product: one(products, {
    fields: [rfqItems.productId],
    references: [products.id],
  }),
  quoteItems: many(quoteItems),
}));

export const quotesRelations = relations(quotes, ({ one, many }) => ({
  rfq: one(rfqs, {
    fields: [quotes.rfqId],
    references: [rfqs.id],
  }),
  supplierOrg: one(orgs, {
    fields: [quotes.supplierOrgId],
    references: [orgs.id],
  }),
  items: many(quoteItems),
}));

export const quoteItemsRelations = relations(quoteItems, ({ one }) => ({
  quote: one(quotes, {
    fields: [quoteItems.quoteId],
    references: [quotes.id],
  }),
  rfqItem: one(rfqItems, {
    fields: [quoteItems.rfqItemId],
    references: [rfqItems.id],
  }),
}));

export const supplierReferralsRelations = relations(supplierReferrals, ({ one, many }) => ({
  supplierOrg: one(orgs, {
    fields: [supplierReferrals.supplierOrgId],
    references: [orgs.id],
  }),
  user: one(users, {
    fields: [supplierReferrals.userId],
    references: [users.id],
  }),
  registrations: many(referralRegistrations),
  commissions: many(commissionEntries),
}));

export const referralRegistrationsRelations = relations(referralRegistrations, ({ one }) => ({
  referral: one(supplierReferrals, {
    fields: [referralRegistrations.referralId],
    references: [supplierReferrals.id],
  }),
  buyerOrg: one(orgs, {
    fields: [referralRegistrations.buyerOrgId],
    references: [orgs.id],
  }),
  buyerUser: one(users, {
    fields: [referralRegistrations.buyerUserId],
    references: [users.id],
  }),
}));

export const commissionEntriesRelations = relations(commissionEntries, ({ one }) => ({
  referral: one(supplierReferrals, {
    fields: [commissionEntries.referralId],
    references: [supplierReferrals.id],
  }),
  registration: one(referralRegistrations, {
    fields: [commissionEntries.referralRegistrationId],
    references: [referralRegistrations.id],
  }),
  purchaseOrder: one(purchaseOrders, {
    fields: [commissionEntries.purchaseOrderId],
    references: [purchaseOrders.id],
  }),
}));
