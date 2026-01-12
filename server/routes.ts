import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { requireAuth, hashPassword } from "./auth";
import passport from "passport";
import { z } from "zod";
import { insertUserSchema, insertOrgSchema, insertProductSchema, insertRfqSchema, insertQuoteSchema, insertPurchaseOrderSchema } from "@shared/schema";
import { stripeService } from "./stripeService";
import { getStripePublishableKey } from "./stripeClient";

// Generate unique referral code from org name
function generateReferralCode(orgName: string): string {
  const prefix = orgName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .substring(0, 4)
    .padEnd(4, 'X');
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}${suffix}`;
}

// Extended Express Request with user
declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      name: string;
      currentOrgId: string | null;
      password: string;
      createdAt: Date;
    }
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // ===== AUTHENTICATION =====
  
  // Register
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password, name, orgName, cnpj, orgType, referralCode } = req.body;
      
      // Validate input
      if (!email || !password || !name || !orgName || !cnpj || !orgType) {
        return res.status(400).json({ message: "Dados incompletos" });
      }

      // Check if user exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email já cadastrado" });
      }

      // Check if CNPJ exists
      const existingOrg = await storage.getOrgByCnpj(cnpj);
      if (existingOrg) {
        return res.status(400).json({ message: "CNPJ já cadastrado" });
      }

      // Validate referral code if provided (only for buyers)
      let referral = null;
      if (referralCode && orgType === 'buyer') {
        referral = await storage.getSupplierReferralByCode(referralCode.toUpperCase());
        if (!referral || referral.isActive !== 'true') {
          return res.status(400).json({ message: "Código de indicação inválido" });
        }
      }

      // Hash password
      const hashedPassword = await hashPassword(password);

      // Create organization
      const org = await storage.createOrg({
        name: orgName,
        cnpj,
        type: orgType,
        currency: 'BRL',
        locale: 'pt-BR',
      });

      // Create user
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        name,
        currentOrgId: org.id,
      });

      // Create user role
      const role = orgType === 'buyer' ? 'buyer_owner' : 'supplier_owner';
      await storage.createUserRole({
        userId: user.id,
        orgId: org.id,
        role,
      });

      // If buyer registered with referral code, create registration record and mark free month
      if (referral && orgType === 'buyer') {
        const registration = await storage.createReferralRegistration({
          referralId: referral.id,
          buyerOrgId: org.id,
          buyerUserId: user.id,
          bonusAmount: '199.90',
          bonusCredited: 'false',
        });
        
        // Mark buyer org as having free month
        await storage.updateOrgFreeMonth(org.id, referral.id);
        
        // Credit bonus to supplier (R$ 199,90)
        await storage.creditReferralBonus(referral.id, registration.id, 199.90);
      }

      // If supplier, create their referral code automatically
      if (orgType === 'supplier') {
        const code = generateReferralCode(org.name);
        await storage.createSupplierReferral({
          supplierOrgId: org.id,
          userId: user.id,
          code,
          isActive: 'true',
          totalCredits: '0.00',
        });
      }

      // Auto-login after registration
      req.login(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Erro ao fazer login" });
        }
        
        const userResponse = {
          id: user.id,
          email: user.email,
          name: user.name,
          currentOrgId: user.currentOrgId,
          roles: { [org.id]: role },
        };

        res.json({ user: userResponse, org });
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Erro ao registrar usuário" });
    }
  });

  // Login
  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: Express.User, info: any) => {
      if (err) {
        return res.status(500).json({ message: "Erro no servidor" });
      }
      if (!user) {
        return res.status(401).json({ message: info?.message || "Credenciais inválidas" });
      }

      req.login(user, async (err) => {
        if (err) {
          return res.status(500).json({ message: "Erro ao fazer login" });
        }

        // Get user roles
        const roles = await storage.getUserRoles(user.id);
        const rolesMap = roles.reduce((acc, role) => {
          acc[role.orgId] = role.role;
          return acc;
        }, {} as Record<string, string>);

        // Get current org
        const org = user.currentOrgId ? await storage.getOrg(user.currentOrgId) : null;

        const userResponse = {
          id: user.id,
          email: user.email,
          name: user.name,
          currentOrgId: user.currentOrgId,
          roles: rolesMap,
        };

        res.json({ user: userResponse, org });
      });
    })(req, res, next);
  });

  // Logout
  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Erro ao fazer logout" });
      }
      res.json({ message: "Logout realizado" });
    });
  });

  // Get current user
  app.get("/api/auth/me", requireAuth, async (req, res) => {
    const user = req.user!;
    
    const roles = await storage.getUserRoles(user.id);
    const rolesMap = roles.reduce((acc, role) => {
      acc[role.orgId] = role.role;
      return acc;
    }, {} as Record<string, string>);

    const org = user.currentOrgId ? await storage.getOrg(user.currentOrgId) : null;

    const userResponse = {
      id: user.id,
      email: user.email,
      name: user.name,
      currentOrgId: user.currentOrgId,
      roles: rolesMap,
    };

    res.json({ user: userResponse, org });
  });

  // Switch organization
  app.post("/api/auth/switch-org/:orgId", requireAuth, async (req, res) => {
    const { orgId } = req.params;
    const user = req.user!;

    // Check if user has access to this org
    const roles = await storage.getUserRoles(user.id);
    const hasAccess = roles.some(r => r.orgId === orgId);

    if (!hasAccess) {
      return res.status(403).json({ message: "Acesso negado" });
    }

    await storage.updateUserCurrentOrg(user.id, orgId);
    const org = await storage.getOrg(orgId);

    res.json({ org });
  });

  // ===== PRODUCTS =====
  
  app.get("/api/products", requireAuth, async (req, res) => {
    const user = req.user!;
    if (!user.currentOrgId) {
      return res.status(400).json({ message: "Nenhuma organização selecionada" });
    }

    const products = await storage.getProductsByOrg(user.currentOrgId);
    res.json(products);
  });

  app.post("/api/products", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const productData = insertProductSchema.parse({
        ...req.body,
        orgId: user.currentOrgId,
      });

      // Check SKU duplication
      const skuExists = await storage.checkSkuExists(user.currentOrgId, productData.sku);
      if (skuExists) {
        return res.status(400).json({ message: "SKU já existe nesta organização" });
      }

      const product = await storage.createProduct(productData);
      res.json(product);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Dados inválidos", errors: error.errors });
      }
      console.error("Create product error:", error);
      res.status(500).json({ message: "Erro ao criar produto" });
    }
  });

  app.patch("/api/products/:id", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const { id } = req.params;

      const product = await storage.getProduct(id);
      if (!product || product.orgId !== user.currentOrgId) {
        return res.status(404).json({ message: "Produto não encontrado" });
      }

      // Check SKU duplication if SKU is being changed
      if (req.body.sku && req.body.sku !== product.sku) {
        const skuExists = await storage.checkSkuExists(user.currentOrgId, req.body.sku, id);
        if (skuExists) {
          return res.status(400).json({ message: "SKU já existe nesta organização" });
        }
      }

      const updated = await storage.updateProduct(id, req.body);
      res.json(updated);
    } catch (error) {
      console.error("Update product error:", error);
      res.status(500).json({ message: "Erro ao atualizar produto" });
    }
  });

  app.delete("/api/products/:id", requireAuth, async (req, res) => {
    const user = req.user!;
    const { id } = req.params;

    const product = await storage.getProduct(id);
    if (!product || product.orgId !== user.currentOrgId) {
      return res.status(404).json({ message: "Produto não encontrado" });
    }

    await storage.deleteProduct(id);
    res.json({ message: "Produto deletado" });
  });

  // ===== RFQs =====
  
  app.get("/api/rfqs", requireAuth, async (req, res) => {
    const user = req.user!;
    if (!user.currentOrgId) {
      return res.status(400).json({ message: "Nenhuma organização selecionada" });
    }

    const rfqs = await storage.getRfqsByOrg(user.currentOrgId);
    res.json(rfqs);
  });

  app.get("/api/rfqs/:id", requireAuth, async (req, res) => {
    const { id } = req.params;
    const rfq = await storage.getRfq(id);
    
    if (!rfq) {
      return res.status(404).json({ message: "RFQ não encontrada" });
    }

    // Get items and invites with supplier names
    const items = await storage.getRfqItems(id);
    const invites = await storage.getRfqInvites(id);
    
    const invitesWithSuppliers = await Promise.all(
      invites.map(async (invite) => {
        const supplier = await storage.getOrg(invite.supplierOrgId);
        return {
          ...invite,
          supplier: supplier ? { id: supplier.id, name: supplier.name } : null
        };
      })
    );

    res.json({ ...rfq, items, invites: invitesWithSuppliers });
  });

  app.post("/api/rfqs", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const { title, dueDate, items, supplierIds } = req.body;

      // Create RFQ
      const rfq = await storage.createRfq({
        orgId: user.currentOrgId,
        title,
        dueDate: new Date(dueDate),
        status: 'draft',
      });

      // Create items
      for (const item of items) {
        await storage.createRfqItem({
          rfqId: rfq.id,
          productId: item.productId,
          quantity: item.quantity,
          unit: item.unit,
          notes: item.notes,
        });
      }

      // Create invites if supplierIds provided
      if (supplierIds && supplierIds.length > 0) {
        for (const supplierId of supplierIds) {
          await storage.createRfqInvite({
            rfqId: rfq.id,
            supplierOrgId: supplierId,
            status: 'pending',
          });
        }
      }

      res.json(rfq);
    } catch (error) {
      console.error("Create RFQ error:", error);
      res.status(500).json({ message: "Erro ao criar RFQ" });
    }
  });

  app.patch("/api/rfqs/:id/status", requireAuth, async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    await storage.updateRfqStatus(id, status);
    res.json({ message: "Status atualizado" });
  });

  // ===== QUOTES =====
  
  app.get("/api/quotes/rfq/:rfqId", requireAuth, async (req, res) => {
    const { rfqId } = req.params;
    const quotes = await storage.getQuotesByRfq(rfqId);
    
    // Get items and supplier info for each quote
    const quotesWithDetails = await Promise.all(
      quotes.map(async (quote) => {
        const items = await storage.getQuoteItems(quote.id);
        const supplier = await storage.getOrg(quote.supplierOrgId);
        return { 
          ...quote, 
          items,
          supplier: supplier ? { id: supplier.id, name: supplier.name } : null
        };
      })
    );

    res.json(quotesWithDetails);
  });

  app.post("/api/quotes", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const { rfqId, items, paymentTerms, freightCost } = req.body;

      // Calculate total
      const totalAmount = items.reduce((sum: number, item: any) => {
        return sum + (parseFloat(item.price) * item.quantity);
      }, 0) + (freightCost || 0);

      // Create quote
      const quote = await storage.createQuote({
        rfqId,
        supplierOrgId: user.currentOrgId,
        status: 'draft',
        totalAmount: totalAmount.toString(),
        paymentTerms,
        freightCost: freightCost?.toString(),
      });

      // Create items
      for (const item of items) {
        await storage.createQuoteItem({
          quoteId: quote.id,
          rfqItemId: item.rfqItemId,
          price: item.price.toString(),
          leadTime: item.leadTime,
          notes: item.notes,
        });
      }

      res.json(quote);
    } catch (error) {
      console.error("Create quote error:", error);
      res.status(500).json({ message: "Erro ao criar cotação" });
    }
  });

  app.patch("/api/quotes/:id/submit", requireAuth, async (req, res) => {
    const { id } = req.params;
    await storage.updateQuoteStatus(id, 'submitted', new Date());
    
    // Update invite status
    const quote = await storage.getQuote(id);
    if (quote) {
      const invites = await storage.getRfqInvites(quote.rfqId);
      const invite = invites.find(inv => inv.supplierOrgId === quote.supplierOrgId);
      if (invite) {
        await storage.updateInviteStatus(invite.id, 'quoted');
      }
    }

    res.json({ message: "Cotação enviada" });
  });

  // ===== PURCHASE ORDERS =====
  
  app.get("/api/orders", requireAuth, async (req, res) => {
    const user = req.user!;
    if (!user.currentOrgId) {
      return res.status(400).json({ message: "Nenhuma organização selecionada" });
    }

    // Check org type
    const org = await storage.getOrg(user.currentOrgId);
    const orders = org?.type === 'buyer' 
      ? await storage.getPurchaseOrdersByBuyer(user.currentOrgId)
      : await storage.getPurchaseOrdersBySupplier(user.currentOrgId);

    res.json(orders);
  });

  app.get("/api/orders/:id", requireAuth, async (req, res) => {
    const { id } = req.params;
    const order = await storage.getPurchaseOrder(id);
    
    if (!order) {
      return res.status(404).json({ message: "Pedido não encontrado" });
    }

    res.json(order);
  });

  app.post("/api/orders", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const { supplierOrgId, rfqId, quoteId, items, totalAmount } = req.body;

      const order = await storage.createPurchaseOrder({
        buyerOrgId: user.currentOrgId,
        supplierOrgId,
        rfqId,
        quoteId,
        items,
        totalAmount: totalAmount.toString(),
        status: 'pending',
      });

      res.json(order);
    } catch (error) {
      console.error("Create order error:", error);
      res.status(500).json({ message: "Erro ao criar pedido" });
    }
  });

  app.patch("/api/orders/:id/status", requireAuth, async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const user = req.user!;

    await storage.updatePurchaseOrderStatus(id, status, user.id);
    res.json({ message: "Status atualizado" });
  });

  // ===== ORGANIZATIONS =====
  
  app.get("/api/orgs/suppliers", requireAuth, async (req, res) => {
    // For now, return empty array - can be enhanced to search suppliers by referral code
    res.json([]);
  });

  // ===== STRIPE / BILLING =====

  // Get Stripe publishable key
  app.get("/api/stripe/config", async (req, res) => {
    try {
      const publishableKey = await getStripePublishableKey();
      res.json({ publishableKey });
    } catch (error) {
      res.status(500).json({ message: "Stripe não configurado" });
    }
  });

  // List subscription plans
  app.get("/api/stripe/products", async (req, res) => {
    try {
      const products = await stripeService.listProductsWithPrices();
      
      // Group by product
      const productsMap = new Map();
      for (const row of products as any[]) {
        if (!productsMap.has(row.product_id)) {
          productsMap.set(row.product_id, {
            id: row.product_id,
            name: row.product_name,
            description: row.product_description,
            active: row.product_active,
            metadata: row.product_metadata,
            prices: []
          });
        }
        if (row.price_id) {
          productsMap.get(row.product_id).prices.push({
            id: row.price_id,
            unit_amount: row.unit_amount,
            currency: row.currency,
            recurring: row.recurring,
            active: row.price_active,
          });
        }
      }

      res.json({ data: Array.from(productsMap.values()) });
    } catch (error) {
      console.error("List products error:", error);
      res.status(500).json({ message: "Erro ao listar planos" });
    }
  });

  // Create checkout session (for buyers only)
  app.post("/api/stripe/checkout", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (!org) {
        return res.status(404).json({ message: "Organização não encontrada" });
      }

      // Only buyers need to pay
      if (org.type !== 'buyer') {
        return res.status(400).json({ message: "Fornecedores não precisam de assinatura" });
      }

      const { priceId } = req.body;
      if (!priceId) {
        return res.status(400).json({ message: "ID do preço é obrigatório" });
      }

      // Create or get Stripe customer
      let customerId = org.stripeCustomerId;
      if (!customerId) {
        const customer = await stripeService.createCustomer(user.email, org.name, org.id);
        await storage.updateOrgStripe(org.id, customer.id, '', '');
        customerId = customer.id;
      }

      // Create checkout session
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const session = await stripeService.createCheckoutSession(
        customerId,
        priceId,
        `${baseUrl}/app/buyer/dashboard?subscription=success`,
        `${baseUrl}/app/buyer/billing?subscription=canceled`
      );

      res.json({ url: session.url });
    } catch (error) {
      console.error("Checkout error:", error);
      res.status(500).json({ message: "Erro ao criar checkout" });
    }
  });

  // Create customer portal session
  app.post("/api/stripe/portal", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (!org?.stripeCustomerId) {
        return res.status(400).json({ message: "Nenhuma assinatura ativa" });
      }

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const session = await stripeService.createCustomerPortalSession(
        org.stripeCustomerId,
        `${baseUrl}/app/buyer/billing`
      );

      res.json({ url: session.url });
    } catch (error) {
      console.error("Portal error:", error);
      res.status(500).json({ message: "Erro ao abrir portal" });
    }
  });

  // Get subscription status
  app.get("/api/stripe/subscription", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      
      // Suppliers are always "active" (free tier)
      if (org?.type === 'supplier') {
        return res.json({ 
          subscription: null, 
          status: 'active',
          plan: 'free',
          message: 'Fornecedores usam o Hub Pedidos gratuitamente'
        });
      }

      if (!org?.stripeCustomerId) {
        return res.json({ 
          subscription: null, 
          status: 'none',
          plan: null,
          message: 'Nenhuma assinatura ativa'
        });
      }

      const subscriptions = await stripeService.getCustomerSubscriptions(org.stripeCustomerId);
      const activeSubscription = (subscriptions as any[]).find(s => 
        s.status === 'active' || s.status === 'trialing'
      );

      if (activeSubscription) {
        res.json({
          subscription: activeSubscription,
          status: activeSubscription.status,
          plan: org.subscriptionPlan || 'empresarial',
        });
      } else {
        res.json({
          subscription: null,
          status: 'inactive',
          plan: null,
        });
      }
    } catch (error) {
      console.error("Subscription check error:", error);
      res.status(500).json({ message: "Erro ao verificar assinatura" });
    }
  });

  // ===== REFERRAL & COMMISSIONS =====

  // Get supplier's referral profile
  app.get("/api/referral/profile", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'supplier') {
        return res.status(403).json({ message: "Apenas fornecedores têm acesso a esta funcionalidade" });
      }

      let referral = await storage.getSupplierReferralByUser(user.id, user.currentOrgId);
      
      // Create referral if doesn't exist
      if (!referral) {
        const code = generateReferralCode(org.name);
        referral = await storage.createSupplierReferral({
          supplierOrgId: user.currentOrgId,
          userId: user.id,
          code,
          isActive: 'true',
          totalCredits: '0.00',
        });
      }

      res.json(referral);
    } catch (error) {
      console.error("Get referral profile error:", error);
      res.status(500).json({ message: "Erro ao buscar perfil de indicação" });
    }
  });

  // Update supplier's referral profile
  app.put("/api/referral/profile", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'supplier') {
        return res.status(403).json({ message: "Apenas fornecedores têm acesso" });
      }

      const referral = await storage.getSupplierReferralByUser(user.id, user.currentOrgId);
      if (!referral) {
        return res.status(404).json({ message: "Perfil de indicação não encontrado" });
      }

      const { isActive } = req.body;
      const updated = await storage.updateSupplierReferral(referral.id, { isActive });
      res.json(updated);
    } catch (error) {
      console.error("Update referral profile error:", error);
      res.status(500).json({ message: "Erro ao atualizar perfil" });
    }
  });

  // Get referred companies (registrations)
  app.get("/api/referral/registrations", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'supplier') {
        return res.status(403).json({ message: "Apenas fornecedores têm acesso" });
      }

      const referral = await storage.getSupplierReferralByUser(user.id, user.currentOrgId);
      if (!referral) {
        return res.json([]);
      }

      const registrations = await storage.getReferralRegistrationsByReferral(referral.id);
      
      // Enrich with org data
      const enriched = await Promise.all(registrations.map(async (reg) => {
        const buyerOrg = await storage.getOrg(reg.buyerOrgId);
        return {
          ...reg,
          buyerOrgName: buyerOrg?.name || 'Empresa',
          buyerOrgCnpj: buyerOrg?.cnpj || '',
        };
      }));

      res.json(enriched);
    } catch (error) {
      console.error("Get registrations error:", error);
      res.status(500).json({ message: "Erro ao buscar indicados" });
    }
  });

  // Get credits earned from referrals
  app.get("/api/referral/credits", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'supplier') {
        return res.status(403).json({ message: "Apenas fornecedores têm acesso" });
      }

      const referral = await storage.getSupplierReferralByUser(user.id, user.currentOrgId);
      if (!referral) {
        return res.json({ totalCredits: '0.00', bonusPerReferral: '199.90' });
      }

      res.json({ 
        totalCredits: referral.totalCredits || '0.00',
        bonusPerReferral: '199.90',
      });
    } catch (error) {
      console.error("Get credits error:", error);
      res.status(500).json({ message: "Erro ao buscar créditos" });
    }
  });

  // Validate referral code (public endpoint)
  app.get("/api/referral/validate/:code", async (req, res) => {
    try {
      const { code } = req.params;
      const referral = await storage.getSupplierReferralByCode(code.toUpperCase());
      
      if (!referral || referral.isActive !== 'true') {
        return res.json({ valid: false });
      }

      const org = await storage.getOrg(referral.supplierOrgId);
      res.json({ 
        valid: true, 
        supplierName: org?.name || 'Fornecedor',
      });
    } catch (error) {
      res.json({ valid: false });
    }
  });

  // ===== SUPPLIER CUSTOMERS =====
  
  // Get supplier's customers (aggregated from purchase orders)
  app.get("/api/supplier/customers", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'supplier') {
        return res.status(403).json({ message: "Apenas fornecedores têm acesso" });
      }

      const customers = await storage.getSupplierCustomers(user.currentOrgId);
      res.json(customers);
    } catch (error) {
      console.error("Get supplier customers error:", error);
      res.status(500).json({ message: "Erro ao buscar clientes" });
    }
  });

  // Get customer details and orders
  app.get("/api/supplier/customers/:customerId", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const { customerId } = req.params;
      
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'supplier') {
        return res.status(403).json({ message: "Apenas fornecedores têm acesso" });
      }

      const customerOrg = await storage.getOrg(customerId);
      if (!customerOrg) {
        return res.status(404).json({ message: "Cliente não encontrado" });
      }

      const orders = await storage.getSupplierCustomerOrders(user.currentOrgId, customerId);
      const totalValue = orders.reduce((sum, o) => sum + parseFloat(o.totalAmount), 0);

      res.json({
        customer: customerOrg,
        orders,
        totalOrders: orders.length,
        totalValue,
      });
    } catch (error) {
      console.error("Get customer detail error:", error);
      res.status(500).json({ message: "Erro ao buscar detalhes do cliente" });
    }
  });

  // ===== SUPPLIER CREDIT TRANSACTIONS =====
  
  // Get credit balance and transactions
  app.get("/api/supplier/credits", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'supplier') {
        return res.status(403).json({ message: "Apenas fornecedores têm acesso" });
      }

      const balance = await storage.getSupplierCreditBalance(user.currentOrgId);
      const transactions = await storage.getCreditTransactionsBySupplier(user.currentOrgId);

      res.json({
        ...balance,
        transactions,
      });
    } catch (error) {
      console.error("Get supplier credits error:", error);
      res.status(500).json({ message: "Erro ao buscar créditos" });
    }
  });

  // Get single credit transaction
  app.get("/api/supplier/credits/:transactionId", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const { transactionId } = req.params;
      
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'supplier') {
        return res.status(403).json({ message: "Apenas fornecedores têm acesso" });
      }

      const transaction = await storage.getCreditTransaction(transactionId);
      if (!transaction || transaction.supplierOrgId !== user.currentOrgId) {
        return res.status(404).json({ message: "Transação não encontrada" });
      }

      res.json(transaction);
    } catch (error) {
      console.error("Get credit transaction error:", error);
      res.status(500).json({ message: "Erro ao buscar transação" });
    }
  });

  // ===== STOCK MOVEMENTS =====
  
  // Get movements for buyer
  app.get("/api/movements", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const movements = await storage.getStockMovementsByOrg(user.currentOrgId);
      res.json(movements);
    } catch (error) {
      console.error("Get movements error:", error);
      res.status(500).json({ message: "Erro ao buscar movimentações" });
    }
  });

  // Create stock movement
  app.post("/api/movements", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const { productId, type, quantity, reason } = req.body;

      // Verify product belongs to org
      const product = await storage.getProduct(productId);
      if (!product || product.orgId !== user.currentOrgId) {
        return res.status(404).json({ message: "Produto não encontrado" });
      }

      const movement = await storage.createStockMovement({
        productId,
        type,
        quantity,
        notes: reason,
      });

      // Update product quantity
      const newQty = type === 'in' 
        ? (product.currentQty || 0) + quantity
        : (product.currentQty || 0) - quantity;
      await storage.updateProductQuantity(productId, newQty);

      res.json(movement);
    } catch (error) {
      console.error("Create movement error:", error);
      res.status(500).json({ message: "Erro ao criar movimentação" });
    }
  });

  // ===== ANALYTICS =====
  
  // Get buyer analytics dashboard
  app.get("/api/buyer/analytics", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'buyer') {
        return res.status(403).json({ message: "Apenas compradores têm acesso" });
      }

      const analytics = await storage.getBuyerAnalytics(user.currentOrgId);
      res.json(analytics);
    } catch (error) {
      console.error("Get analytics error:", error);
      res.status(500).json({ message: "Erro ao buscar análises" });
    }
  });

  // ===== SUPPLIERS LIST =====
  
  // Get all suppliers for buyer to invite to RFQs
  app.get("/api/suppliers", requireAuth, async (req, res) => {
    try {
      const suppliers = await storage.getAllSuppliers();
      res.json(suppliers);
    } catch (error) {
      console.error("Get suppliers error:", error);
      res.status(500).json({ message: "Erro ao buscar fornecedores" });
    }
  });

  // ===== SMART FEATURES =====
  
  // Get low stock alerts for buyer
  app.get("/api/buyer/alerts/low-stock", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'buyer') {
        return res.status(403).json({ message: "Apenas compradores têm acesso" });
      }

      const lowStockProducts = await storage.getLowStockProducts(user.currentOrgId);
      res.json(lowStockProducts);
    } catch (error) {
      console.error("Get low stock alerts error:", error);
      res.status(500).json({ message: "Erro ao buscar alertas de estoque" });
    }
  });

  // Get suggested suppliers for buyer
  app.get("/api/buyer/suggested-suppliers", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'buyer') {
        return res.status(403).json({ message: "Apenas compradores têm acesso" });
      }

      const suppliers = await storage.getSuggestedSuppliers(user.currentOrgId);
      res.json(suppliers);
    } catch (error) {
      console.error("Get suggested suppliers error:", error);
      res.status(500).json({ message: "Erro ao buscar fornecedores sugeridos" });
    }
  });

  // Get quotes comparison for an RFQ
  app.get("/api/rfqs/:rfqId/comparison", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const { rfqId } = req.params;
      
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const rfq = await storage.getRfq(rfqId);
      if (!rfq || rfq.orgId !== user.currentOrgId) {
        return res.status(404).json({ message: "Cotação não encontrada" });
      }

      const comparison = await storage.getQuotesWithScoring(rfqId);
      res.json({
        rfq,
        quotes: comparison,
        bestQuote: comparison.find(q => q.rank === 1) || null,
        totalQuotes: comparison.length,
      });
    } catch (error) {
      console.error("Get quotes comparison error:", error);
      res.status(500).json({ message: "Erro ao comparar cotações" });
    }
  });

  // ===== BUYER ORDERS =====
  
  // Get buyer's orders
  app.get("/api/buyer/orders", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'buyer') {
        return res.status(403).json({ message: "Apenas compradores têm acesso" });
      }

      const orders = await storage.getPurchaseOrdersByBuyer(user.currentOrgId);
      res.json(orders);
    } catch (error) {
      console.error("Get buyer orders error:", error);
      res.status(500).json({ message: "Erro ao buscar pedidos" });
    }
  });

  // Get single order detail
  app.get("/api/buyer/orders/:orderId", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const { orderId } = req.params;
      
      if (!user.currentOrgId) {
        return res.status(400).json({ message: "Nenhuma organização selecionada" });
      }

      const org = await storage.getOrg(user.currentOrgId);
      if (org?.type !== 'buyer') {
        return res.status(403).json({ message: "Apenas compradores têm acesso" });
      }

      const order = await storage.getPurchaseOrder(orderId);
      if (!order || order.buyerOrgId !== user.currentOrgId) {
        return res.status(404).json({ message: "Pedido não encontrado" });
      }

      const buyerOrg = await storage.getOrg(order.buyerOrgId);
      const supplierOrg = await storage.getOrg(order.supplierOrgId);

      res.json({
        order,
        buyerOrg,
        supplierOrg,
      });
    } catch (error) {
      console.error("Get order detail error:", error);
      res.status(500).json({ message: "Erro ao buscar pedido" });
    }
  });

  return httpServer;
}
