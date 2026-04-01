import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { requireAuth, hashPassword } from "./auth";
import passport from "passport";
import { z } from "zod";
import { parseNfeXml } from "./xml-parser";
import { parseSpreadsheet } from "./file-parser";
import { auditNcmBatchWithAI, analyzeRegimeWithAI, analyzeCsvDataWithAI, analyzeCreditsWithAI } from "./ai-service";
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

interface SimplesTable {
  limit: number;
  aliq: number;
  pd: number;
}

const SIMPLES_ANEXO_I: SimplesTable[] = [
  { limit: 180000, aliq: 0.040, pd: 0 },
  { limit: 360000, aliq: 0.073, pd: 5940 },
  { limit: 720000, aliq: 0.095, pd: 13860 },
  { limit: 1800000, aliq: 0.107, pd: 22500 },
  { limit: 3600000, aliq: 0.143, pd: 87300 },
  { limit: 4800000, aliq: 0.190, pd: 378000 },
];

const SIMPLES_ANEXO_II: SimplesTable[] = [
  { limit: 180000, aliq: 0.045, pd: 0 },
  { limit: 360000, aliq: 0.078, pd: 5940 },
  { limit: 720000, aliq: 0.100, pd: 13860 },
  { limit: 1800000, aliq: 0.112, pd: 22500 },
  { limit: 3600000, aliq: 0.147, pd: 85500 },
  { limit: 4800000, aliq: 0.300, pd: 720000 },
];

const SIMPLES_ANEXO_III: SimplesTable[] = [
  { limit: 180000, aliq: 0.060, pd: 0 },
  { limit: 360000, aliq: 0.112, pd: 9360 },
  { limit: 720000, aliq: 0.135, pd: 17640 },
  { limit: 1800000, aliq: 0.160, pd: 35640 },
  { limit: 3600000, aliq: 0.210, pd: 125640 },
  { limit: 4800000, aliq: 0.330, pd: 648000 },
];

const SIMPLES_ANEXO_IV: SimplesTable[] = [
  { limit: 180000, aliq: 0.045, pd: 0 },
  { limit: 360000, aliq: 0.090, pd: 8100 },
  { limit: 720000, aliq: 0.102, pd: 12420 },
  { limit: 1800000, aliq: 0.140, pd: 39780 },
  { limit: 3600000, aliq: 0.220, pd: 183780 },
  { limit: 4800000, aliq: 0.330, pd: 828000 },
];

const SIMPLES_ANEXO_V: SimplesTable[] = [
  { limit: 180000, aliq: 0.155, pd: 0 },
  { limit: 360000, aliq: 0.180, pd: 4500 },
  { limit: 720000, aliq: 0.195, pd: 9900 },
  { limit: 1800000, aliq: 0.205, pd: 17100 },
  { limit: 3600000, aliq: 0.230, pd: 62100 },
  { limit: 4800000, aliq: 0.305, pd: 540000 },
];

function calcSimplesByTable(rbt12: number, table: SimplesTable[]): { total: number; effectiveRate: number } | null {
  if (rbt12 > 4800000) return null;
  const faixa = table.find(f => rbt12 <= f.limit);
  if (!faixa) return null;
  const effectiveRate = (rbt12 * faixa.aliq - faixa.pd) / rbt12;
  return { total: rbt12 * effectiveRate, effectiveRate: effectiveRate * 100 };
}

