import type { User, Company, NfeUpload, NfeItem, RegimeSimulation, DashboardStats } from './types';

const API_BASE = '/api';

class ApiService {
  private async request<T>(url: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE}${url}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Erro no servidor' }));
      throw new Error(error.message || 'Erro no servidor');
    }

    return response.json();
  }

  async login(email: string, password: string): Promise<{ user: User }> {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(name: string, email: string, password: string): Promise<{ user: User }> {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  }

  async logout(): Promise<void> {
    return this.request('/auth/logout', { method: 'POST' });
  }

  async getCurrentUser(): Promise<{ user: User }> {
    return this.request('/auth/me');
  }

  async getCompanies(): Promise<Company[]> {
    return this.request('/companies');
  }

  async createCompany(data: Partial<Company>): Promise<Company> {
    return this.request('/companies', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCompany(id: string, data: Partial<Company>): Promise<Company> {
    return this.request(`/companies/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteCompany(id: string): Promise<void> {
    return this.request(`/companies/${id}`, { method: 'DELETE' });
  }

  async uploadNfe(companyId: string, file: File): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('companyId', companyId);

    const response = await fetch(`${API_BASE}/nfe/upload`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Erro no upload' }));
      throw new Error(error.message);
    }

    return response.json();
  }

  async getNfeUploads(companyId: string): Promise<NfeUpload[]> {
    return this.request(`/nfe/uploads/${companyId}`);
  }

  async getNfeItems(uploadId: string): Promise<{ upload: NfeUpload; items: NfeItem[] }> {
    return this.request(`/nfe/items/${uploadId}`);
  }

  async simulateRegime(data: {
    annualRevenue: number;
    annualPayroll: number;
    annualExpenses: number;
    sector: string;
    currentRegime: string;
    clientProfile?: string;
    companyId?: string;
  }): Promise<any> {
    return this.request('/simulator/regime', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async analyzeCredits(data: {
    companyId: string;
    uploadId: string;
    currentRegime: string;
    clientProfile?: string;
  }): Promise<any> {
    return this.request('/creditos/analyze', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getSimulationHistory(): Promise<RegimeSimulation[]> {
    return this.request('/simulator/history');
  }

  async getDashboard(): Promise<{ stats: DashboardStats; companies: Company[]; recentSimulations: RegimeSimulation[] }> {
    return this.request('/dashboard');
  }

  async createCheckout(plan: string): Promise<{ url: string }> {
    return this.request('/stripe/create-checkout', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    });
  }

  async openBillingPortal(): Promise<{ url: string }> {
    return this.request('/stripe/portal', { method: 'POST' });
  }

  async getSubscriptionStatus(): Promise<{ plan: string; subscriptionStatus: string | null; hasStripeCustomer: boolean }> {
    return this.request('/stripe/status');
  }

  getAuditReportUrl(uploadId: string): string {
    return `/api/reports/audit/${uploadId}`;
  }

  async lookupCnpj(cnpj: string): Promise<{
    razaoSocial: string; nomeFantasia: string; cnae: string; cnaeDescricao: string;
    municipio: string; uf: string; situacao: string; porte: string; naturezaJuridica: string;
  }> {
    return this.request(`/cnpj/${cnpj.replace(/\D/g, "")}`);
  }

  async chat(messages: { role: "user" | "assistant"; content: string }[]): Promise<{ reply: string }> {
    return this.request('/chat', {
      method: 'POST',
      body: JSON.stringify({ messages }),
    });
  }

  async assessReforma2026(data: {
    annualRevenue: string;
    annualInsumos: string;
    b2bPercentage: number;
    sector: string;
    currentRegime: string;
  }): Promise<any> {
    return this.request('/reforma2026/assess', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}

export const api = new ApiService();
