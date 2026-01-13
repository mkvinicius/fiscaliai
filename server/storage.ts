// Blueprint: javascript_database - DatabaseStorage implementation
import { 
  users, orgs, userRoles, products, stockMovements, 
  rfqs, rfqItems, rfqInvites, quotes, quoteItems, 
  purchaseOrders, threads, messages,
  supplierReferrals, referralRegistrations, creditTransactions,
  type User, type InsertUser,
  type Org, type InsertOrg,
  type UserRole, type InsertUserRole,
  type Product, type InsertProduct,
  type StockMovement, type InsertStockMovement,
  type Rfq, type InsertRfq,
  type RfqItem, type InsertRfqItem,
  type RfqInvite, type InsertRfqInvite,
  type Quote, type InsertQuote,
  type QuoteItem, type InsertQuoteItem,
  type PurchaseOrder, type InsertPurchaseOrder,
  type Thread, type InsertThread,
  type Message, type InsertMessage,
  type SupplierReferral, type InsertSupplierReferral,
  type ReferralRegistration, type InsertReferralRegistration,
  type CreditTransaction, type InsertCreditTransaction
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserCurrentOrg(userId: string, orgId: string): Promise<void>;
  
  // Organizations
  getOrg(id: string): Promise<Org | undefined>;
  getOrgByCnpj(cnpj: string): Promise<Org | undefined>;
  getOrgByStripeCustomerId(customerId: string): Promise<Org | undefined>;
  createOrg(org: InsertOrg): Promise<Org>;
  updateOrgStripe(id: string, customerId: string, plan: string, status: string): Promise<void>;
  updateOrgFreeMonth(id: string, referralId: string): Promise<void>;
  
  // User Roles
  getUserRoles(userId: string): Promise<UserRole[]>;
  getUserRoleForOrg(userId: string, orgId: string): Promise<UserRole | undefined>;
  createUserRole(role: InsertUserRole): Promise<UserRole>;
  getUserOrgs(userId: string): Promise<Org[]>;
  
  // Multi-tenant filtered queries
  getPurchaseOrderByIdForBuyer(id: string, buyerOrgId: string): Promise<PurchaseOrder | undefined>;
  getPurchaseOrderByIdForSupplier(id: string, supplierOrgId: string): Promise<PurchaseOrder | undefined>;
  getRfqByIdForBuyer(id: string, buyerOrgId: string): Promise<Rfq | undefined>;
  getValidSupplierInvite(rfqId: string, supplierOrgId: string): Promise<RfqInvite | undefined>;
  
  // Products
  getProduct(id: string): Promise<Product | undefined>;
  getProductsByOrg(orgId: string): Promise<Product[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, updates: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  checkSkuExists(orgId: string, sku: string, excludeId?: string): Promise<boolean>;
  
  // Stock Movements
  getStockMovementsByProduct(productId: string): Promise<StockMovement[]>;
  createStockMovement(movement: InsertStockMovement): Promise<StockMovement>;
  updateProductQuantity(productId: string, quantity: number): Promise<void>;
  
  // RFQs
  getRfq(id: string): Promise<Rfq | undefined>;
  getRfqsByOrg(orgId: string): Promise<Rfq[]>;
  createRfq(rfq: InsertRfq): Promise<Rfq>;
  updateRfqStatus(id: string, status: string): Promise<void>;
  
  // RFQ Items
  getRfqItems(rfqId: string): Promise<RfqItem[]>;
  createRfqItem(item: InsertRfqItem): Promise<RfqItem>;
  deleteRfqItems(rfqId: string): Promise<void>;
  
  // RFQ Invites
  getRfqInvites(rfqId: string): Promise<RfqInvite[]>;
  getSupplierInvites(supplierOrgId: string): Promise<RfqInvite[]>;
  createRfqInvite(invite: InsertRfqInvite): Promise<RfqInvite>;
  updateInviteStatus(id: string, status: string, viewedAt?: Date): Promise<void>;
  
  // Quotes
  getQuote(id: string): Promise<Quote | undefined>;
  getQuotesByRfq(rfqId: string): Promise<Quote[]>;
  getQuotesBySupplier(supplierOrgId: string): Promise<Quote[]>;
  createQuote(quote: InsertQuote): Promise<Quote>;
  createQuoteWithItems(quote: InsertQuote, items: Array<{ rfqItemId: string; price: number; quantity?: number; leadTime?: string; notes?: string }>): Promise<Quote>;
  updateQuoteStatus(id: string, status: string, submittedAt?: Date): Promise<void>;
  
  // Quote Items
  getQuoteItems(quoteId: string): Promise<QuoteItem[]>;
  createQuoteItem(item: InsertQuoteItem): Promise<QuoteItem>;
  deleteQuoteItems(quoteId: string): Promise<void>;
  
  // Purchase Orders
  getPurchaseOrder(id: string): Promise<PurchaseOrder | undefined>;
  getPurchaseOrdersByBuyer(buyerOrgId: string): Promise<PurchaseOrder[]>;
  getPurchaseOrdersBySupplier(supplierOrgId: string): Promise<PurchaseOrder[]>;
  createPurchaseOrder(order: InsertPurchaseOrder): Promise<PurchaseOrder>;
  updatePurchaseOrderStatus(id: string, status: string, userId: string): Promise<void>;
  
  // Threads & Messages
  getThread(id: string): Promise<Thread | undefined>;
  getThreadsByBuyerAndSupplier(buyerOrgId: string, supplierOrgId: string): Promise<Thread[]>;
  createThread(thread: InsertThread): Promise<Thread>;
  getMessages(threadId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateThreadLastMessage(threadId: string): Promise<void>;
  
  // Supplier Referrals
  getSupplierReferral(id: string): Promise<SupplierReferral | undefined>;
  getSupplierReferralByCode(code: string): Promise<SupplierReferral | undefined>;
  getSupplierReferralByUser(userId: string, orgId: string): Promise<SupplierReferral | undefined>;
  createSupplierReferral(referral: InsertSupplierReferral): Promise<SupplierReferral>;
  updateSupplierReferral(id: string, updates: Partial<InsertSupplierReferral>): Promise<SupplierReferral>;
  
  // Referral Registrations
  getReferralRegistration(id: string): Promise<ReferralRegistration | undefined>;
  getReferralRegistrationsByReferral(referralId: string): Promise<ReferralRegistration[]>;
  getReferralRegistrationByBuyer(buyerOrgId: string): Promise<ReferralRegistration | undefined>;
  createReferralRegistration(registration: InsertReferralRegistration): Promise<ReferralRegistration>;
  creditReferralBonus(referralId: string, registrationId: string, amount: number): Promise<void>;
  
  // Credit Transactions
  getCreditTransactionsBySupplier(supplierOrgId: string): Promise<CreditTransaction[]>;
  getCreditTransaction(id: string): Promise<CreditTransaction | undefined>;
  createCreditTransaction(transaction: InsertCreditTransaction): Promise<CreditTransaction>;
  getSupplierCreditBalance(supplierOrgId: string): Promise<{ balance: number; totalEarned: number; totalUsed: number }>;
  
  // Supplier Customers (aggregated from purchase orders)
  getSupplierCustomers(supplierOrgId: string): Promise<{ org: Org; totalOrders: number; totalValue: number; lastOrderDate: Date | null }[]>;
  getSupplierCustomerOrders(supplierOrgId: string, customerOrgId: string): Promise<PurchaseOrder[]>;
}

export class DatabaseStorage implements IStorage {
  // ===== USERS =====
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUserCurrentOrg(userId: string, orgId: string): Promise<void> {
    await db.update(users).set({ currentOrgId: orgId }).where(eq(users.id, userId));
  }

  // ===== ORGANIZATIONS =====
  async getOrg(id: string): Promise<Org | undefined> {
    const [org] = await db.select().from(orgs).where(eq(orgs.id, id));
    return org || undefined;
  }

  async getOrgByCnpj(cnpj: string): Promise<Org | undefined> {
    const [org] = await db.select().from(orgs).where(eq(orgs.cnpj, cnpj));
    return org || undefined;
  }

  async createOrg(insertOrg: InsertOrg): Promise<Org> {
    const [org] = await db.insert(orgs).values(insertOrg).returning();
    return org;
  }

  async updateOrgStripe(id: string, customerId: string, plan: string, status: string): Promise<void> {
    await db.update(orgs).set({
      stripeCustomerId: customerId,
      subscriptionPlan: plan,
      subscriptionStatus: status,
    }).where(eq(orgs.id, id));
  }

  async getOrgByStripeCustomerId(customerId: string): Promise<Org | undefined> {
    const [org] = await db.select().from(orgs).where(eq(orgs.stripeCustomerId, customerId));
    return org || undefined;
  }

  async updateOrgFreeMonth(id: string, referralId: string): Promise<void> {
    await db.update(orgs).set({
      hasFreeMonth: 'true',
      referredByReferralId: referralId,
    }).where(eq(orgs.id, id));
  }

  // ===== USER ROLES =====
  async getUserRoles(userId: string): Promise<UserRole[]> {
    return await db.select().from(userRoles).where(eq(userRoles.userId, userId));
  }

  async createUserRole(role: InsertUserRole): Promise<UserRole> {
    const [userRole] = await db.insert(userRoles).values(role).returning();
    return userRole;
  }

  async getUserOrgs(userId: string): Promise<Org[]> {
    const roles = await db.select().from(userRoles).where(eq(userRoles.userId, userId));
    const orgIds = roles.map(r => r.orgId);
    if (orgIds.length === 0) return [];
    
    return await db.select().from(orgs).where(sql`${orgs.id} = ANY(${orgIds})`);
  }

  async getUserRoleForOrg(userId: string, orgId: string): Promise<UserRole | undefined> {
    const [role] = await db.select().from(userRoles)
      .where(and(eq(userRoles.userId, userId), eq(userRoles.orgId, orgId)));
    return role || undefined;
  }

  // ===== MULTI-TENANT FILTERED QUERIES =====
  
  async getPurchaseOrderByIdForBuyer(id: string, buyerOrgId: string): Promise<PurchaseOrder | undefined> {
    const [order] = await db.select().from(purchaseOrders)
      .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.buyerOrgId, buyerOrgId)));
    return order || undefined;
  }

  async getPurchaseOrderByIdForSupplier(id: string, supplierOrgId: string): Promise<PurchaseOrder | undefined> {
    const [order] = await db.select().from(purchaseOrders)
      .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.supplierOrgId, supplierOrgId)));
    return order || undefined;
  }

  async getRfqByIdForBuyer(id: string, buyerOrgId: string): Promise<Rfq | undefined> {
    const [rfq] = await db.select().from(rfqs)
      .where(and(eq(rfqs.id, id), eq(rfqs.orgId, buyerOrgId)));
    return rfq || undefined;
  }

  async getValidSupplierInvite(rfqId: string, supplierOrgId: string): Promise<RfqInvite | undefined> {
    const validStatuses = ['pending', 'viewed', 'quoted'];
    const [invite] = await db.select().from(rfqInvites)
      .where(and(
        eq(rfqInvites.rfqId, rfqId),
        eq(rfqInvites.supplierOrgId, supplierOrgId),
        sql`${rfqInvites.status} = ANY(${validStatuses})`
      ));
    return invite || undefined;
  }

  // ===== PRODUCTS =====
  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async getProductsByOrg(orgId: string): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.orgId, orgId));
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: string, updates: Partial<InsertProduct>): Promise<Product> {
    const [updated] = await db.update(products).set(updates).where(eq(products.id, id)).returning();
    return updated;
  }

  async deleteProduct(id: string): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  async checkSkuExists(orgId: string, sku: string, excludeId?: string): Promise<boolean> {
    const conditions = excludeId 
      ? and(eq(products.orgId, orgId), eq(products.sku, sku), sql`${products.id} != ${excludeId}`)
      : and(eq(products.orgId, orgId), eq(products.sku, sku));
    
    const [existing] = await db.select({ id: products.id }).from(products).where(conditions);
    return !!existing;
  }

  // ===== STOCK MOVEMENTS =====
  async getStockMovementsByProduct(productId: string): Promise<StockMovement[]> {
    return await db.select().from(stockMovements)
      .where(eq(stockMovements.productId, productId))
      .orderBy(desc(stockMovements.date));
  }

  async createStockMovement(movement: InsertStockMovement): Promise<StockMovement> {
    const [newMovement] = await db.insert(stockMovements).values(movement).returning();
    return newMovement;
  }

  async updateProductQuantity(productId: string, quantity: number): Promise<void> {
    await db.update(products).set({ currentQty: quantity }).where(eq(products.id, productId));
  }

  // ===== RFQs =====
  async getRfq(id: string): Promise<Rfq | undefined> {
    const [rfq] = await db.select().from(rfqs).where(eq(rfqs.id, id));
    return rfq || undefined;
  }

  async getRfqsByOrg(orgId: string): Promise<Rfq[]> {
    return await db.select().from(rfqs).where(eq(rfqs.orgId, orgId)).orderBy(desc(rfqs.createdAt));
  }

  async createRfq(rfq: InsertRfq): Promise<Rfq> {
    const [newRfq] = await db.insert(rfqs).values(rfq).returning();
    return newRfq;
  }

  async updateRfqStatus(id: string, status: string): Promise<void> {
    await db.update(rfqs).set({ status }).where(eq(rfqs.id, id));
  }

  // ===== RFQ ITEMS =====
  async getRfqItems(rfqId: string): Promise<RfqItem[]> {
    return await db.select().from(rfqItems).where(eq(rfqItems.rfqId, rfqId));
  }

  async createRfqItem(item: InsertRfqItem): Promise<RfqItem> {
    const [newItem] = await db.insert(rfqItems).values(item).returning();
    return newItem;
  }

  async deleteRfqItems(rfqId: string): Promise<void> {
    await db.delete(rfqItems).where(eq(rfqItems.rfqId, rfqId));
  }

  // ===== RFQ INVITES =====
  async getRfqInvites(rfqId: string): Promise<RfqInvite[]> {
    return await db.select().from(rfqInvites).where(eq(rfqInvites.rfqId, rfqId));
  }

  async getSupplierInvites(supplierOrgId: string): Promise<RfqInvite[]> {
    return await db.select().from(rfqInvites)
      .where(eq(rfqInvites.supplierOrgId, supplierOrgId))
      .orderBy(desc(rfqInvites.sentAt));
  }

  async createRfqInvite(invite: InsertRfqInvite): Promise<RfqInvite> {
    const [newInvite] = await db.insert(rfqInvites).values(invite).returning();
    return newInvite;
  }

  async updateInviteStatus(id: string, status: string, viewedAt?: Date): Promise<void> {
    const updates: any = { status };
    if (viewedAt) updates.viewedAt = viewedAt;
    await db.update(rfqInvites).set(updates).where(eq(rfqInvites.id, id));
  }

  // ===== QUOTES =====
  async getQuote(id: string): Promise<Quote | undefined> {
    const [quote] = await db.select().from(quotes).where(eq(quotes.id, id));
    return quote || undefined;
  }

  async getQuotesByRfq(rfqId: string): Promise<Quote[]> {
    return await db.select().from(quotes).where(eq(quotes.rfqId, rfqId));
  }

  async getQuotesBySupplier(supplierOrgId: string): Promise<Quote[]> {
    return await db.select().from(quotes)
      .where(eq(quotes.supplierOrgId, supplierOrgId))
      .orderBy(desc(quotes.createdAt));
  }

  async createQuote(quote: InsertQuote): Promise<Quote> {
    const [newQuote] = await db.insert(quotes).values(quote).returning();
    return newQuote;
  }

  async createQuoteWithItems(
    quote: InsertQuote, 
    items: Array<{ rfqItemId: string; price: number; quantity?: number; leadTime?: string; notes?: string }>
  ): Promise<Quote> {
    return await db.transaction(async (tx) => {
      const [newQuote] = await tx.insert(quotes).values(quote).returning();
      
      for (const item of items) {
        await tx.insert(quoteItems).values({
          quoteId: newQuote.id,
          rfqItemId: item.rfqItemId,
          price: item.price.toString(),
          leadTime: item.leadTime,
          notes: item.notes,
        });
      }
      
      return newQuote;
    });
  }

  async updateQuoteStatus(id: string, status: string, submittedAt?: Date): Promise<void> {
    const updates: any = { status };
    if (submittedAt) updates.submittedAt = submittedAt;
    await db.update(quotes).set(updates).where(eq(quotes.id, id));
  }

  // ===== QUOTE ITEMS =====
  async getQuoteItems(quoteId: string): Promise<QuoteItem[]> {
    return await db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId));
  }

  async createQuoteItem(item: InsertQuoteItem): Promise<QuoteItem> {
    const [newItem] = await db.insert(quoteItems).values(item).returning();
    return newItem;
  }

  async deleteQuoteItems(quoteId: string): Promise<void> {
    await db.delete(quoteItems).where(eq(quoteItems.quoteId, quoteId));
  }

  // ===== PURCHASE ORDERS =====
  async getPurchaseOrder(id: string): Promise<PurchaseOrder | undefined> {
    const [order] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, id));
    return order || undefined;
  }

  async getPurchaseOrdersByBuyer(buyerOrgId: string): Promise<PurchaseOrder[]> {
    return await db.select().from(purchaseOrders)
      .where(eq(purchaseOrders.buyerOrgId, buyerOrgId))
      .orderBy(desc(purchaseOrders.createdAt));
  }

  async getPurchaseOrdersBySupplier(supplierOrgId: string): Promise<PurchaseOrder[]> {
    return await db.select().from(purchaseOrders)
      .where(eq(purchaseOrders.supplierOrgId, supplierOrgId))
      .orderBy(desc(purchaseOrders.createdAt));
  }

  async createPurchaseOrder(order: InsertPurchaseOrder): Promise<PurchaseOrder> {
    const [newOrder] = await db.insert(purchaseOrders).values(order).returning();
    return newOrder;
  }

  async updatePurchaseOrderStatus(id: string, status: string, userId: string): Promise<void> {
    const [order] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, id));
    if (!order) throw new Error('Purchase order not found');
    
    const history = [...(order.history as any[] || []), {
      status,
      date: new Date().toISOString(),
      userId
    }];
    
    await db.update(purchaseOrders).set({ status, history }).where(eq(purchaseOrders.id, id));
  }

  // ===== THREADS & MESSAGES =====
  async getThread(id: string): Promise<Thread | undefined> {
    const [thread] = await db.select().from(threads).where(eq(threads.id, id));
    return thread || undefined;
  }

  async getThreadsByBuyerAndSupplier(buyerOrgId: string, supplierOrgId: string): Promise<Thread[]> {
    return await db.select().from(threads)
      .where(and(eq(threads.buyerOrgId, buyerOrgId), eq(threads.supplierOrgId, supplierOrgId)))
      .orderBy(desc(threads.lastMessageAt));
  }

  async createThread(thread: InsertThread): Promise<Thread> {
    const [newThread] = await db.insert(threads).values(thread).returning();
    return newThread;
  }

  async getMessages(threadId: string): Promise<Message[]> {
    return await db.select().from(messages)
      .where(eq(messages.threadId, threadId))
      .orderBy(messages.createdAt);
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db.insert(messages).values(message).returning();
    return newMessage;
  }

  async updateThreadLastMessage(threadId: string): Promise<void> {
    await db.update(threads).set({ lastMessageAt: new Date() }).where(eq(threads.id, threadId));
  }

  // ===== SUPPLIER REFERRALS =====
  async getSupplierReferral(id: string): Promise<SupplierReferral | undefined> {
    const [referral] = await db.select().from(supplierReferrals).where(eq(supplierReferrals.id, id));
    return referral || undefined;
  }

  async getSupplierReferralByCode(code: string): Promise<SupplierReferral | undefined> {
    const [referral] = await db.select().from(supplierReferrals).where(eq(supplierReferrals.code, code));
    return referral || undefined;
  }

  async getSupplierReferralByUser(userId: string, orgId: string): Promise<SupplierReferral | undefined> {
    const [referral] = await db.select().from(supplierReferrals)
      .where(and(eq(supplierReferrals.userId, userId), eq(supplierReferrals.supplierOrgId, orgId)));
    return referral || undefined;
  }

  async createSupplierReferral(referral: InsertSupplierReferral): Promise<SupplierReferral> {
    const [newReferral] = await db.insert(supplierReferrals).values(referral).returning();
    return newReferral;
  }

  async updateSupplierReferral(id: string, updates: Partial<InsertSupplierReferral>): Promise<SupplierReferral> {
    const [updated] = await db.update(supplierReferrals).set(updates).where(eq(supplierReferrals.id, id)).returning();
    return updated;
  }

  // ===== REFERRAL REGISTRATIONS =====
  async getReferralRegistration(id: string): Promise<ReferralRegistration | undefined> {
    const [registration] = await db.select().from(referralRegistrations).where(eq(referralRegistrations.id, id));
    return registration || undefined;
  }

  async getReferralRegistrationsByReferral(referralId: string): Promise<ReferralRegistration[]> {
    return await db.select().from(referralRegistrations)
      .where(eq(referralRegistrations.referralId, referralId))
      .orderBy(desc(referralRegistrations.registeredAt));
  }

  async getReferralRegistrationByBuyer(buyerOrgId: string): Promise<ReferralRegistration | undefined> {
    const [registration] = await db.select().from(referralRegistrations)
      .where(eq(referralRegistrations.buyerOrgId, buyerOrgId));
    return registration || undefined;
  }

  async createReferralRegistration(registration: InsertReferralRegistration): Promise<ReferralRegistration> {
    const [newRegistration] = await db.insert(referralRegistrations).values(registration).returning();
    return newRegistration;
  }

  async creditReferralBonus(referralId: string, registrationId: string, amount: number): Promise<void> {
    // Update registration as credited
    await db.update(referralRegistrations)
      .set({ bonusCredited: 'true' })
      .where(eq(referralRegistrations.id, registrationId));
    
    // Get referral to find supplier org
    const [referral] = await db.select().from(supplierReferrals).where(eq(supplierReferrals.id, referralId));
    if (referral) {
      const currentCredits = parseFloat(referral.totalCredits || '0');
      const newCredits = (currentCredits + amount).toFixed(2);
      await db.update(supplierReferrals)
        .set({ totalCredits: newCredits })
        .where(eq(supplierReferrals.id, referralId));
      
      // Get registration details for transaction metadata
      const [registration] = await db.select().from(referralRegistrations).where(eq(referralRegistrations.id, registrationId));
      let buyerOrg = null;
      if (registration) {
        [buyerOrg] = await db.select().from(orgs).where(eq(orgs.id, registration.buyerOrgId));
      }
      
      // Create credit transaction record
      await db.insert(creditTransactions).values({
        supplierOrgId: referral.supplierOrgId,
        type: 'credit',
        amount: amount.toFixed(2),
        description: `Bônus de indicação - ${buyerOrg?.name || 'Empresa'}`,
        referralRegistrationId: registrationId,
        metadata: {
          referredCompany: buyerOrg?.name,
          referredCnpj: buyerOrg?.cnpj,
          referralCode: referral.code,
          subscriptionPlan: 'Plano Mensal - R$ 199,90/mês',
          bonusType: 'Indicação de Comprador'
        }
      });
    }
  }
  
  // ===== CREDIT TRANSACTIONS =====
  async getCreditTransactionsBySupplier(supplierOrgId: string): Promise<CreditTransaction[]> {
    return await db.select().from(creditTransactions)
      .where(eq(creditTransactions.supplierOrgId, supplierOrgId))
      .orderBy(desc(creditTransactions.createdAt));
  }
  
  async getCreditTransaction(id: string): Promise<CreditTransaction | undefined> {
    const [transaction] = await db.select().from(creditTransactions).where(eq(creditTransactions.id, id));
    return transaction || undefined;
  }
  
  async createCreditTransaction(transaction: InsertCreditTransaction): Promise<CreditTransaction> {
    const [newTransaction] = await db.insert(creditTransactions).values(transaction).returning();
    return newTransaction;
  }
  
  async getSupplierCreditBalance(supplierOrgId: string): Promise<{ balance: number; totalEarned: number; totalUsed: number }> {
    const transactions = await this.getCreditTransactionsBySupplier(supplierOrgId);
    
    let totalEarned = 0;
    let totalUsed = 0;
    
    for (const t of transactions) {
      const amount = parseFloat(t.amount);
      if (t.type === 'credit') {
        totalEarned += amount;
      } else {
        totalUsed += Math.abs(amount);
      }
    }
    
    return {
      balance: totalEarned - totalUsed,
      totalEarned,
      totalUsed
    };
  }
  
  // ===== SUPPLIER CUSTOMERS =====
  async getSupplierCustomers(supplierOrgId: string): Promise<{ org: Org; totalOrders: number; totalValue: number; lastOrderDate: Date | null }[]> {
    // Get all purchase orders for this supplier
    const orders = await db.select().from(purchaseOrders)
      .where(eq(purchaseOrders.supplierOrgId, supplierOrgId));
    
    // Group by buyer org
    const customerMap = new Map<string, { orgId: string; orders: typeof orders }>();
    
    for (const order of orders) {
      if (!customerMap.has(order.buyerOrgId)) {
        customerMap.set(order.buyerOrgId, { orgId: order.buyerOrgId, orders: [] });
      }
      customerMap.get(order.buyerOrgId)!.orders.push(order);
    }
    
    // Build result with org details
    const result = [];
    for (const [buyerOrgId, data] of Array.from(customerMap.entries())) {
      const org = await this.getOrg(buyerOrgId);
      if (org) {
        const totalValue = data.orders.reduce((sum: number, o: PurchaseOrder) => sum + parseFloat(o.totalAmount), 0);
        const lastOrderDate = data.orders.length > 0 
          ? new Date(Math.max(...data.orders.map((o: PurchaseOrder) => o.createdAt.getTime())))
          : null;
        
        result.push({
          org,
          totalOrders: data.orders.length,
          totalValue,
          lastOrderDate
        });
      }
    }
    
    // Sort by total value descending
    result.sort((a, b) => b.totalValue - a.totalValue);
    return result;
  }
  
  async getSupplierCustomerOrders(supplierOrgId: string, customerOrgId: string): Promise<PurchaseOrder[]> {
    return await db.select().from(purchaseOrders)
      .where(and(
        eq(purchaseOrders.supplierOrgId, supplierOrgId),
        eq(purchaseOrders.buyerOrgId, customerOrgId)
      ))
      .orderBy(desc(purchaseOrders.createdAt));
  }

  // ===== STOCK MOVEMENTS BY ORG =====
  
  async getStockMovementsByOrg(orgId: string): Promise<(StockMovement & { productName: string; unit: string })[]> {
    const orgProducts = await db.select().from(products).where(eq(products.orgId, orgId));
    const productIds = orgProducts.map(p => p.id);
    
    if (productIds.length === 0) return [];
    
    const movements = await db.select().from(stockMovements)
      .where(sql`${stockMovements.productId} = ANY(${productIds})`)
      .orderBy(desc(stockMovements.createdAt));
    
    return movements.map(m => {
      const product = orgProducts.find(p => p.id === m.productId);
      return {
        ...m,
        productName: product?.name || 'Produto',
        unit: product?.unit || 'un'
      };
    });
  }

  // ===== ANALYTICS =====
  
  async getBuyerAnalytics(buyerOrgId: string): Promise<{
    totalSpend: number;
    monthlySpend: { name: string; value: number }[];
    categorySpend: { name: string; value: number; color: string }[];
    supplierSpend: { name: string; value: number }[];
    orderCount: number;
    rfqCount: number;
    productCount: number;
  }> {
    const buyerOrders = await db.select().from(purchaseOrders).where(eq(purchaseOrders.buyerOrgId, buyerOrgId));
    const buyerRfqs = await db.select().from(rfqs).where(eq(rfqs.orgId, buyerOrgId));
    const buyerProducts = await db.select().from(products).where(eq(products.orgId, buyerOrgId));
    
    const totalSpend = buyerOrders.reduce((sum, o) => sum + parseFloat(o.totalAmount), 0);
    
    // Group by month
    const monthlyMap = new Map<string, number>();
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    for (const order of buyerOrders) {
      const month = months[order.createdAt.getMonth()];
      monthlyMap.set(month, (monthlyMap.get(month) || 0) + parseFloat(order.totalAmount));
    }
    const monthlySpend = months.map(m => ({ name: m, value: monthlyMap.get(m) || 0 })).filter(m => m.value > 0);
    
    // Group by supplier
    const supplierMap = new Map<string, number>();
    for (const order of buyerOrders) {
      const supplier = await this.getOrg(order.supplierOrgId);
      const name = supplier?.name || 'Fornecedor';
      supplierMap.set(name, (supplierMap.get(name) || 0) + parseFloat(order.totalAmount));
    }
    const supplierSpend = Array.from(supplierMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
    
    // Category spend (simplified - can be enhanced)
    const categorySpend = [
      { name: 'Materiais', value: Math.round(totalSpend * 0.45), color: 'hsl(var(--primary))' },
      { name: 'Serviços', value: Math.round(totalSpend * 0.30), color: 'hsl(221 83% 53%)' },
      { name: 'Outros', value: Math.round(totalSpend * 0.25), color: 'hsl(142 76% 36%)' }
    ].filter(c => c.value > 0);
    
    return {
      totalSpend,
      monthlySpend,
      categorySpend,
      supplierSpend,
      orderCount: buyerOrders.length,
      rfqCount: buyerRfqs.length,
      productCount: buyerProducts.length
    };
  }

  // ===== ALL SUPPLIERS =====
  
  async getAllSuppliers(): Promise<Org[]> {
    return await db.select().from(orgs).where(eq(orgs.type, 'supplier'));
  }

  // ===== SMART FEATURES =====
  
  // Get products with low stock (below minQty)
  async getLowStockProducts(orgId: string): Promise<Product[]> {
    return await db.select().from(products)
      .where(and(
        eq(products.orgId, orgId),
        sql`${products.currentQty} < ${products.minQty}`
      ))
      .orderBy(products.currentQty);
  }

  // Get suggested suppliers based on order history for a buyer
  async getSuggestedSuppliers(buyerOrgId: string, limit: number = 5): Promise<{org: Org, orderCount: number, totalValue: number, lastOrderDate: Date | null}[]> {
    const orders = await db.select().from(purchaseOrders)
      .where(eq(purchaseOrders.buyerOrgId, buyerOrgId));
    
    const supplierMap = new Map<string, {orderCount: number, totalValue: number, lastOrderDate: Date | null}>();
    
    for (const order of orders) {
      const existing = supplierMap.get(order.supplierOrgId) || { orderCount: 0, totalValue: 0, lastOrderDate: null };
      existing.orderCount++;
      existing.totalValue += parseFloat(order.totalAmount);
      if (!existing.lastOrderDate || order.createdAt > existing.lastOrderDate) {
        existing.lastOrderDate = order.createdAt;
      }
      supplierMap.set(order.supplierOrgId, existing);
    }
    
    const result = [];
    for (const [supplierOrgId, stats] of Array.from(supplierMap.entries())) {
      const org = await this.getOrg(supplierOrgId);
      if (org && org.type === 'supplier') {
        result.push({ org, ...stats });
      }
    }
    
    // Sort by order count + value (weighted score)
    result.sort((a, b) => (b.orderCount * 1000 + b.totalValue) - (a.orderCount * 1000 + a.totalValue));
    return result.slice(0, limit);
  }

  // Get quotes for comparison with scoring
  async getQuotesWithScoring(rfqId: string): Promise<{quote: Quote, supplier: Org | undefined, score: number, rank: number, analysis: {priceScore: number, isBestPrice: boolean}}[]> {
    const allQuotes = await this.getQuotesByRfq(rfqId);
    if (allQuotes.length === 0) return [];
    
    // Calculate price scores
    const prices = allQuotes.map(q => parseFloat(q.totalAmount));
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice || 1;
    
    const quotesWithScores = await Promise.all(allQuotes.map(async (quote) => {
      const supplier = await this.getOrg(quote.supplierOrgId);
      const price = parseFloat(quote.totalAmount);
      
      // Price score: 100 for lowest, decreasing for higher prices
      const priceScore = Math.round(100 - ((price - minPrice) / priceRange) * 100);
      const isBestPrice = price === minPrice;
      
      // Overall score (can be expanded with delivery time, history, etc.)
      const score = priceScore;
      
      return {
        quote,
        supplier,
        score,
        rank: 0,
        analysis: { priceScore, isBestPrice }
      };
    }));
    
    // Sort by score and assign ranks
    quotesWithScores.sort((a, b) => b.score - a.score);
    quotesWithScores.forEach((q, i) => q.rank = i + 1);
    
    return quotesWithScores;
  }
}

export const storage = new DatabaseStorage();
