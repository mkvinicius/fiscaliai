import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { requireAuth, hashPassword } from "./auth";
import passport from "passport";
import { z } from "zod";
import { parseNfeXml } from "./xml-parser";
import { parseSpreadsheet } from "./file-parser";
import { auditNcmBatchWithAI, analyzeRegimeWithAI, analyzeCsvDataWithAI } from "./ai-service";
import multer from "multer";
import { getUncachableStripeClient, getStripePublishableKey } from "./stripeClient";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      name: string;
      plan: string;
      password: string;
      createdAt: Date;
    }
  }
}

function simulateRegime(data: {
  annualRevenue: number;
  annualPayroll: number;
  annualExpenses: number;
  sector: string;
  currentRegime: string;
}) {
  const { annualRevenue, annualPayroll, annualExpenses, sector } = data;
  const profit = annualRevenue - annualExpenses;
  const profitMargin = profit / annualRevenue;

  let simplesRate: number;
  if (annualRevenue <= 180000) simplesRate = 6.0;
  else if (annualRevenue <= 360000) simplesRate = 11.2;
  else if (annualRevenue <= 720000) simplesRate = 13.5;
  else if (annualRevenue <= 1800000) simplesRate = 16.0;
  else if (annualRevenue <= 3600000) simplesRate = 21.0;
  else if (annualRevenue <= 4800000) simplesRate = 33.0;
  else simplesRate = -1;

  const simplesTotal = simplesRate > 0 ? annualRevenue * (simplesRate / 100) : -1;

  let presumptionRate: number;
  if (sector === "commerce") presumptionRate = 8;
  else if (sector === "industry") presumptionRate = 8;
  else if (sector === "transport") presumptionRate = 16;
  else presumptionRate = 32;

  const presumedProfit = annualRevenue * (presumptionRate / 100);
  const irpj = presumedProfit * 0.15 + Math.max(0, presumedProfit - 240000) * 0.10;
  const csll = presumedProfit * 0.09;
  const pisCofins = annualRevenue * 0.0365;
  const presumidoTotal = irpj + csll + pisCofins;
  const presumidoRate = (presumidoTotal / annualRevenue) * 100;

  const realProfit = profit;
  const irpjReal = Math.max(0, realProfit * 0.15) + Math.max(0, realProfit - 240000) * 0.10;
  const csllReal = Math.max(0, realProfit * 0.09);
  const pisReal = annualRevenue * 0.0165;
  const cofinsReal = annualRevenue * 0.076;
  const creditsPisCofins = annualExpenses * 0.0925 * 0.6;
  const realTotal = irpjReal + csllReal + pisReal + cofinsReal - creditsPisCofins;
  const realRate = (realTotal / annualRevenue) * 100;

  const options = [
    ...(simplesTotal > 0 ? [{ regime: "simples", total: simplesTotal, rate: simplesRate }] : []),
    { regime: "presumido", total: presumidoTotal, rate: presumidoRate },
    { regime: "real", total: Math.max(0, realTotal), rate: Math.max(0, realRate) },
  ];

  const best = options.reduce((a, b) => (a.total < b.total ? a : b));
  const currentOption = options.find(o => o.regime === data.currentRegime) || best;
  const potentialSaving = Math.max(0, currentOption.total - best.total);

  return {
    simplesTotal: simplesTotal > 0 ? simplesTotal.toFixed(2) : null,
    simplesRate: simplesRate > 0 ? simplesRate.toFixed(2) : null,
    presumidoTotal: presumidoTotal.toFixed(2),
    presumidoRate: presumidoRate.toFixed(2),
    realTotal: Math.max(0, realTotal).toFixed(2),
    realRate: Math.max(0, realRate).toFixed(2),
    bestRegime: best.regime,
    potentialSaving: potentialSaving.toFixed(2),
    details: {
      profitMargin: (profitMargin * 100).toFixed(1),
      presumptionRate,
      creditsPisCofins: creditsPisCofins.toFixed(2),
      simplesEligible: annualRevenue <= 4800000,
    },
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password, name } = req.body;
      if (!email || !password || !name) {
        return res.status(400).json({ message: "Dados incompletos" });
      }

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email já cadastrado" });
      }

      const hashedPassword = await hashPassword(password);
      const user = await storage.createUser({ email, password: hashedPassword, name, plan: "free" });

      req.login(user, (err) => {
        if (err) return res.status(500).json({ message: "Erro ao fazer login" });
        const { password: _, ...userResponse } = user;
        res.json({ user: userResponse });
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Erro ao registrar" });
    }
  });

  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: Express.User, info: any) => {
      if (err) return res.status(500).json({ message: "Erro no servidor" });
      if (!user) return res.status(401).json({ message: info?.message || "Credenciais inválidas" });

      req.login(user, async (err) => {
        if (err) return res.status(500).json({ message: "Erro ao fazer login" });
        const { password: _, ...userResponse } = user;
        res.json({ user: userResponse });
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) return res.status(500).json({ message: "Erro ao fazer logout" });
      res.json({ message: "Logout realizado" });
    });
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    const { password: _, ...userResponse } = req.user!;
    res.json({ user: userResponse });
  });

  app.get("/api/companies", requireAuth, async (req, res) => {
    const companies = await storage.getCompaniesByUser(req.user!.id);
    res.json(companies);
  });

  app.post("/api/companies", requireAuth, async (req, res) => {
    try {
      const { name, cnpj, cnae, regime, state, sector, monthlyRevenue, monthlyPayroll, monthlyExpenses } = req.body;
      if (!name || !cnpj) return res.status(400).json({ message: "Nome e CNPJ são obrigatórios" });

      const company = await storage.createCompany({
        userId: req.user!.id,
        name,
        cnpj,
        cnae: cnae || null,
        regime: regime || "simples",
        state: state || "SP",
        sector: sector || null,
        monthlyRevenue: monthlyRevenue || null,
        monthlyPayroll: monthlyPayroll || null,
        monthlyExpenses: monthlyExpenses || null,
      });
      res.json(company);
    } catch (error) {
      console.error("Create company error:", error);
      res.status(500).json({ message: "Erro ao criar empresa" });
    }
  });

  app.patch("/api/companies/:id", requireAuth, async (req, res) => {
    try {
      const company = await storage.getCompany(req.params.id);
      if (!company || company.userId !== req.user!.id) {
        return res.status(404).json({ message: "Empresa não encontrada" });
      }
      const updated = await storage.updateCompany(req.params.id, req.body);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Erro ao atualizar empresa" });
    }
  });

  app.delete("/api/companies/:id", requireAuth, async (req, res) => {
    const company = await storage.getCompany(req.params.id);
    if (!company || company.userId !== req.user!.id) {
      return res.status(404).json({ message: "Empresa não encontrada" });
    }
    await storage.deleteCompany(req.params.id);
    res.json({ message: "Empresa removida" });
  });

  app.post("/api/nfe/upload", requireAuth, upload.single("file"), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ message: "Arquivo obrigatório" });
      const companyId = req.body.companyId;
      if (!companyId) return res.status(400).json({ message: "companyId obrigatório" });

      const company = await storage.getCompany(companyId);
      if (!company || company.userId !== req.user!.id) {
        return res.status(404).json({ message: "Empresa não encontrada" });
      }

      const fileName = req.file.originalname;
      const isXml = fileName.endsWith(".xml");
      const isSpreadsheet = fileName.endsWith(".csv") || fileName.endsWith(".xlsx") || fileName.endsWith(".xls");

      let parsedItems: Array<{
        productName: string;
        ncm: string;
        cfop?: string;
        cst?: string;
        unitValue: number;
        quantity: number;
        totalValue: number;
        icmsRate?: number;
        icmsValue?: number;
        pisRate?: number;
        cofinsRate?: number;
        ipiRate?: number;
      }> = [];
      let emitente: any = null;
      let numero: string | undefined;

      if (isXml) {
        const xmlContent = req.file.buffer.toString("utf-8");
        const parsed = parseNfeXml(xmlContent);
        parsedItems = parsed.items;
        emitente = parsed.emitente;
        numero = parsed.numero;
      } else if (isSpreadsheet) {
        const parsed = parseSpreadsheet(req.file.buffer, fileName);

        if (parsed.items.length === 0 && parsed.rawRows.length > 0) {
          const aiMapping = await analyzeCsvDataWithAI(parsed.headers, parsed.rawRows.slice(0, 5), fileName);

          if (aiMapping.confidence > 50 && aiMapping.detectedColumns.productName !== undefined && aiMapping.detectedColumns.ncm !== undefined) {
            const cols = aiMapping.detectedColumns;
            for (const row of parsed.rawRows) {
              const productName = cols.productName !== undefined ? String(row[cols.productName] || "").trim() : "";
              const ncm = cols.ncm !== undefined ? String(row[cols.ncm] || "").replace(/[.\-\/\s]/g, "").trim() : "";
              if (!productName || !ncm) continue;

              const qty = cols.quantity !== undefined ? parseFloat(String(row[cols.quantity]).replace(",", ".")) || 1 : 1;
              const unitVal = cols.unitValue !== undefined ? parseFloat(String(row[cols.unitValue]).replace(/[R$\s.]/g, "").replace(",", ".")) || 0 : 0;
              let totalVal = cols.totalValue !== undefined ? parseFloat(String(row[cols.totalValue]).replace(/[R$\s.]/g, "").replace(",", ".")) || 0 : 0;
              if (totalVal === 0) totalVal = unitVal * qty;

              parsedItems.push({
                productName,
                ncm,
                cfop: cols.cfop !== undefined ? String(row[cols.cfop] || "").trim() : undefined,
                unitValue: unitVal || totalVal / (qty || 1),
                quantity: qty,
                totalValue: totalVal || unitVal,
              });
            }
          } else {
            return res.status(400).json({
              message: "Não foi possível identificar as colunas do arquivo. Certifique-se de que o arquivo contém colunas de Produto e NCM.",
              headers: parsed.headers,
            });
          }
        } else {
          parsedItems = parsed.items;
        }
      } else {
        return res.status(400).json({ message: "Formato não suportado. Envie XML, CSV ou Excel (.xlsx)" });
      }

      if (parsedItems.length === 0) {
        return res.status(400).json({ message: "Nenhum item encontrado no arquivo" });
      }

      const nfeUpload = await storage.createNfeUpload({
        companyId,
        userId: req.user!.id,
        fileName,
        status: "processing",
        totalItems: parsedItems.length,
        issuesFound: 0,
        potentialSavings: "0",
      });

      const useAI = req.body.useAI !== "false";
      let aiResults: any[] | null = null;

      if (useAI) {
        try {
          const batchItems = parsedItems.map((item, index) => ({
            index,
            productName: item.productName,
            ncm: item.ncm,
            cfop: item.cfop,
            totalValue: item.totalValue,
          }));
          aiResults = await auditNcmBatchWithAI(batchItems);
        } catch (error) {
          console.error("AI audit failed, falling back to rules:", error);
          aiResults = null;
        }
      }

      let issuesFound = 0;
      let totalSavings = 0;

      const itemsToCreate = parsedItems.map((item, index) => {
        let hasIssue = false;
        let issueType: string | null = null;
        let issueDescription: string | null = null;
        let suggestedNcm: string | null = null;
        let suggestedFix: string | null = null;
        let potentialSaving = 0;

        if (aiResults && aiResults[index]) {
          const ai = aiResults[index];
          hasIssue = ai.hasIssue;
          issueType = ai.issueType || null;
          issueDescription = ai.issueDescription || null;
          suggestedNcm = ai.suggestedNcm || null;
          suggestedFix = ai.suggestedFix || null;
          potentialSaving = item.totalValue * ((ai.potentialSavingPercent || 0) / 100);
          if (ai.legalBasis) {
            issueDescription = `${issueDescription} (Base legal: ${ai.legalBasis})`;
          }
        } else {
          const ncm = item.ncm;
          if (!ncm || ncm.length < 8) {
            hasIssue = true;
            issueType = "ncm_incompleto";
            issueDescription = `NCM "${ncm}" está incompleto (deve ter 8 dígitos)`;
            suggestedFix = "Completar NCM com código de 8 dígitos correto";
            potentialSaving = item.totalValue * 0.02;
          } else if (ncm.endsWith("00") || ncm.endsWith("90") || ncm.endsWith("99")) {
            hasIssue = true;
            issueType = "ncm_generico";
            issueDescription = `NCM "${ncm}" é genérico - classificação específica pode ter alíquota menor`;
            suggestedFix = "Revisar classificação para NCM mais específico na TIPI";
            potentialSaving = item.totalValue * 0.03;
          }
        }

        if (hasIssue) issuesFound++;
        totalSavings += potentialSaving;

        return {
          uploadId: nfeUpload.id,
          companyId,
          productName: item.productName,
          ncmCurrent: item.ncm,
          ncmSuggested: suggestedNcm,
          cfop: item.cfop || null,
          cst: item.cst || null,
          unitValue: item.unitValue.toFixed(2),
          quantity: item.quantity.toFixed(4),
          totalValue: item.totalValue.toFixed(2),
          icmsRate: item.icmsRate ? item.icmsRate.toFixed(2) : null,
          icmsValue: item.icmsValue ? item.icmsValue.toFixed(2) : null,
          pisRate: item.pisRate ? item.pisRate.toFixed(2) : null,
          cofinsRate: item.cofinsRate ? item.cofinsRate.toFixed(2) : null,
          ipiRate: item.ipiRate ? item.ipiRate.toFixed(2) : null,
          hasIssue,
          issueType,
          issueDescription,
          suggestedFix,
          potentialSaving: potentialSaving.toFixed(2),
        };
      });

      const createdItems = await storage.createNfeItems(itemsToCreate);

      await storage.updateNfeUpload(nfeUpload.id, {
        status: "completed",
        issuesFound,
        potentialSavings: totalSavings.toFixed(2),
      });

      res.json({
        upload: { ...nfeUpload, status: "completed", issuesFound, potentialSavings: totalSavings.toFixed(2) },
        items: createdItems,
        summary: {
          totalItems: parsedItems.length,
          issuesFound,
          potentialSavings: totalSavings.toFixed(2),
          emitente,
          numero,
          aiPowered: aiResults !== null,
          fileType: isXml ? "xml" : "spreadsheet",
        },
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ message: "Erro ao processar arquivo" });
    }
  });

  app.get("/api/nfe/uploads/:companyId", requireAuth, async (req, res) => {
    const company = await storage.getCompany(req.params.companyId);
    if (!company || company.userId !== req.user!.id) {
      return res.status(404).json({ message: "Empresa não encontrada" });
    }
    const uploads = await storage.getNfeUploadsByCompany(req.params.companyId);
    res.json(uploads);
  });

  app.get("/api/nfe/items/:uploadId", requireAuth, async (req, res) => {
    const nfeUpload = await storage.getNfeUpload(req.params.uploadId);
    if (!nfeUpload) return res.status(404).json({ message: "Upload não encontrado" });
    const company = await storage.getCompany(nfeUpload.companyId);
    if (!company || company.userId !== req.user!.id) {
      return res.status(404).json({ message: "Acesso negado" });
    }
    const items = await storage.getNfeItemsByUpload(req.params.uploadId);
    res.json({ upload: nfeUpload, items });
  });

  app.post("/api/simulator/regime", requireAuth, async (req, res) => {
    try {
      const { annualRevenue, annualPayroll, annualExpenses, sector, currentRegime, companyId, withAI } = req.body;

      if (!annualRevenue || !annualPayroll || !annualExpenses || !currentRegime) {
        return res.status(400).json({ message: "Dados financeiros obrigatórios" });
      }

      const result = simulateRegime({
        annualRevenue: parseFloat(annualRevenue),
        annualPayroll: parseFloat(annualPayroll),
        annualExpenses: parseFloat(annualExpenses),
        sector: sector || "services",
        currentRegime,
      });

      let aiAnalysis: string | null = null;
      if (withAI !== false) {
        try {
          aiAnalysis = await analyzeRegimeWithAI({
            annualRevenue: parseFloat(annualRevenue),
            annualPayroll: parseFloat(annualPayroll),
            annualExpenses: parseFloat(annualExpenses),
            sector: sector || "services",
            currentRegime,
            ...result,
          });
        } catch (error) {
          console.error("AI regime analysis failed:", error);
        }
      }

      const simulation = await storage.createRegimeSimulation({
        userId: req.user!.id,
        companyId: companyId || null,
        annualRevenue: annualRevenue.toString(),
        annualPayroll: annualPayroll.toString(),
        annualExpenses: annualExpenses.toString(),
        sector: sector || "services",
        currentRegime,
        simplesTotal: result.simplesTotal,
        simplesRate: result.simplesRate,
        presumidoTotal: result.presumidoTotal,
        presumidoRate: result.presumidoRate,
        realTotal: result.realTotal,
        realRate: result.realRate,
        bestRegime: result.bestRegime,
        potentialSaving: result.potentialSaving,
        details: { ...result.details, aiAnalysis },
      });

      res.json({ simulation, result: { ...result, aiAnalysis } });
    } catch (error) {
      console.error("Simulation error:", error);
      res.status(500).json({ message: "Erro na simulação" });
    }
  });

  app.get("/api/simulator/history", requireAuth, async (req, res) => {
    const simulations = await storage.getRegimeSimulationsByUser(req.user!.id);
    res.json(simulations);
  });

  app.get("/api/dashboard", requireAuth, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats(req.user!.id);
      const companies = await storage.getCompaniesByUser(req.user!.id);
      const simulations = await storage.getRegimeSimulationsByUser(req.user!.id);
      res.json({ stats, companies, recentSimulations: simulations.slice(0, 5) });
    } catch (error) {
      console.error("Dashboard error:", error);
      res.status(500).json({ message: "Erro ao carregar dashboard" });
    }
  });

  const PLAN_PRICES: Record<string, { name: string; priceInCents: number }> = {
    starter: { name: "Starter", priceInCents: 9900 },
    pro: { name: "Pro", priceInCents: 29900 },
    business: { name: "Business", priceInCents: 59900 },
  };

  app.post("/api/stripe/create-checkout", requireAuth, async (req, res) => {
    try {
      const { plan } = req.body;
      if (!plan || !PLAN_PRICES[plan]) {
        return res.status(400).json({ message: "Plano inválido" });
      }

      const stripe = await getUncachableStripeClient();
      const user = req.user!;
      const planInfo = PLAN_PRICES[plan];

      let customerId = (await storage.getUser(user.id))?.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          name: user.name,
          metadata: { userId: user.id },
        });
        customerId = customer.id;
        await storage.updateUser(user.id, { stripeCustomerId: customerId });
      }

      const baseUrl = `${req.protocol}://${req.get("host")}`;

      const product = await stripe.products.create({
        name: `FiscalAI ${planInfo.name}`,
        metadata: { plan },
      });

      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: planInfo.priceInCents,
        currency: "brl",
        recurring: { interval: "month" },
      });

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ["card"],
        line_items: [{ price: price.id, quantity: 1 }],
        mode: "subscription",
        success_url: `${baseUrl}/app/dashboard?checkout=success&plan=${plan}`,
        cancel_url: `${baseUrl}/app/dashboard?checkout=canceled`,
        metadata: { userId: user.id, plan },
      });

      res.json({ url: session.url });
    } catch (error: any) {
      console.error("Stripe checkout error:", error);
      res.status(500).json({ message: "Erro ao criar checkout" });
    }
  });

  app.post("/api/stripe/portal", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.user!.id);
      if (!user?.stripeCustomerId) {
        return res.status(400).json({ message: "Sem assinatura ativa" });
      }

      const stripe = await getUncachableStripeClient();
      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const session = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: `${baseUrl}/app/dashboard`,
      });

      res.json({ url: session.url });
    } catch (error) {
      console.error("Portal error:", error);
      res.status(500).json({ message: "Erro ao abrir portal" });
    }
  });

  app.get("/api/stripe/status", requireAuth, async (req, res) => {
    const user = await storage.getUser(req.user!.id);
    res.json({
      plan: user?.plan || "free",
      subscriptionStatus: user?.subscriptionStatus || null,
      hasStripeCustomer: !!user?.stripeCustomerId,
    });
  });

  app.get("/api/reports/audit/:uploadId", requireAuth, async (req, res) => {
    try {
      const nfeUpload = await storage.getNfeUpload(req.params.uploadId);
      if (!nfeUpload) return res.status(404).json({ message: "Upload não encontrado" });

      const company = await storage.getCompany(nfeUpload.companyId);
      if (!company || company.userId !== req.user!.id) {
        return res.status(403).json({ message: "Acesso negado" });
      }

      const items = await storage.getNfeItemsByUpload(req.params.uploadId);
      const issueItems = items.filter(i => i.hasIssue);
      const totalSavings = items.reduce((sum, i) => sum + parseFloat(i.potentialSaving || "0"), 0);

      const formatBRL = (v: string | number) => {
        const num = typeof v === "string" ? parseFloat(v) : v;
        return num.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      };

      const date = new Date(nfeUpload.createdAt).toLocaleDateString("pt-BR");

      const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Relatório de Auditoria NCM - FiscalAI</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1a1a2e; line-height: 1.6; padding: 40px; max-width: 900px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #059669; padding-bottom: 20px; margin-bottom: 30px; }
  .logo { font-size: 28px; font-weight: 800; }
  .logo span { color: #059669; }
  .meta { text-align: right; color: #666; font-size: 13px; }
  .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 30px; }
  .stat { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; text-align: center; }
  .stat .value { font-size: 24px; font-weight: 700; }
  .stat .label { font-size: 12px; color: #666; margin-top: 4px; }
  .stat.highlight .value { color: #059669; }
  .stat.warning .value { color: #d97706; }
  h2 { font-size: 18px; margin: 24px 0 12px; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px; }
  th { background: #f1f5f9; padding: 10px 12px; text-align: left; font-weight: 600; border-bottom: 2px solid #e2e8f0; }
  td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; }
  tr:hover { background: #fafafa; }
  .issue-badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
  .issue-badge.error { background: #fef2f2; color: #dc2626; }
  .issue-badge.warning { background: #fffbeb; color: #d97706; }
  .issue-badge.ok { background: #f0fdf4; color: #16a34a; }
  .ncm-change { font-family: monospace; }
  .ncm-old { color: #dc2626; text-decoration: line-through; }
  .ncm-new { color: #16a34a; font-weight: 600; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; color: #999; font-size: 12px; }
  @media print { body { padding: 20px; } .summary { grid-template-columns: repeat(4, 1fr); } }
</style>
</head>
<body>
<div class="header">
  <div class="logo">Fiscal<span>AI</span></div>
  <div class="meta">
    <div><strong>Relatório de Auditoria NCM</strong></div>
    <div>Empresa: ${company.name}</div>
    <div>CNPJ: ${company.cnpj}</div>
    <div>Arquivo: ${nfeUpload.fileName}</div>
    <div>Data: ${date}</div>
  </div>
</div>

<div class="summary">
  <div class="stat"><div class="value">${items.length}</div><div class="label">Total de Itens</div></div>
  <div class="stat warning"><div class="value">${issueItems.length}</div><div class="label">Problemas</div></div>
  <div class="stat"><div class="value">${items.length - issueItems.length}</div><div class="label">Corretos</div></div>
  <div class="stat highlight"><div class="value">R$ ${formatBRL(totalSavings)}</div><div class="label">Economia Potencial</div></div>
</div>

${issueItems.length > 0 ? `
<h2>Itens com Problemas (${issueItems.length})</h2>
<table>
<thead><tr><th>Produto</th><th>NCM Atual</th><th>NCM Sugerido</th><th>Tipo</th><th>Economia</th></tr></thead>
<tbody>
${issueItems.map(item => `<tr>
  <td>${item.productName}</td>
  <td class="ncm-change ncm-old">${item.ncmCurrent}</td>
  <td class="ncm-change ncm-new">${item.ncmSuggested || "Revisar"}</td>
  <td><span class="issue-badge ${item.issueType === "ncm_incorreto" ? "error" : "warning"}">${item.issueType === "ncm_incorreto" ? "Incorreto" : item.issueType === "ncm_generico" ? "Genérico" : "Incompleto"}</span></td>
  <td>R$ ${formatBRL(item.potentialSaving)}</td>
</tr>
<tr><td colspan="5" style="color:#666;font-size:12px;padding:4px 12px 10px;">${item.issueDescription || ""}</td></tr>`).join("")}
</tbody>
</table>
` : ""}

<h2>Todos os Itens (${items.length})</h2>
<table>
<thead><tr><th>Produto</th><th>NCM</th><th>CFOP</th><th>Qtd</th><th>Valor Unit.</th><th>Valor Total</th><th>Status</th></tr></thead>
<tbody>
${items.map(item => `<tr>
  <td>${item.productName}</td>
  <td style="font-family:monospace">${item.ncmCurrent}</td>
  <td>${item.cfop || "-"}</td>
  <td>${parseFloat(item.quantity).toLocaleString("pt-BR")}</td>
  <td>R$ ${formatBRL(item.unitValue)}</td>
  <td>R$ ${formatBRL(item.totalValue)}</td>
  <td><span class="issue-badge ${item.hasIssue ? "warning" : "ok"}">${item.hasIssue ? "Revisar" : "OK"}</span></td>
</tr>`).join("")}
</tbody>
</table>

<div class="footer">
  <p>Relatório gerado automaticamente por FiscalAI - Inteligência Tributária com IA</p>
  <p>Este relatório tem caráter informativo. Consulte seu contador para validação.</p>
</div>
</body>
</html>`;

      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(html);
    } catch (error) {
      console.error("Report error:", error);
      res.status(500).json({ message: "Erro ao gerar relatório" });
    }
  });

  return httpServer;
}
