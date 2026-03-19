import { 
  users, companies, nfeUploads, nfeItems, regimeSimulations,
  type User, type InsertUser,
  type Company, type InsertCompany,
  type NfeUpload, type InsertNfeUpload,
  type NfeItem, type InsertNfeItem,
  type RegimeSimulation, type InsertRegimeSimulation
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;

  getCompany(id: string): Promise<Company | undefined>;
  getCompaniesByUser(userId: string): Promise<Company[]>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: string, updates: Partial<Company>): Promise<Company>;
  deleteCompany(id: string): Promise<void>;

  createNfeUpload(upload: InsertNfeUpload): Promise<NfeUpload>;
  getNfeUpload(id: string): Promise<NfeUpload | undefined>;
  getNfeUploadsByCompany(companyId: string): Promise<NfeUpload[]>;
  updateNfeUpload(id: string, updates: Partial<NfeUpload>): Promise<NfeUpload>;

  createNfeItem(item: InsertNfeItem): Promise<NfeItem>;
  createNfeItems(items: InsertNfeItem[]): Promise<NfeItem[]>;
  getNfeItemsByUpload(uploadId: string): Promise<NfeItem[]>;
  getNfeItemsByCompany(companyId: string): Promise<NfeItem[]>;

  createRegimeSimulation(sim: InsertRegimeSimulation): Promise<RegimeSimulation>;
  getRegimeSimulation(id: string): Promise<RegimeSimulation | undefined>;
  getRegimeSimulationsByUser(userId: string): Promise<RegimeSimulation[]>;

  getDashboardStats(userId: string): Promise<{
    totalCompanies: number;
    totalUploads: number;
    totalIssues: number;
    totalSavings: string;
    totalSimulations: number;
  }>;

  getUserByStripeCustomerId(customerId: string): Promise<User | undefined>;
  getUserByResetToken(token: string): Promise<User | undefined>;
  setResetToken(userId: string, token: string, expiry: Date): Promise<void>;
  clearResetToken(userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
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

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user;
  }

  async getCompany(id: string): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.id, id));
    return company || undefined;
  }

  async getCompaniesByUser(userId: string): Promise<Company[]> {
    return await db.select().from(companies).where(eq(companies.userId, userId)).orderBy(desc(companies.createdAt));
  }

  async createCompany(company: InsertCompany): Promise<Company> {
    const [newCompany] = await db.insert(companies).values(company).returning();
    return newCompany;
  }

  async updateCompany(id: string, updates: Partial<Company>): Promise<Company> {
    const [updated] = await db.update(companies).set(updates).where(eq(companies.id, id)).returning();
    return updated;
  }

  async deleteCompany(id: string): Promise<void> {
    await db.delete(companies).where(eq(companies.id, id));
  }

  async createNfeUpload(upload: InsertNfeUpload): Promise<NfeUpload> {
    const [newUpload] = await db.insert(nfeUploads).values(upload).returning();
    return newUpload;
  }

  async getNfeUpload(id: string): Promise<NfeUpload | undefined> {
    const [upload] = await db.select().from(nfeUploads).where(eq(nfeUploads.id, id));
    return upload || undefined;
  }

  async getNfeUploadsByCompany(companyId: string): Promise<NfeUpload[]> {
    return await db.select().from(nfeUploads).where(eq(nfeUploads.companyId, companyId)).orderBy(desc(nfeUploads.createdAt));
  }

  async updateNfeUpload(id: string, updates: Partial<NfeUpload>): Promise<NfeUpload> {
    const [updated] = await db.update(nfeUploads).set(updates).where(eq(nfeUploads.id, id)).returning();
    return updated;
  }

  async createNfeItem(item: InsertNfeItem): Promise<NfeItem> {
    const [newItem] = await db.insert(nfeItems).values(item).returning();
    return newItem;
  }

  async createNfeItems(items: InsertNfeItem[]): Promise<NfeItem[]> {
    if (items.length === 0) return [];
    return await db.insert(nfeItems).values(items).returning();
  }

  async getNfeItemsByUpload(uploadId: string): Promise<NfeItem[]> {
    return await db.select().from(nfeItems).where(eq(nfeItems.uploadId, uploadId));
  }

  async getNfeItemsByCompany(companyId: string): Promise<NfeItem[]> {
    return await db.select().from(nfeItems).where(eq(nfeItems.companyId, companyId));
  }

  async createRegimeSimulation(sim: InsertRegimeSimulation): Promise<RegimeSimulation> {
    const [newSim] = await db.insert(regimeSimulations).values(sim).returning();
    return newSim;
  }

  async getRegimeSimulation(id: string): Promise<RegimeSimulation | undefined> {
    const [sim] = await db.select().from(regimeSimulations).where(eq(regimeSimulations.id, id));
    return sim || undefined;
  }

  async getRegimeSimulationsByUser(userId: string): Promise<RegimeSimulation[]> {
    return await db.select().from(regimeSimulations).where(eq(regimeSimulations.userId, userId)).orderBy(desc(regimeSimulations.createdAt));
  }

  async getDashboardStats(userId: string): Promise<{
    totalCompanies: number;
    totalUploads: number;
    totalIssues: number;
    totalSavings: string;
    totalSimulations: number;
  }> {
    const userCompanies = await this.getCompaniesByUser(userId);
    const companyIds = userCompanies.map(c => c.id);
    
    let totalUploads = 0;
    let totalIssues = 0;
    let totalSavings = 0;

    for (const companyId of companyIds) {
      const uploads = await this.getNfeUploadsByCompany(companyId);
      totalUploads += uploads.length;
      for (const upload of uploads) {
        totalIssues += upload.issuesFound || 0;
        totalSavings += parseFloat(upload.potentialSavings || "0");
      }
    }

    const simulations = await this.getRegimeSimulationsByUser(userId);

    return {
      totalCompanies: userCompanies.length,
      totalUploads,
      totalIssues,
      totalSavings: totalSavings.toFixed(2),
      totalSimulations: simulations.length,
    };
  }

  async getUserByStripeCustomerId(customerId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.stripeCustomerId, customerId));
    return user || undefined;
  }

  async getUserByResetToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.resetToken, token));
    return user || undefined;
  }

  async setResetToken(userId: string, token: string, expiry: Date): Promise<void> {
    await db.update(users).set({ resetToken: token, resetTokenExpiry: expiry }).where(eq(users.id, userId));
  }

  async clearResetToken(userId: string): Promise<void> {
    await db.update(users).set({ resetToken: null, resetTokenExpiry: null }).where(eq(users.id, userId));
  }
}

export const storage = new DatabaseStorage();