function getSimplesBySector(sector: string, fatorR?: number): { table: SimplesTable[]; anexo: string; fatorR?: number } {
  if (sector === "commerce") return { table: SIMPLES_ANEXO_I, anexo: "Anexo I - Comércio" };
  if (sector === "industry") return { table: SIMPLES_ANEXO_II, anexo: "Anexo II - Indústria" };
  if (sector === "transport") return { table: SIMPLES_ANEXO_III, anexo: "Anexo III - Serviços/Transporte" };
  if (sector === "construction") return { table: SIMPLES_ANEXO_IV, anexo: "Anexo IV - Construção Civil/Limpeza/Vigilância (CPP separada)" };
  if (sector === "services_liberal") return { table: SIMPLES_ANEXO_V, anexo: "Anexo V - Serviços Intelectuais/Técnicos (TI, engenharia, consultoria, auditoria)", fatorR };
  if (sector === "services" && fatorR !== undefined) {
    if (fatorR >= 0.28) return { table: SIMPLES_ANEXO_III, anexo: "Anexo III - Serviços (Fator R ≥ 28%)", fatorR };
    return { table: SIMPLES_ANEXO_V, anexo: "Anexo V - Serviços (Fator R < 28%)", fatorR };
  }
  return { table: SIMPLES_ANEXO_III, anexo: "Anexo III - Serviços" };
}

function cnaeToSector(cnae: string): string | null {
  if (!cnae) return null;
  const digits = cnae.replace(/\D/g, "");
  if (digits.length < 2) return null;
  const div = parseInt(digits.substring(0, 2), 10);
  if (div >= 1 && div <= 3) return "industry";
  if (div >= 5 && div <= 9) return "industry";
  if (div >= 10 && div <= 33) return "industry";
  if (div >= 35 && div <= 39) return "services";
  if (div >= 41 && div <= 43) return "construction";
  if (div >= 45 && div <= 47) return "commerce";
  if (div >= 49 && div <= 53) return "transport";
  if (div >= 55 && div <= 56) return "commerce";
  if (div >= 58 && div <= 63) return "services_liberal";
  if (div >= 64 && div <= 68) return "services_liberal";
  if (div >= 69 && div <= 75) return "services_liberal";
  if (div >= 77 && div <= 82) return "services";
  if (div === 80 || div === 81) return "construction";
  if (div >= 84 && div <= 84) return "services";
  if (div >= 85 && div <= 88) return "services";
  if (div >= 90 && div <= 93) return "services";
  if (div >= 94 && div <= 96) return "services";
  return "services";
}

