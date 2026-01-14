import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  requireAuth, 
  hashPassword, 
  requireOrgSelected, 
  requireOrgType, 
  requireBuyerWrite,
  requireSupplierWrite,
  validateAndSetOrg 
} from "./auth";
import passport from "passport";
import { z } from "zod";
import { insertUserSchema, insertOrgSchema, insertProductSchema, insertRfqSchema, insertQuoteSchema, insertPurchaseOrderSchema } from "@shared/schema";
import { stripeService } from "./stripeService";
import { getStripePublishableKey } from "./stripeClient";

// Helper: get org ID from session, returns null and sends 403 if not set
function getSessionOrgId(req: Request, res: Response): string | null {
  const orgId = req.session?.currentOrgId;
  if (!orgId) {
    res.status(403).json({ message: "Nenhuma organização selecionada" });
    return null;
  }
  return orgId;
}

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

        // Get current org and set in session
        const org = user.currentOrgId ? await storage.getOrg(user.currentOrgId) : null;
        
        if (org) {
          const result = await validateAndSetOrg(req, user.id, org.id);
          if (!result.success) {
            req.session.currentOrgId = undefined;
            req.session.currentOrgType = undefined;
            req.session.currentRole = undefined;
          }
        }

        const userResponse = {
          id: user.id,
          email: user.email,
          name: user.name,
          currentOrgId: user.currentOrgId,
          currentOrgType: req.session.currentOrgType,
          currentRole: req.session.currentRole,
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

  // Switch organization (legacy, redirects to /api/orgs/select)
  app.post("/api/auth/switch-org/:orgId", requireAuth, async (req, res) => {
    const { orgId } = req.params;
    const user = req.user!;

    const result = await validateAndSetOrg(req, user.id, orgId);
    if (!result.success) {
      return res.status(403).json({ message: result.error });
    }

    await storage.updateUserCurrentOrg(user.id, orgId);
    res.json({ org: result.org, role: result.role });
  });

  // ===== ORG SELECTION (Multi-tenant Hardening) =====
  
  // POST /api/orgs/select - Validate ownership and set org in session
  app.post("/api/orgs/select", requireAuth, async (req, res) => {
    try {
      const { orgId } = req.body;
      const user = req.user!;
      
      if (!orgId) {
        return res.status(400).json({ message: "orgId é obrigatório" });
      }

      const result = await validateAndSetOrg(req, user.id, orgId);
      if (!result.success) {
        return res.status(403).json({ message: result.error });
      }

      // Also update user.currentOrgId in database
      await storage.updateUserCurrentOrg(user.id, orgId);
      
      res.json({ 
        org: result.org, 
        role: result.role,
        message: "Organização selecionada com sucesso" 
      });
    } catch (error) {
      console.error("Org select error:", error);
      res.status(500).json({ message: "Erro ao selecionar organização" });
    }
  });

  // GET /api/orgs - Get all orgs user has access to
  app.get("/api/orgs", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const orgs = await storage.getUserOrgs(user.id);
      const roles = await storage.getUserRoles(user.id);
      
      const orgsWithRoles = orgs.map(org => ({
        ...org,
        role: roles.find(r => r.orgId === org.id)?.role
      }));
      
      res.json(orgsWithRoles);
    } catch (error) {
      console.error("Get orgs error:", error);
      res.status(500).json({ message: "Erro ao buscar organizações" });
    }
  });

  // GET /api/orgs/mine - Alias for GET /api/orgs (explicit endpoint per P0 spec)
  app.get("/api/orgs/mine", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const orgs = await storage.getUserOrgs(user.id);
      const roles = await storage.getUserRoles(user.id);
      
      const orgsWithRoles = orgs.map(org => ({
        ...org,
        role: roles.find(r => r.orgId === org.id)?.role
      }));
      
      res.json(orgsWithRoles);
    } catch (error) {
      console.error("Get orgs error:", error);
      res.status(500).json({ message: "Erro ao buscar organizações" });
    }
  });

  // ===== PRODUCTS (Buyer only) =====
  
  app.get("/api/products", requireAuth, requireOrgSelected, requireOrgType('buyer'), async (req, res) => {
    const orgId = req.currentOrg!.id;
    const products = await storage.getProductsByOrg(orgId);
    res.json(products);
  });

  app.post("/api/products", requireAuth, requireOrgSelected, requireBuyerWrite, async (req, res) => {
    try {
      const orgId = req.currentOrg!.id;

      const productData = insertProductSchema.parse({
        ...req.body,
        orgId,
      });

      // Check SKU duplication
      const skuExists = await storage.checkSkuExists(orgId, productData.sku);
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

  app.patch("/api/products/:id", requireAuth, requireOrgSelected, requireBuyerWrite, async (req, res) => {
    try {
      const orgId = req.currentOrg!.id;
      
      const { id } = req.params;

      const product = await storage.getProduct(id);
      if (!product || product.orgId !== orgId) {
        return res.status(404).json({ message: "Produto não encontrado" });
      }

      // Check SKU duplication if SKU is being changed
      if (req.body.sku && req.body.sku !== product.sku) {
        const skuExists = await storage.checkSkuExists(orgId, req.body.sku, id);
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

  app.delete("/api/products/:id", requireAuth, requireOrgSelected, requireBuyerWrite, async (req, res) => {
    const orgId = req.currentOrg!.id;
    
    const { id } = req.params;

    const product = await storage.getProduct(id);
    if (!product || product.orgId !== orgId) {
      return res.status(404).json({ message: "Produto não encontrado" });
    }

    await storage.deleteProduct(id);
    res.json({ message: "Produto deletado" });
  });

  // ===== RFQs (Buyer: full access; Supplier: read via invites only) =====
  
  app.get("/api/rfqs", requireAuth, requireOrgSelected, requireOrgType('buyer'), async (req, res) => {
    const orgId = req.currentOrg!.id;
    const rfqs = await storage.getRfqsByOrg(orgId);
    res.json(rfqs);
  });

  app.get("/api/rfqs/:id", requireAuth, requireOrgSelected, async (req, res) => {
    const orgId = req.currentOrg?.id;
    const orgType = req.currentOrg?.type;
    if (!orgId) return res.status(403).json({ message: "Organização não selecionada" });
    
    const { id } = req.params;
    
    let rfq;
    let myInviteStatus: string | undefined;
    
    if (orgType === 'buyer') {
      // Buyer: filter at SQL level
      rfq = await storage.getRfqByIdForBuyer(id, orgId);
      if (!rfq) {
        return res.status(404).json({ message: "RFQ não encontrada" });
      }
    } else {
      // Supplier: check valid invite first, then get RFQ
      const invite = await storage.getValidSupplierInvite(id, orgId);
      if (!invite) {
        return res.status(404).json({ message: "RFQ não encontrada" });
      }
      myInviteStatus = invite.status;
      rfq = await storage.getRfq(id);
      if (!rfq) {
        return res.status(404).json({ message: "RFQ não encontrada" });
      }
    }

    // Get items
    const items = await storage.getRfqItems(id);
    
    // CORREÇÃO P0: Supplier NÃO deve ver lista de invites (vazaria concorrentes)
    if (orgType === 'supplier') {
      return res.json({ ...rfq, items, myInviteStatus });
    }

    // Buyer: retorna invites com nomes dos suppliers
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

  app.post("/api/rfqs", requireAuth, requireOrgSelected, requireBuyerWrite, async (req, res) => {
    try {
      const orgId = req.currentOrg!.id;

      const { title, dueDate, items, supplierIds } = req.body;

      // Create RFQ
      const rfq = await storage.createRfq({
        orgId,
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

  app.patch("/api/rfqs/:id/status", requireAuth, requireOrgSelected, requireBuyerWrite, async (req, res) => {
    const orgId = req.currentOrg!.id;
    
    const { id } = req.params;
    const { status } = req.body;

    // Verify ownership at SQL level
    const rfq = await storage.getRfqByIdForBuyer(id, orgId);
    if (!rfq) {
      return res.status(404).json({ message: "RFQ não encontrada" });
    }

    await storage.updateRfqStatus(id, status);
    res.json({ message: "Status atualizado" });
  });

  // ===== QUICK RFQ: Colar lista e criar RFQ automática =====
  
  app.post("/api/rfqs/quick", requireAuth, requireOrgSelected, requireBuyerWrite, async (req, res) => {
    try {
      const orgId = req.currentOrg!.id;
      const { title, rawText, dueDate, invitedSupplierOrgIds } = req.body;

      if (!rawText || typeof rawText !== 'string' || rawText.trim().length === 0) {
        return res.status(400).json({ message: "rawText é obrigatório" });
      }

      // Parser determinístico (sem LLM)
      const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      const warnings: string[] = [];
      const parsedItems: { name: string; quantity: number; unit: string; notes?: string }[] = [];

      const unitPatterns = /^(kg|g|un|unidade|unidades|pct|cx|caixa|caixas|fardo|fardos|litro|litros|l|ml)\b/i;
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Tentar extrair quantidade (primeiro número da linha)
        const qtyMatch = line.match(/^(\d+(?:[.,]\d+)?)\s*/);
        let quantity = 1;
        let rest = line;
        
        if (qtyMatch) {
          quantity = parseFloat(qtyMatch[1].replace(',', '.')) || 1;
          rest = line.substring(qtyMatch[0].length).trim();
        }
        
        // Tentar extrair unidade
        let unit = 'un';
        const unitMatch = rest.match(unitPatterns);
        if (unitMatch) {
          unit = unitMatch[1].toLowerCase();
          rest = rest.substring(unitMatch[0].length).trim();
        }
        
        // Nome é o resto
        const name = rest.trim();
        
        if (!name || name.length < 2) {
          warnings.push(`Linha ${i + 1}: "${line}" - nome inválido, ignorada`);
          continue;
        }
        
        parsedItems.push({ name, quantity, unit });
      }

      if (parsedItems.length === 0) {
        return res.status(400).json({ 
          message: "Nenhum item válido encontrado", 
          warnings 
        });
      }

      // Criar em transação: RFQ + produtos temporários + items + invites
      const rfq = await storage.createRfq({
        orgId,
        title: title || `Cotação Rápida ${new Date().toLocaleDateString('pt-BR')}`,
        dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 dias default
        status: 'draft',
      });

      let createdCount = 0;
      for (const item of parsedItems) {
        // Criar produto temporário
        const product = await storage.createProduct({
          orgId,
          name: item.name,
          sku: `QUICK-${Date.now()}-${createdCount}`,
          unit: item.unit,
          minQty: 0,
          currentQty: 0,
        });

        // Criar rfq_item
        await storage.createRfqItem({
          rfqId: rfq.id,
          productId: product.id,
          quantity: item.quantity,
          unit: item.unit,
          notes: item.notes,
        });
        createdCount++;
      }

      // Criar invites se fornecido
      if (invitedSupplierOrgIds && Array.isArray(invitedSupplierOrgIds)) {
        for (const supplierId of invitedSupplierOrgIds) {
          await storage.createRfqInvite({
            rfqId: rfq.id,
            supplierOrgId: supplierId,
            status: 'pending',
          });
        }
      }

      res.json({ 
        rfqId: rfq.id, 
        createdCount, 
        warnings,
        parsedItems // para preview no frontend
      });
    } catch (error) {
      console.error("Quick RFQ error:", error);
      res.status(500).json({ message: "Erro ao criar RFQ rápida" });
    }
  });

  // ===== INVITE: Convidar fornecedores para RFQ existente =====
  
  app.post("/api/rfqs/:id/invite", requireAuth, requireOrgSelected, requireBuyerWrite, async (req, res) => {
    try {
      const orgId = req.currentOrg!.id;
      const { id } = req.params;
      const { supplierOrgIds } = req.body;

      // Verificar ownership
      const rfq = await storage.getRfqByIdForBuyer(id, orgId);
      if (!rfq) {
        return res.status(404).json({ message: "RFQ não encontrada" });
      }

      if (!supplierOrgIds || !Array.isArray(supplierOrgIds) || supplierOrgIds.length === 0) {
        return res.status(400).json({ message: "supplierOrgIds é obrigatório" });
      }

      // Buscar invites existentes para ignorar duplicados
      const existingInvites = await storage.getRfqInvites(id);
      const existingSupplierIds = new Set(existingInvites.map(inv => inv.supplierOrgId));

      let invitedCount = 0;
      for (const supplierId of supplierOrgIds) {
        if (!existingSupplierIds.has(supplierId)) {
          await storage.createRfqInvite({
            rfqId: id,
            supplierOrgId: supplierId,
            status: 'pending',
          });
          invitedCount++;
        }
      }

      res.json({ 
        message: `${invitedCount} fornecedor(es) convidado(s)`,
        invitedCount,
        skippedCount: supplierOrgIds.length - invitedCount
      });
    } catch (error) {
      console.error("Invite error:", error);
      res.status(500).json({ message: "Erro ao convidar fornecedores" });
    }
  });

  // ===== ANALYSIS: Comparativo automático de cotações =====
  
  app.get("/api/rfqs/:id/analysis", requireAuth, requireOrgSelected, async (req, res) => {
    try {
      const orgId = req.currentOrg!.id;
      const orgType = req.currentOrg!.type;
      const { id } = req.params;

      // Verificar acesso
      if (orgType === 'buyer') {
        const rfq = await storage.getRfqByIdForBuyer(id, orgId);
        if (!rfq) {
          return res.status(404).json({ message: "RFQ não encontrada" });
        }
      } else {
        // Supplier: apenas se convidado
        const invite = await storage.getValidSupplierInvite(id, orgId);
        if (!invite) {
          return res.status(404).json({ message: "RFQ não encontrada" });
        }
      }

      // Buscar dados
      const rfq = await storage.getRfq(id);
      const rfqItems = await storage.getRfqItems(id);
      const allQuotes = await storage.getQuotesByRfq(id);
      const submittedQuotes = allQuotes.filter(q => q.status === 'submitted');

      // Mapear quote items por rfqItemId e supplierOrgId
      const quoteItemsMap: Map<string, Map<string, { price: number; supplierOrgId: string; supplierName: string }>> = new Map();
      
      for (const quote of submittedQuotes) {
        const supplier = await storage.getOrg(quote.supplierOrgId);
        const supplierName = supplier?.name || 'Fornecedor';
        const quoteItems = await storage.getQuoteItems(quote.id);
        
        for (const qi of quoteItems) {
          if (!quoteItemsMap.has(qi.rfqItemId)) {
            quoteItemsMap.set(qi.rfqItemId, new Map());
          }
          quoteItemsMap.get(qi.rfqItemId)!.set(quote.supplierOrgId, {
            price: parseFloat(qi.price),
            supplierOrgId: quote.supplierOrgId,
            supplierName
          });
        }
      }

      // Análise por item
      const itemsAnalysis = await Promise.all(rfqItems.map(async (item) => {
        const product = await storage.getProduct(item.productId);
        const quotesForItem = quoteItemsMap.get(item.id) || new Map();
        
        const allQuotesData = Array.from(quotesForItem.values()).map(q => ({
          supplierOrgId: q.supplierOrgId,
          supplierName: q.supplierName,
          unitPrice: q.price,
          totalForItem: q.price * item.quantity
        }));
        
        // Ordenar por preço
        allQuotesData.sort((a, b) => a.unitPrice - b.unitPrice);
        
        const best = allQuotesData.length > 0 ? allQuotesData[0] : null;
        
        return {
          rfqItemId: item.id,
          name: product?.name || 'Item',
          quantity: item.quantity,
          unit: item.unit,
          best,
          allQuotes: allQuotesData,
          quotedCount: allQuotesData.length
        };
      }));

      // Sugestão de pedidos por fornecedor (agrupar por best supplier)
      const ordersBySupplier: Map<string, { 
        supplierOrgId: string; 
        supplierName: string; 
        totalAmount: number; 
        lines: any[] 
      }> = new Map();

      for (const item of itemsAnalysis) {
        if (item.best) {
          if (!ordersBySupplier.has(item.best.supplierOrgId)) {
            ordersBySupplier.set(item.best.supplierOrgId, {
              supplierOrgId: item.best.supplierOrgId,
              supplierName: item.best.supplierName,
              totalAmount: 0,
              lines: []
            });
          }
          const order = ordersBySupplier.get(item.best.supplierOrgId)!;
          order.totalAmount += item.best.totalForItem;
          order.lines.push({
            rfqItemId: item.rfqItemId,
            name: item.name,
            quantity: item.quantity,
            unit: item.unit,
            unitPrice: item.best.unitPrice,
            totalForItem: item.best.totalForItem
          });
        }
      }

      const suggestedOrders = Array.from(ordersBySupplier.values());
      const grandTotalBest = suggestedOrders.reduce((sum, o) => sum + o.totalAmount, 0);
      const itemsQuoted = itemsAnalysis.filter(i => i.quotedCount > 0).length;

      res.json({
        rfqId: id,
        items: itemsAnalysis,
        suggestedOrders,
        summary: {
          suppliersResponded: submittedQuotes.length,
          itemsQuotedPercent: rfqItems.length > 0 ? Math.round((itemsQuoted / rfqItems.length) * 100) : 0,
          grandTotalBest: grandTotalBest.toFixed(2)
        }
      });
    } catch (error) {
      console.error("Analysis error:", error);
      res.status(500).json({ message: "Erro ao gerar análise" });
    }
  });

  // ===== GENERATE ORDERS: Gerar pedidos por fornecedor =====
  
  app.post("/api/rfqs/:id/generate-orders", requireAuth, requireOrgSelected, requireBuyerWrite, async (req, res) => {
    try {
      const orgId = req.currentOrg!.id;
      const { id } = req.params;

      // Verificar ownership
      const rfq = await storage.getRfqByIdForBuyer(id, orgId);
      if (!rfq) {
        return res.status(404).json({ message: "RFQ não encontrada" });
      }

      // Buscar análise
      const rfqItems = await storage.getRfqItems(id);
      const allQuotes = await storage.getQuotesByRfq(id);
      const submittedQuotes = allQuotes.filter(q => q.status === 'submitted');

      if (submittedQuotes.length === 0) {
        return res.status(400).json({ message: "Nenhuma cotação recebida para gerar pedidos" });
      }

      // Calcular melhores preços por item
      const quoteItemsMap: Map<string, { price: number; supplierOrgId: string; quoteId: string }[]> = new Map();
      
      for (const quote of submittedQuotes) {
        const quoteItems = await storage.getQuoteItems(quote.id);
        for (const qi of quoteItems) {
          if (!quoteItemsMap.has(qi.rfqItemId)) {
            quoteItemsMap.set(qi.rfqItemId, []);
          }
          quoteItemsMap.get(qi.rfqItemId)!.push({
            price: parseFloat(qi.price),
            supplierOrgId: quote.supplierOrgId,
            quoteId: quote.id
          });
        }
      }

      // Agrupar por melhor fornecedor
      const ordersBySupplier: Map<string, { 
        supplierOrgId: string; 
        quoteId: string;
        items: any[]; 
        totalAmount: number 
      }> = new Map();

      for (const item of rfqItems) {
        const quotes = quoteItemsMap.get(item.id) || [];
        if (quotes.length === 0) continue;
        
        // Ordenar por preço
        quotes.sort((a, b) => a.price - b.price);
        const best = quotes[0];
        
        if (!ordersBySupplier.has(best.supplierOrgId)) {
          ordersBySupplier.set(best.supplierOrgId, {
            supplierOrgId: best.supplierOrgId,
            quoteId: best.quoteId,
            items: [],
            totalAmount: 0
          });
        }
        
        const order = ordersBySupplier.get(best.supplierOrgId)!;
        const product = await storage.getProduct(item.productId);
        const lineTotal = best.price * item.quantity;
        
        order.items.push({
          productId: item.productId,
          productName: product?.name || 'Item',
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: best.price,
          total: lineTotal
        });
        order.totalAmount += lineTotal;
      }

      // Criar purchase orders
      const createdOrders: any[] = [];
      for (const [supplierId, orderData] of Array.from(ordersBySupplier.entries())) {
        const purchaseOrder = await storage.createPurchaseOrder({
          buyerOrgId: orgId,
          supplierOrgId: supplierId,
          rfqId: id,
          quoteId: orderData.quoteId,
          items: orderData.items,
          totalAmount: orderData.totalAmount.toFixed(2),
          status: 'draft',
        });
        createdOrders.push({
          orderId: purchaseOrder.id,
          supplierOrgId: supplierId,
          totalAmount: orderData.totalAmount.toFixed(2),
          itemsCount: orderData.items.length
        });
      }

      // Atualizar status da RFQ
      await storage.updateRfqStatus(id, 'closed');

      res.json({
        message: `${createdOrders.length} pedido(s) gerado(s)`,
        orders: createdOrders
      });
    } catch (error) {
      console.error("Generate orders error:", error);
      res.status(500).json({ message: "Erro ao gerar pedidos" });
    }
  });

  // ===== SEND ORDER: Marcar pedido como enviado + gerar texto =====
  
  app.post("/api/orders/:id/send", requireAuth, requireOrgSelected, requireBuyerWrite, async (req, res) => {
    try {
      const orgId = req.currentOrg!.id;
      const { id } = req.params;

      // Verificar ownership
      const order = await storage.getPurchaseOrderByIdForBuyer(id, orgId);
      if (!order) {
        return res.status(404).json({ message: "Pedido não encontrado" });
      }

      // Atualizar status
      await storage.updatePurchaseOrderStatus(id, 'sent', req.user!.id);

      // Gerar texto para copiar
      const supplier = await storage.getOrg(order.supplierOrgId);
      const items = order.items as any[];
      
      let text = `*PEDIDO #${order.id.substring(0, 8).toUpperCase()}*\n`;
      text += `Data: ${new Date().toLocaleDateString('pt-BR')}\n\n`;
      text += `*Itens:*\n`;
      
      for (const item of items) {
        text += `• ${item.productName || 'Item'} - ${item.quantity} ${item.unit || 'un'} x R$ ${item.unitPrice?.toFixed(2) || '0.00'} = R$ ${item.total?.toFixed(2) || '0.00'}\n`;
      }
      
      text += `\n*Total: R$ ${parseFloat(order.totalAmount).toFixed(2)}*`;

      res.json({
        message: "Pedido enviado",
        orderId: order.id,
        supplierName: supplier?.name || 'Fornecedor',
        copyText: text
      });
    } catch (error) {
      console.error("Send order error:", error);
      res.status(500).json({ message: "Erro ao enviar pedido" });
    }
  });

  // ===== SUPPLIER RFQs (RFQs where supplier was invited) =====
  
  app.get("/api/supplier/rfqs", requireAuth, requireOrgSelected, requireOrgType('supplier'), async (req, res) => {
    try {
      const orgId = req.currentOrg!.id;

      // Get all active invites for this supplier (exclude cancelled/revoked)
      const allInvites = await storage.getSupplierInvites(orgId);
      const validStatuses = ['pending', 'viewed', 'quoted'];
      const invites = allInvites.filter(inv => validStatuses.includes(inv.status));
      
      // Get RFQ details for each invite
      const rfqsWithDetails = await Promise.all(
        invites.map(async (invite) => {
          const rfq = await storage.getRfq(invite.rfqId);
          if (!rfq) return null;
          
          const items = await storage.getRfqItems(invite.rfqId);
          const buyerOrg = await storage.getOrg(rfq.orgId);
          
          // Check if supplier already submitted a quote
          const quotes = await storage.getQuotesByRfq(invite.rfqId);
          const myQuote = quotes.find(q => q.supplierOrgId === orgId);
          
          return {
            ...rfq,
            items,
            buyerOrg: buyerOrg ? { id: buyerOrg.id, name: buyerOrg.name } : null,
            invite: {
              id: invite.id,
              status: invite.status,
              sentAt: invite.sentAt,
              viewedAt: invite.viewedAt,
            },
            hasQuoted: !!myQuote,
            myQuoteId: myQuote?.id || null,
            myQuoteStatus: myQuote?.status || null,
          };
        })
      );

      // Filter out nulls and return
      res.json(rfqsWithDetails.filter(Boolean));
    } catch (error) {
      console.error("Get supplier RFQs error:", error);
      res.status(500).json({ message: "Erro ao buscar RFQs" });
    }
  });

  // GET /api/supplier/rfqs/:rfqId - Detalhe de uma RFQ para fornecedor
  app.get("/api/supplier/rfqs/:rfqId", requireAuth, requireOrgSelected, requireOrgType('supplier'), async (req, res) => {
    try {
      const orgId = req.currentOrg!.id;
      const { rfqId } = req.params;

      // Verificar se o fornecedor tem convite válido
      const invite = await storage.getValidSupplierInvite(rfqId, orgId);
      if (!invite) {
        return res.status(404).json({ message: "RFQ não encontrada ou você não tem acesso" });
      }

      const rfq = await storage.getRfq(rfqId);
      if (!rfq) {
        return res.status(404).json({ message: "RFQ não encontrada" });
      }

      const items = await storage.getRfqItems(rfqId);
      const buyerOrg = await storage.getOrg(rfq.orgId);

      // Buscar cotação existente do fornecedor
      const quotes = await storage.getQuotesByRfq(rfqId);
      const existingQuote = quotes.find(q => q.supplierOrgId === orgId);

      // Enriquecer items com nome do produto
      const enrichedItems = await Promise.all(items.map(async (item) => {
        const product = item.productId ? await storage.getProduct(item.productId) : null;
        return {
          ...item,
          productName: product?.name || item.description || 'Produto',
        };
      }));

      // Marcar convite como visualizado se ainda pendente
      if (invite.status === 'pending') {
        await storage.updateRfqInvite(invite.id, { status: 'viewed', viewedAt: new Date() });
      }

      res.json({
        rfq,
        items: enrichedItems,
        buyerOrg: buyerOrg ? { id: buyerOrg.id, name: buyerOrg.name } : null,
        existingQuote,
        invite,
      });
    } catch (error) {
      console.error("Get supplier RFQ detail error:", error);
      res.status(500).json({ message: "Erro ao buscar RFQ" });
    }
  });

  // POST /api/supplier/rfqs/:rfqId/quote - Enviar cotação
  app.post("/api/supplier/rfqs/:rfqId/quote", requireAuth, requireOrgSelected, requireOrgType('supplier'), async (req, res) => {
    try {
      const orgId = req.currentOrg!.id;
      const { rfqId } = req.params;
      const { items } = req.body;

      // Verificar convite válido
      const invite = await storage.getValidSupplierInvite(rfqId, orgId);
      if (!invite) {
        return res.status(404).json({ message: "RFQ não encontrada ou você não tem acesso" });
      }

      // Verificar se já existe cotação
      const existingQuotes = await storage.getQuotesByRfq(rfqId);
      if (existingQuotes.some(q => q.supplierOrgId === orgId)) {
        return res.status(400).json({ message: "Você já enviou uma cotação para esta RFQ" });
      }

      // Buscar itens da RFQ para calcular totais
      const rfqItems = await storage.getRfqItems(rfqId);

      // Calcular total
      let totalAmount = 0;
      for (const item of items) {
        const rfqItem = rfqItems.find(ri => ri.id === item.rfqItemId);
        if (rfqItem) {
          totalAmount += item.price * rfqItem.quantity;
        }
      }

      // Criar cotação
      const quote = await storage.createQuote({
        rfqId,
        supplierOrgId: orgId,
        totalAmount: totalAmount.toFixed(2),
        status: 'submitted',
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 dias
        paymentTerms: 'À combinar',
        deliveryTerms: items[0]?.leadTime || '7 dias',
        notes: '',
      });

      // Criar itens da cotação
      for (const item of items) {
        const rfqItem = rfqItems.find(ri => ri.id === item.rfqItemId);
        if (rfqItem) {
          await storage.createQuoteItem({
            quoteId: quote.id,
            rfqItemId: item.rfqItemId,
            unitPrice: item.price.toFixed(2),
            quantity: rfqItem.quantity,
            leadTime: item.leadTime || '7 dias',
            notes: item.notes || '',
          });
        }
      }

      // Atualizar status do convite
      await storage.updateRfqInvite(invite.id, { status: 'quoted' });

      res.json({ message: "Cotação enviada com sucesso", quoteId: quote.id });
    } catch (error) {
      console.error("Submit supplier quote error:", error);
      res.status(500).json({ message: "Erro ao enviar cotação" });
    }
  });

  // ===== QUOTES (Supplier creates; Buyer reads for their RFQs) =====
  
  app.get("/api/quotes/rfq/:rfqId", requireAuth, requireOrgSelected, async (req, res) => {
    const orgId = req.currentOrg?.id;
    const orgType = req.currentOrg?.type;
    if (!orgId) return res.status(403).json({ message: "Organização não selecionada" });
    
    const { rfqId } = req.params;
    
    // Verify access at SQL level
    if (orgType === 'buyer') {
      // Buyer: RFQ must belong to their org
      const rfq = await storage.getRfqByIdForBuyer(rfqId, orgId);
      if (!rfq) {
        return res.status(404).json({ message: "RFQ não encontrada" });
      }
    } else {
      // Supplier: must have valid invite
      const invite = await storage.getValidSupplierInvite(rfqId, orgId);
      if (!invite) {
        return res.status(404).json({ message: "RFQ não encontrada" });
      }
    }
    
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

  app.post("/api/quotes", requireAuth, requireOrgSelected, requireSupplierWrite, async (req, res) => {
    try {
      const orgId = req.currentOrg?.id;
      if (!orgId) return res.status(403).json({ message: "Organização não selecionada" });

      const { rfqId, items, paymentTerms, freightCost } = req.body;

      // Validação de items (array não-vazio)
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: "Items não pode ser vazio" });
      }
      
      // AJUSTE: Aceitar price como string ou number, converter e validar
      const parsedItems: Array<{ rfqItemId: string; price: number; quantity?: number; leadTime?: string; notes?: string }> = [];
      for (const item of items) {
        if (!item.rfqItemId) {
          return res.status(400).json({ message: "Cada item precisa ter rfqItemId" });
        }
        const priceNum = Number(item.price);
        if (!Number.isFinite(priceNum) || priceNum <= 0) {
          return res.status(400).json({ message: "Cada item precisa ter price numérico > 0" });
        }
        parsedItems.push({
          rfqItemId: item.rfqItemId,
          price: priceNum,
          quantity: item.quantity,
          leadTime: item.leadTime,
          notes: item.notes,
        });
      }

      // Verify supplier has active invite at SQL level
      const invite = await storage.getValidSupplierInvite(rfqId, orgId);
      if (!invite) {
        return res.status(404).json({ message: "RFQ não encontrada" });
      }

      // AJUSTE: Validar que cada rfqItemId pertence à RFQ (evita FK violation 500)
      const rfqItems = await storage.getRfqItems(rfqId);
      const validRfqItemIds = new Set(rfqItems.map(i => i.id));
      for (const item of parsedItems) {
        if (!validRfqItemIds.has(item.rfqItemId)) {
          return res.status(400).json({ message: "Item inválido para esta RFQ" });
        }
      }

      // Calculate total
      const totalAmount = parsedItems.reduce((sum, item) => {
        return sum + (item.price * (item.quantity || 1));
      }, 0) + (freightCost || 0);

      // Criar quote + items em transação
      const quote = await storage.createQuoteWithItems({
        rfqId,
        supplierOrgId: orgId,
        status: 'draft',
        totalAmount: totalAmount.toString(),
        paymentTerms,
        freightCost: freightCost?.toString(),
      }, parsedItems);

      res.json(quote);
    } catch (error) {
      console.error("Create quote error:", error);
      res.status(500).json({ message: "Erro ao criar cotação" });
    }
  });

  app.patch("/api/quotes/:id/submit", requireAuth, requireOrgSelected, requireSupplierWrite, async (req, res) => {
    const orgId = req.currentOrg!.id;
    
    const { id } = req.params;
    
    // Verify ownership at SQL level
    const quote = await storage.getQuote(id);
    if (!quote || quote.supplierOrgId !== orgId) {
      return res.status(403).json({ message: "Acesso negado. Esta cotação não pertence à sua organização." });
    }
    
    await storage.updateQuoteStatus(id, 'submitted', new Date());
    
    // Update invite status
    const invites = await storage.getRfqInvites(quote.rfqId);
    const invite = invites.find(inv => inv.supplierOrgId === quote.supplierOrgId);
    if (invite) {
      await storage.updateInviteStatus(invite.id, 'quoted');
    }

    res.json({ message: "Cotação enviada" });
  });

  // ===== PURCHASE ORDERS (Buyer creates; both can view/update their own) =====
  
  app.get("/api/orders", requireAuth, requireOrgSelected, async (req, res) => {
    const orgId = req.currentOrg?.id;
    const orgType = req.currentOrg?.type;
    if (!orgId) return res.status(403).json({ message: "Organização não selecionada" });

    // Use validated org from requireOrgSelected - storage methods filter by orgId at SQL level
    const orders = orgType === 'buyer' 
      ? await storage.getPurchaseOrdersByBuyer(orgId)
      : await storage.getPurchaseOrdersBySupplier(orgId);

    res.json(orders);
  });

  app.get("/api/orders/:id", requireAuth, requireOrgSelected, async (req, res) => {
    const orgId = req.currentOrg?.id;
    const orgType = req.currentOrg?.type;
    if (!orgId) return res.status(403).json({ message: "Organização não selecionada" });
    
    const { id } = req.params;
    
    // Filter by org at SQL level - returns 404 if not found OR not owned
    const order = orgType === 'buyer'
      ? await storage.getPurchaseOrderByIdForBuyer(id, orgId)
      : await storage.getPurchaseOrderByIdForSupplier(id, orgId);
    
    if (!order) {
      return res.status(404).json({ message: "Pedido não encontrado" });
    }

    res.json(order);
  });

  app.post("/api/orders", requireAuth, requireOrgSelected, requireBuyerWrite, async (req, res) => {
    try {
      const orgId = req.currentOrg!.id;

      const { supplierOrgId, rfqId, quoteId, items, totalAmount } = req.body;

      const order = await storage.createPurchaseOrder({
        buyerOrgId: orgId,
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

  app.patch("/api/orders/:id/status", requireAuth, requireOrgSelected, async (req, res) => {
    const orgId = req.currentOrg!.id;
    const orgType = req.currentOrg!.type;
    
    const { id } = req.params;
    const { status } = req.body;
    const user = req.user!;

    // Verify access at SQL level
    const order = orgType === 'buyer'
      ? await storage.getPurchaseOrderByIdForBuyer(id, orgId)
      : await storage.getPurchaseOrderByIdForSupplier(id, orgId);
    
    if (!order) {
      return res.status(404).json({ message: "Pedido não encontrado" });
    }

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

  // ===== REFERRAL & COMMISSIONS (Supplier only) =====

  // Get supplier's referral profile
  app.get("/api/referral/profile", requireAuth, requireOrgSelected, requireOrgType('supplier'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;
      const user = req.user!;

      const org = await storage.getOrg(orgId);
      if (!org) {
        return res.status(404).json({ message: "Organização não encontrada" });
      }

      let referral = await storage.getSupplierReferralByUser(user.id, orgId);
      
      // Create referral if doesn't exist
      if (!referral) {
        const code = generateReferralCode(org.name);
        referral = await storage.createSupplierReferral({
          supplierOrgId: orgId,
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
  app.put("/api/referral/profile", requireAuth, requireOrgSelected, requireSupplierWrite, async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;
      const user = req.user!;

      const referral = await storage.getSupplierReferralByUser(user.id, orgId);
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
  app.get("/api/referral/registrations", requireAuth, requireOrgSelected, requireOrgType('supplier'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;
      const user = req.user!;

      const referral = await storage.getSupplierReferralByUser(user.id, orgId);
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
  app.get("/api/referral/credits", requireAuth, requireOrgSelected, requireOrgType('supplier'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;
      const user = req.user!;

      const referral = await storage.getSupplierReferralByUser(user.id, orgId);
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
  app.get("/api/supplier/customers", requireAuth, requireOrgSelected, requireOrgType('supplier'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;

      const customers = await storage.getSupplierCustomers(orgId);
      res.json(customers);
    } catch (error) {
      console.error("Get supplier customers error:", error);
      res.status(500).json({ message: "Erro ao buscar clientes" });
    }
  });

  // Get customer details and orders
  app.get("/api/supplier/customers/:customerId", requireAuth, requireOrgSelected, requireOrgType('supplier'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;
      
      const { customerId } = req.params;

      const customerOrg = await storage.getOrg(customerId);
      if (!customerOrg) {
        return res.status(404).json({ message: "Cliente não encontrado" });
      }

      const orders = await storage.getSupplierCustomerOrders(orgId, customerId);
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
  app.get("/api/supplier/credits", requireAuth, requireOrgSelected, requireOrgType('supplier'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;

      const balance = await storage.getSupplierCreditBalance(orgId);
      const transactions = await storage.getCreditTransactionsBySupplier(orgId);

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
  app.get("/api/supplier/credits/:transactionId", requireAuth, requireOrgSelected, requireOrgType('supplier'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;
      
      const { transactionId } = req.params;

      const transaction = await storage.getCreditTransaction(transactionId);
      if (!transaction || transaction.supplierOrgId !== orgId) {
        return res.status(404).json({ message: "Transação não encontrada" });
      }

      res.json(transaction);
    } catch (error) {
      console.error("Get credit transaction error:", error);
      res.status(500).json({ message: "Erro ao buscar transação" });
    }
  });

  // ===== STOCK MOVEMENTS (Buyer only) =====
  
  // Get movements for buyer
  app.get("/api/movements", requireAuth, requireOrgSelected, requireOrgType('buyer'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;

      const movements = await storage.getStockMovementsByOrg(orgId);
      res.json(movements);
    } catch (error) {
      console.error("Get movements error:", error);
      res.status(500).json({ message: "Erro ao buscar movimentações" });
    }
  });

  // Create stock movement
  app.post("/api/movements", requireAuth, requireOrgSelected, requireBuyerWrite, async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;

      const { productId, type, quantity, reason } = req.body;

      // Verify product belongs to org
      const product = await storage.getProduct(productId);
      if (!product || product.orgId !== orgId) {
        return res.status(404).json({ message: "Produto não encontrado" });
      }

      const movement = await storage.createStockMovement({
        productId,
        orgId,
        type,
        quantity,
        date: new Date(),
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

  // ===== ANALYTICS (Buyer only) =====
  
  // Get buyer analytics dashboard
  app.get("/api/buyer/analytics", requireAuth, requireOrgSelected, requireOrgType('buyer'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;

      const analytics = await storage.getBuyerAnalytics(orgId);
      res.json(analytics);
    } catch (error) {
      console.error("Get analytics error:", error);
      res.status(500).json({ message: "Erro ao buscar análises" });
    }
  });

  // ===== SUPPLIERS LIST (Buyer only) =====
  
  // Get all suppliers for buyer to invite to RFQs
  app.get("/api/suppliers", requireAuth, requireOrgSelected, requireOrgType('buyer'), async (req, res) => {
    try {
      const suppliers = await storage.getAllSuppliers();
      res.json(suppliers);
    } catch (error) {
      console.error("Get suppliers error:", error);
      res.status(500).json({ message: "Erro ao buscar fornecedores" });
    }
  });

  // ===== SMART FEATURES (Buyer only) =====
  
  // Get low stock alerts for buyer
  app.get("/api/buyer/alerts/low-stock", requireAuth, requireOrgSelected, requireOrgType('buyer'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;

      const lowStockProducts = await storage.getLowStockProducts(orgId);
      res.json(lowStockProducts);
    } catch (error) {
      console.error("Get low stock alerts error:", error);
      res.status(500).json({ message: "Erro ao buscar alertas de estoque" });
    }
  });

  // Get suggested suppliers for buyer
  app.get("/api/buyer/suggested-suppliers", requireAuth, requireOrgSelected, requireOrgType('buyer'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;

      const suppliers = await storage.getSuggestedSuppliers(orgId);
      res.json(suppliers);
    } catch (error) {
      console.error("Get suggested suppliers error:", error);
      res.status(500).json({ message: "Erro ao buscar fornecedores sugeridos" });
    }
  });

  // Get quotes comparison for an RFQ (Buyer only)
  app.get("/api/rfqs/:rfqId/comparison", requireAuth, requireOrgSelected, requireOrgType('buyer'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;
      
      const { rfqId } = req.params;

      const rfq = await storage.getRfq(rfqId);
      if (!rfq || rfq.orgId !== orgId) {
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

  // ===== BUYER ORDERS (Buyer only) =====
  
  // Get buyer's orders
  app.get("/api/buyer/orders", requireAuth, requireOrgSelected, requireOrgType('buyer'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;

      const orders = await storage.getPurchaseOrdersByBuyer(orgId);
      res.json(orders);
    } catch (error) {
      console.error("Get buyer orders error:", error);
      res.status(500).json({ message: "Erro ao buscar pedidos" });
    }
  });

  // Get single order detail
  app.get("/api/buyer/orders/:orderId", requireAuth, requireOrgSelected, requireOrgType('buyer'), async (req, res) => {
    try {
      const orgId = getSessionOrgId(req, res);
      if (!orgId) return;
      
      const { orderId } = req.params;

      const order = await storage.getPurchaseOrder(orderId);
      if (!order || order.buyerOrgId !== orgId) {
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
