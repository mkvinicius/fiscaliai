import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { requireAuth, hashPassword } from "./auth";
import passport from "passport";
import { z } from "zod";
import { parseNfeXml } from "./xml-parser";
import multer from "multer";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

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

const NCM_ISSUE_DATABASE: Record<string, { correctNcm: string; description: string; savingPercent: number }> = {
  "8471.30.19": { correctNcm: "8471.30.12", description: "Notebook classificado como desktop - alíquota IPI menor", savingPercent: 5 },
  "8517.62.99": { correctNcm: "8517.62.39", description: "Roteador WiFi pode ter NCM mais específico com redução de ICMS", savingPercent: 3 },
  "3923.30.00": { correctNcm: "3923.29.90", description: "Embalagem plástica pode ser reclassificada para alíquota PIS/COFINS reduzida", savingPercent: 4 },
  "2106.90.90": { correctNcm: "2106.90.30", description: "Suplemento alimentar com NCM genérico - classificação específica reduz IPI", savingPercent: 6 },
  "6109.10.00": { correctNcm: "6109.10.00", description: "NCM correto mas CST pode estar incorreto para regime Simples Nacional", savingPercent: 2 },
  "3304.99.90": { correctNcm: "3304.99.10", description: "Cosmético com NCM genérico - classificação específica tem alíquota reduzida", savingPercent: 7 },
  "8528.72.00": { correctNcm: "8528.71.19", description: "Monitor classificado como TV - alíquota IPI significativamente menor", savingPercent: 10 },
  "7318.15.00": { correctNcm: "7318.14.00", description: "Parafuso auto-atarraxante com NCM incorreto - redução de II", savingPercent: 3 },
  "8544.49.00": { correctNcm: "8544.42.00", description: "Cabo elétrico com classificação genérica - NCM específico reduz PIS/COFINS", savingPercent: 4 },
  "3926.90.90": { correctNcm: "3926.90.40", description: "Artigo plástico genérico pode ter NCM mais específico com benefício fiscal", savingPercent: 5 },
};

function auditNcmItem(ncm: string, productName: string, totalValue: number): {
  hasIssue: boolean;
  issueType?: string;
  issueDescription?: string;
  suggestedNcm?: string;
  suggestedFix?: string;
  potentialSaving: number;
} {
  const knownIssue = NCM_ISSUE_DATABASE[ncm];
  if (knownIssue) {
    return {
      hasIssue: true,
      issueType: "ncm_incorreto",
      issueDescription: knownIssue.description,
      suggestedNcm: knownIssue.correctNcm,
      suggestedFix: `Reclassificar de ${ncm} para ${knownIssue.correctNcm}`,
      potentialSaving: totalValue * (knownIssue.savingPercent / 100),
    };
  }

  if (!ncm || ncm.length < 8) {
    return {
      hasIssue: true,
      issueType: "ncm_incompleto",
      issueDescription: `NCM "${ncm}" está incompleto (deve ter 8 dígitos)`,
      suggestedFix: "Completar NCM com código de 8 dígitos correto",
      potentialSaving: totalValue * 0.02,
    };
  }

  if (ncm.endsWith("00") || ncm.endsWith("90") || ncm.endsWith("99")) {
    return {
      hasIssue: true,
      issueType: "ncm_generico",
      issueDescription: `NCM "${ncm}" é genérico (termina em ${ncm.slice(-2)}) - produtos com NCM mais específico frequentemente têm alíquotas menores`,
      suggestedFix: "Revisar classificação para NCM mais específico na TIPI",
      potentialSaving: totalValue * 0.03,
    };
  }

  return { hasIssue: false, potentialSaving: 0 };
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
      if (!req.file) return res.status(400).json({ message: "Arquivo XML obrigatório" });
      const companyId = req.body.companyId;
      if (!companyId) return res.status(400).json({ message: "companyId obrigatório" });

      const company = await storage.getCompany(companyId);
      if (!company || company.userId !== req.user!.id) {
        return res.status(404).json({ message: "Empresa não encontrada" });
      }

      const xmlContent = req.file.buffer.toString("utf-8");
      const parsed = parseNfeXml(xmlContent);

      const nfeUpload = await storage.createNfeUpload({
        companyId,
        userId: req.user!.id,
        fileName: req.file.originalname,
        status: "processing",
        totalItems: parsed.items.length,
        issuesFound: 0,
        potentialSavings: "0",
      });

      let issuesFound = 0;
      let totalSavings = 0;
      const itemsToCreate = parsed.items.map((item) => {
        const audit = auditNcmItem(item.ncm, item.productName, item.totalValue);
        if (audit.hasIssue) issuesFound++;
        totalSavings += audit.potentialSaving;

        return {
          uploadId: nfeUpload.id,
          companyId,
          productName: item.productName,
          ncmCurrent: item.ncm,
          ncmSuggested: audit.suggestedNcm || null,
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
          hasIssue: audit.hasIssue,
          issueType: audit.issueType || null,
          issueDescription: audit.issueDescription || null,
          suggestedFix: audit.suggestedFix || null,
          potentialSaving: audit.potentialSaving.toFixed(2),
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
          totalItems: parsed.items.length,
          issuesFound,
          potentialSavings: totalSavings.toFixed(2),
          emitente: parsed.emitente,
          numero: parsed.numero,
        },
      });
    } catch (error) {
      console.error("NF-e upload error:", error);
      res.status(500).json({ message: "Erro ao processar NF-e" });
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
    const upload = await storage.getNfeUpload(req.params.uploadId);
    if (!upload) return res.status(404).json({ message: "Upload não encontrado" });
    const company = await storage.getCompany(upload.companyId);
    if (!company || company.userId !== req.user!.id) {
      return res.status(404).json({ message: "Acesso negado" });
    }
    const items = await storage.getNfeItemsByUpload(req.params.uploadId);
    res.json({ upload, items });
  });

  app.post("/api/simulator/regime", requireAuth, async (req, res) => {
    try {
      const { annualRevenue, annualPayroll, annualExpenses, sector, currentRegime, companyId } = req.body;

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
        details: result.details,
      });

      res.json({ simulation, result });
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

  return httpServer;
}