function simulateRegime(data: {
  annualRevenue: number;
  annualPayroll: number;
  annualExpenses: number;
  sector: string;
  currentRegime: string;
  clientProfile: string;
  cnae?: string;
}) {
  const { annualRevenue, annualPayroll, annualExpenses } = data;
  let sector = data.sector;

  if (data.cnae) {
    const cnaeMapping = cnaeToSector(data.cnae);
    if (cnaeMapping) sector = cnaeMapping;
  }

  const profit = annualRevenue - annualExpenses;
  const profitMargin = profit / annualRevenue;
  const fatorR = annualRevenue > 0 ? annualPayroll / annualRevenue : 0;

  const { table: simplesTable, anexo: simplesAnexo, fatorR: computedFatorR } = getSimplesBySector(sector, fatorR);
  const simplesCalc = calcSimplesByTable(annualRevenue, simplesTable);
  const simplesTotal = simplesCalc ? simplesCalc.total : -1;
  const simplesRate = simplesCalc ? simplesCalc.effectiveRate : -1;

  let irpjPresumptionRate: number;
  let csllPresumptionRate: number;
  if (sector === "commerce" || sector === "industry") { irpjPresumptionRate = 8; csllPresumptionRate = 12; }
  else if (sector === "transport") { irpjPresumptionRate = 16; csllPresumptionRate = 12; }
  else if (sector === "construction") { irpjPresumptionRate = 8; csllPresumptionRate = 12; }
  else { irpjPresumptionRate = 32; csllPresumptionRate = 32; }

  let presumedIrpjBase = annualRevenue * (irpjPresumptionRate / 100);
  let presumedCsllBase = annualRevenue * (csllPresumptionRate / 100);

  const presumptionRate = irpjPresumptionRate;

  const lc224Applies = annualRevenue > 5000000;
  if (lc224Applies) {
    const excess = annualRevenue - 5000000;
    const normalPart = 5000000 * (irpjPresumptionRate / 100);
    const excessPart = excess * ((irpjPresumptionRate * 1.1) / 100);
    presumedIrpjBase = normalPart + excessPart;
    const normalCsll = 5000000 * (csllPresumptionRate / 100);
    const excessCsll = excess * ((csllPresumptionRate * 1.1) / 100);
    presumedCsllBase = normalCsll + excessCsll;
  }

  const irpj = presumedIrpjBase * 0.15 + Math.max(0, presumedIrpjBase - 240000) * 0.10;
  const csll = presumedCsllBase * 0.09;
  const pisCofins = annualRevenue * 0.0365;
  const presumidoTotal = irpj + csll + pisCofins;
  const presumidoRate = (presumidoTotal / annualRevenue) * 100;

  const irpjReal = Math.max(0, profit * 0.15) + Math.max(0, profit - 240000) * 0.10;
  const csllReal = Math.max(0, profit * 0.09);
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
    simplesAnexo,
    presumidoTotal: presumidoTotal.toFixed(2),
    presumidoRate: presumidoRate.toFixed(2),
    realTotal: Math.max(0, realTotal).toFixed(2),
    realRate: Math.max(0, realRate).toFixed(2),
    bestRegime: best.regime,
    potentialSaving: potentialSaving.toFixed(2),
    details: {
      profitMargin: (profitMargin * 100).toFixed(1),
      presumptionRate,
      irpjPresumptionRate,
      csllPresumptionRate,
      creditsPisCofins: creditsPisCofins.toFixed(2),
      simplesEligible: annualRevenue <= 4800000,
      clientProfile: data.clientProfile,
      simplesAnexo,
      fatorR: (fatorR * 100).toFixed(1),
      fatorRUsed: sector === "services" || sector === "services_liberal",
      lc224Applies,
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

  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ message: "Email obrigatório" });

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.json({ message: "Se este email estiver cadastrado, você receberá o link de redefinição." });
      }

      const token = require("crypto").randomBytes(32).toString("hex");
      const expiry = new Date(Date.now() + 60 * 60 * 1000);
      await storage.setResetToken(user.id, token, expiry);

      const resetUrl = `${req.protocol}://${req.get("host")}/auth/reset-password?token=${token}`;
      res.json({ message: "Link de redefinição gerado.", resetUrl, devNote: "Em produção este link seria enviado por email." });
    } catch (error) {
      console.error("Forgot password error:", error);
      res.status(500).json({ message: "Erro ao processar solicitação" });
    }
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { token, password } = req.body;
      if (!token || !password) return res.status(400).json({ message: "Token e nova senha são obrigatórios" });
      if (password.length < 6) return res.status(400).json({ message: "A senha deve ter pelo menos 6 caracteres" });

      const user = await storage.getUserByResetToken(token);
      if (!user) return res.status(400).json({ message: "Token inválido ou expirado" });

      if (user.resetTokenExpiry && new Date() > user.resetTokenExpiry) {
        await storage.clearResetToken(user.id);
        return res.status(400).json({ message: "Token expirado. Solicite um novo link." });
      }

      const hashedPassword = await hashPassword(password);
      await storage.updateUser(user.id, { password: hashedPassword });
      await storage.clearResetToken(user.id);

      res.json({ message: "Senha redefinida com sucesso! Faça login com sua nova senha." });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ message: "Erro ao redefinir senha" });
    }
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
      const { annualRevenue, annualPayroll, annualExpenses, sector, currentRegime, clientProfile, companyId, withAI, cnae } = req.body;

      if (!annualRevenue || !annualPayroll || !annualExpenses || !currentRegime) {
        return res.status(400).json({ message: "Dados financeiros obrigatórios" });
      }

      const result = simulateRegime({
        annualRevenue: parseFloat(annualRevenue),
        annualPayroll: parseFloat(annualPayroll),
        annualExpenses: parseFloat(annualExpenses),
        sector: sector || "services",
        currentRegime,
        clientProfile: clientProfile || "mixed",
        cnae: cnae || undefined,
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
            clientProfile: clientProfile || "mixed",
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

  app.post("/api/creditos/analyze", requireAuth, async (req, res) => {
    try {
      const { companyId, uploadId, currentRegime, clientProfile } = req.body;
      if (!companyId || !uploadId || !currentRegime) {
        return res.status(400).json({ message: "companyId, uploadId e currentRegime são obrigatórios" });
      }

      const company = await storage.getCompany(companyId);
      if (!company || company.userId !== req.user!.id) {
        return res.status(404).json({ message: "Empresa não encontrada" });
      }

      const upload = await storage.getNfeUpload(uploadId);
      if (!upload) return res.status(404).json({ message: "Upload não encontrado" });

      const items = await storage.getNfeItemsByUpload(uploadId);
      if (items.length === 0) return res.status(400).json({ message: "Nenhum item encontrado neste upload" });

      const totalValue = items.reduce((sum, item) => sum + parseFloat(item.totalValue || "0"), 0);

      let estimatedPisCofinsCredit = 0;
      let estimatedIcmsCredit = 0;
      let reformImpact = "";

      if (currentRegime === "real") {
        estimatedPisCofinsCredit = totalValue * 0.0925 * 0.7;
        estimatedIcmsCredit = totalValue * 0.12 * 0.5;
        reformImpact = "No Lucro Real, você já pode aproveitar créditos de PIS/COFINS não-cumulativo. Com a Reforma (IBS/CBS), empresas no Lucro Real poderão transferir créditos para clientes B2B — vantagem competitiva a partir de 2027.";
      } else if (currentRegime === "presumido") {
        estimatedPisCofinsCredit = totalValue * (0.0925 - 0.0365) * 0.7;
        estimatedIcmsCredit = totalValue * 0.12 * 0.3;
        reformImpact = "No Lucro Presumido, o PIS/COFINS é cumulativo (3,65% sem créditos). No Lucro Real, você teria 9,25% de crédito sobre as entradas. Com o IBS/CBS da Reforma, essa diferença de competitividade B2B aumentará.";
      } else {
        estimatedPisCofinsCredit = totalValue * 0.0925 * 0.5;
        estimatedIcmsCredit = totalValue * 0.12 * 0.2;
        reformImpact = "No Simples Nacional, você não pode transferir créditos de IBS/CBS para clientes B2B após 2026. Se mais de 50% das suas vendas são B2B, pode valer a pena avaliar a migração para Lucro Presumido ou Real com seu contador.";
      }

      const totalEstimatedCredit = estimatedPisCofinsCredit + estimatedIcmsCredit;

      let aiAnalysis = "";
      try {
        aiAnalysis = await analyzeCreditsWithAI({
          companyName: company.name,
          currentRegime,
          clientProfile: clientProfile || "mixed",
          totalPurchasesValue: totalValue,
          estimatedPisCofinsCredit,
          estimatedIcmsCredit,
          totalEstimatedCredit,
          itemCount: items.length,
          reformImpact,
        });
      } catch (err) {
        console.error("AI credits error:", err);
        aiAnalysis = "Análise de IA temporariamente indisponível.";
      }

      res.json({
        uploadId,
        companyName: company.name,
        uploadFileName: upload.fileName,
        currentRegime,
        clientProfile: clientProfile || "mixed",
        itemCount: items.length,
        totalPurchasesValue: totalValue.toFixed(2),
        estimatedPisCofinsCredit: estimatedPisCofinsCredit.toFixed(2),
        estimatedIcmsCredit: estimatedIcmsCredit.toFixed(2),
        totalEstimatedCredit: totalEstimatedCredit.toFixed(2),
        reformImpact,
        aiAnalysis,
        disclaimer: "Os valores são estimativas baseadas nos dados fornecidos. A recuperação efetiva de créditos depende de análise contábil detalhada com os documentos originais.",
      });
    } catch (error) {
      console.error("Credits analysis error:", error);
      res.status(500).json({ message: "Erro na análise de créditos" });
    }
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

  app.get("/api/reports/credits/:uploadId", requireAuth, async (req, res) => {
    try {
      const upload = await storage.getNfeUpload(req.params.uploadId);
      if (!upload) return res.status(404).json({ message: "Upload não encontrado" });

      const company = await storage.getCompany(upload.companyId);
      if (!company || company.userId !== req.user!.id) {
        return res.status(403).json({ message: "Acesso negado" });
      }

      const items = await storage.getNfeItemsByUpload(req.params.uploadId);
      const totalValue = items.reduce((sum, item) => sum + parseFloat(item.totalValue || "0"), 0);
      const regime = (req.query.regime as string) || "simples";
      const clientProfile = (req.query.clientProfile as string) || "mixed";

      let estimatedPisCofinsCredit = 0;
      let estimatedIcmsCredit = 0;
      let regimeLabel = "Simples Nacional";

      if (regime === "real") {
        estimatedPisCofinsCredit = totalValue * 0.0925 * 0.7;
        estimatedIcmsCredit = totalValue * 0.12 * 0.5;
        regimeLabel = "Lucro Real";
      } else if (regime === "presumido") {
        estimatedPisCofinsCredit = totalValue * (0.0925 - 0.0365) * 0.7;
        estimatedIcmsCredit = totalValue * 0.12 * 0.3;
        regimeLabel = "Lucro Presumido";
      } else {
        estimatedPisCofinsCredit = totalValue * 0.0925 * 0.5;
        estimatedIcmsCredit = totalValue * 0.12 * 0.2;
      }

      const totalEstimatedCredit = estimatedPisCofinsCredit + estimatedIcmsCredit;

      const formatBRL = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const date = new Date(upload.createdAt).toLocaleDateString("pt-BR");

      const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Relatório de Recuperação de Créditos - FiscalAI</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1a1a2e; line-height: 1.6; padding: 40px; max-width: 900px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #d97706; padding-bottom: 20px; margin-bottom: 30px; }
  .logo { font-size: 28px; font-weight: 800; }
  .logo span { color: #d97706; }
  .meta { text-align: right; color: #666; font-size: 13px; }
  .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 30px; }
  .stat { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; text-align: center; }
  .stat .value { font-size: 24px; font-weight: 700; }
  .stat .label { font-size: 12px; color: #666; margin-top: 4px; }
  .stat.amber .value { color: #d97706; }
  .stat.blue .value { color: #2563eb; }
  .stat.green .value { color: #059669; }
  h2 { font-size: 18px; margin: 24px 0 12px; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0; }
  .info-box { background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 16px; margin-bottom: 20px; font-size: 13px; color: #92400e; }
  .disclaimer { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-top: 24px; font-size: 12px; color: #64748b; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 24px; }
  th { background: #f1f5f9; padding: 10px 12px; text-align: left; font-weight: 600; border-bottom: 2px solid #e2e8f0; }
  td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; color: #999; font-size: 12px; }
  @media print { body { padding: 20px; } }
</style>
</head>
<body>
<div class="header">
  <div class="logo">Fiscal<span>AI</span></div>
  <div class="meta">
    <div><strong>Relatório de Recuperação de Créditos</strong></div>
    <div>Empresa: ${company.name}</div>
    <div>CNPJ: ${company.cnpj}</div>
    <div>Regime: ${regimeLabel}</div>
    <div>Data: ${date}</div>
  </div>
</div>

<div class="summary">
  <div class="stat amber">
    <div class="value">R$ ${formatBRL(estimatedPisCofinsCredit)}</div>
    <div class="label">Crédito PIS/COFINS estimado</div>
  </div>
  <div class="stat blue">
    <div class="value">R$ ${formatBRL(estimatedIcmsCredit)}</div>
    <div class="label">Crédito ICMS estimado</div>
  </div>
  <div class="stat green">
    <div class="value">R$ ${formatBRL(totalEstimatedCredit)}</div>
    <div class="label">Total de créditos estimados</div>
  </div>
</div>

<div class="info-box">
  ⚠️ Os valores são <strong>estimativas indicativas</strong> calculadas com base nos dados das NF-es importadas. A recuperação efetiva de créditos tributários depende de levantamento detalhado com os documentos fiscais originais e análise do seu contador.
</div>

<h2>Metodologia de Cálculo</h2>
<table>
  <thead><tr><th>Crédito</th><th>Base de Cálculo</th><th>Taxa Aplicada</th><th>Estimativa</th></tr></thead>
  <tbody>
    <tr>
      <td>PIS/COFINS</td>
      <td>R$ ${formatBRL(totalValue)} (compras totais)</td>
      <td>${regime === "real" ? "9,25% × 70%" : regime === "presumido" ? "5,60% × 70%" : "9,25% × 50%"}</td>
      <td><strong>R$ ${formatBRL(estimatedPisCofinsCredit)}</strong></td>
    </tr>
    <tr>
      <td>ICMS</td>
      <td>R$ ${formatBRL(totalValue)} (compras totais)</td>
      <td>${regime === "real" ? "12% × 50%" : regime === "presumido" ? "12% × 30%" : "12% × 20%"}</td>
      <td><strong>R$ ${formatBRL(estimatedIcmsCredit)}</strong></td>
    </tr>
  </tbody>
</table>

<h2>Detalhes do Arquivo (${items.length} itens)</h2>
<table>
  <thead><tr><th>Produto</th><th>NCM</th><th>Valor Total</th></tr></thead>
  <tbody>
    ${items.slice(0, 30).map(item => `<tr>
      <td>${item.productName}</td>
      <td style="font-family:monospace">${item.ncmCurrent || "-"}</td>
      <td>R$ ${formatBRL(parseFloat(item.totalValue || "0"))}</td>
    </tr>`).join("")}
    ${items.length > 30 ? `<tr><td colspan="3" style="text-align:center;color:#999">... e mais ${items.length - 30} itens</td></tr>` : ""}
  </tbody>
</table>

<div class="footer">
  <p>Relatório gerado automaticamente por FiscalAI — ${new Date().toLocaleDateString("pt-BR")}</p>
  <p>Este relatório tem caráter informativo. Consulte seu contador para validação.</p>
</div>
</body>
</html>`;

      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(html);
    } catch (error) {
      console.error("Credits report error:", error);
      res.status(500).json({ message: "Erro ao gerar relatório" });
    }
  });

  app.get("/api/cnpj/:cnpj", requireAuth, async (req, res) => {
    try {
      const cnpj = req.params.cnpj.replace(/\D/g, "");
      if (cnpj.length !== 14) return res.status(400).json({ message: "CNPJ inválido" });
      const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, {
        headers: { "Accept": "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return res.status(404).json({ message: "CNPJ não encontrado" });
      const data = await response.json() as any;
      res.json({
        razaoSocial: data.razao_social || "",
        nomeFantasia: data.nome_fantasia || "",
        cnae: data.cnae_fiscal?.toString() || "",
        cnaeDescricao: data.cnae_fiscal_descricao || "",
        municipio: data.municipio || "",
        uf: data.uf || "",
        situacao: data.descricao_situacao_cadastral || "",
        porte: data.porte || "",
        naturezaJuridica: data.natureza_juridica || "",
      });
    } catch (error: any) {
      if (error?.name === "TimeoutError") return res.status(504).json({ message: "Timeout ao consultar CNPJ" });
      res.status(500).json({ message: "Erro ao consultar CNPJ" });
    }
  });

  app.post("/api/chat", requireAuth, async (req, res) => {
    try {
      const { messages, context } = req.body;
      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ message: "Mensagens inválidas" });
      }

      const companies = await storage.getCompaniesByUser(req.user!.id);
      const simulations = await storage.getRegimeSimulationsByUser(req.user!.id);

      const companiesContext = companies.length > 0
        ? companies.map(c => `- ${c.name} | Regime: ${c.regime || "não definido"} | CNAE: ${c.cnae || "N/A"} | UF: ${c.state || "N/A"}`).join("\n")
        : "Nenhuma empresa cadastrada ainda.";

      const simulationsContext = simulations.slice(0, 3).length > 0
        ? simulations.slice(0, 3).map(s => `- Simulação ${new Date(s.createdAt!).toLocaleDateString("pt-BR")}: Faturamento R$${parseFloat(s.annualRevenue).toLocaleString("pt-BR")} | Melhor regime: ${s.bestRegime} | Economia potencial: R$${parseFloat(s.potentialSaving || "0").toLocaleString("pt-BR")}`).join("\n")
        : "Nenhuma simulação realizada ainda.";

      const systemPrompt = `Você é o FiscalAI Assistant — um consultor tributário virtual especializado em impostos brasileiros para PMEs.

## DADOS DO USUÁRIO (${req.user!.name})

### Empresas cadastradas:
${companiesContext}

### Simulações recentes:
${simulationsContext}

## SEU CONHECIMENTO (2025/2026)

**Simples Nacional:** Limite R$4,8M/ano. Anexos I (comércio) a V (serviços intelectuais). Anexo IV: construção civil/limpeza/vigilância (CPP fora do DAS). Fator R ≥ 28% → Anexo III; < 28% → Anexo V. DAS dia 20 de cada mês.

**Lucro Presumido:** IRPJ 15% + adicional 10% (base trimestral > R$60k). CSLL 9%. Presunção IRPJ: 8% (comércio/indústria), 32% (serviços). Presunção CSLL: 12% (comércio/indústria), 32% (serviços). PIS/COFINS cumulativo: 3,65%. LC 224/2025: +10% presunção para receita > R$5M (desde jan/2026).

**Lucro Real:** IRPJ 15% + 10% adicional. CSLL 9%. PIS/COFINS não-cumulativo: 9,25% com créditos. Vantajoso quando margem < 8% (comércio) ou < 32% (serviços).

**Reforma Tributária 2026-2033:**
- 2026: Fase testes. Simples DISPENSADO de recolher IBS/CBS. Destacar informativamente nas notas.
- Até SET/2026: Simples pode optar pelo Regime Híbrido (IBS/CBS fora do DAS) — vantagem B2B
- 2027: CBS substitui PIS/COFINS. IPI zerado (exceto ZFM).
- 2029-2032: IBS substitui ICMS/ISS progressivamente.
- 2033: Sistema antigo extinto.

**Recuperação de créditos:**
- "Tese do Século" (STF RE 574.706): ICMS fora da base PIS/COFINS — Lucro Real
- Monofásicos: combustíveis (NCM 2710/2711), bebidas, higiene — revendedor não recolhe novamente
- ICMS-ST: restituição quando preço final < base ST
- Prazo prescricional: 5 anos retroativos (CTN arts. 165-168), corrigidos pela SELIC

**NCM:** 8 dígitos obrigatórios. Multa por erro: até 100% do valor. TIPI 2025 vigente.

**Prazos importantes:**
- PGDAS-D (Simples): dia 20 de cada mês
- DCTF (Presumido/Real): dia 15 do 2º mês seguinte
- ECF (Lucro Real): julho de cada ano
- Regime híbrido: decisão até setembro/2026 para valer em 2027

## ESTILO DE RESPOSTA
- Seja direto, objetivo e prático
- Use exemplos com números quando possível
- Mencione prazo e urgência quando relevante
- Sempre reforce que decisões importantes precisam de contador
- Responda em português brasileiro
- Máximo 300 palavras por resposta (seja conciso)`;

      const Anthropic = (await import("@anthropic-ai/sdk")).default;
      const client = new Anthropic({
        apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
      });

      const chatMessages = messages.map((m: any) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

      const response = await client.messages.create({
        model: "claude-haiku-4-5",
        max_tokens: 1024,
        system: systemPrompt,
        messages: chatMessages,
      });

      const reply = response.content[0].type === "text" ? response.content[0].text : "Não consegui processar sua pergunta.";
      res.json({ reply });
    } catch (error) {
      console.error("Chat error:", error);
      res.status(500).json({ message: "Erro no assistente" });
    }
  });

  app.post("/api/reforma2026/assess", requireAuth, async (req, res) => {
    try {
      const { annualRevenue, b2bPercentage, annualInsumos, sector, currentRegime, clientProfile } = req.body;
      const revenue = parseFloat(annualRevenue) || 0;
      const b2b = parseFloat(b2bPercentage) || 0;
      const insumos = parseFloat(annualInsumos) || 0;

      const b2bRevenue = revenue * (b2b / 100);
      const b2cRevenue = revenue * ((100 - b2b) / 100);

      const IBS_CBS_RATE_2027 = 0.0925;
      const SPLIT_PAYMENT_DAYS = 30;

      const creditValueToClients = b2bRevenue * IBS_CBS_RATE_2027;
      const creditOnInsumos = insumos * IBS_CBS_RATE_2027;
      const splitPaymentMonthly = (b2bRevenue / 12) * IBS_CBS_RATE_2027;
      const estimatedAdminCost = 4800;

      let recommendation: "hybrid" | "unified" | "migrate";
      let recommendationReason: string;
      let urgency: "high" | "medium" | "low";

      if (currentRegime !== "simples") {
        recommendation = "migrate";
        recommendationReason = `Você já está fora do Simples Nacional. No Lucro Presumido/Real, IBS e CBS já serão calculados no regime normal (não-cumulativo). Avalie se há oportunidade de aproveitar mais créditos de insumos.`;
        urgency = "medium";
      } else if (b2b >= 70) {
        recommendation = "hybrid";
        recommendationReason = `Com ${b2b}% de receita B2B, o regime híbrido é fortemente recomendado. Seus clientes empresas perderão o crédito integral de IBS/CBS se você ficar no Simples unificado — impactando sua competitividade a partir de 2027.`;
        urgency = "high";
      } else if (b2b >= 40) {
        recommendation = "hybrid";
        recommendationReason = `Com ${b2b}% de receita B2B, o regime híbrido provavelmente compensa. Analise se o custo administrativo adicional (≈R$${estimatedAdminCost.toLocaleString("pt-BR")}/ano) é menor que o valor dos créditos gerados para clientes.`;
        urgency = "high";
      } else {
        recommendation = "unified";
        recommendationReason = `Com ${b2b}% de receita B2B, a maioria dos seus clientes é consumidor final (B2C), que não aproveita crédito tributário. A complexidade do regime híbrido provavelmente não compensa para o seu perfil.`;
        urgency = "low";
      }

      const netAnnualBenefit = creditValueToClients + creditOnInsumos - estimatedAdminCost - (splitPaymentMonthly * 0.12);

      res.json({
        recommendation,
        recommendationReason,
        urgency,
        deadline: "Setembro de 2026",
        metrics: {
          creditValueToClients: creditValueToClients.toFixed(2),
          creditOnInsumos: creditOnInsumos.toFixed(2),
          splitPaymentMonthly: splitPaymentMonthly.toFixed(2),
          estimatedAdminCost: estimatedAdminCost.toFixed(2),
          netAnnualBenefit: netAnnualBenefit.toFixed(2),
          b2bRevenue: b2bRevenue.toFixed(2),
          b2cRevenue: b2cRevenue.toFixed(2),
          ibsCbsRate: (IBS_CBS_RATE_2027 * 100).toFixed(2),
        },
        timeline: [
          { date: "2026 (agora)", event: "Fase de testes — Simples dispensado de recolher IBS/CBS. Use para simular e decidir.", status: "current" },
          { date: "Setembro/2026", event: "PRAZO FINAL para optar pelo Regime Híbrido e valer em 2027.", status: "deadline" },
          { date: "2027", event: "CBS substitui PIS/Cofins. IPI zerado. Simples começa a destacar IBS/CBS.", status: "future" },
          { date: "2029-2032", event: "IBS substitui ICMS/ISS progressivamente (alíquota IBS cresce de 10% a 100%).", status: "future" },
          { date: "2033", event: "Extinção do sistema antigo. IVA Dual em plena vigência.", status: "future" },
        ],
      });
    } catch (error) {
      console.error("Reforma2026 assessment error:", error);
      res.status(500).json({ message: "Erro ao calcular avaliação" });
    }
  });

  return httpServer;
}
