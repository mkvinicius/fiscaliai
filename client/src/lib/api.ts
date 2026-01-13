import type { User, Org, Product, RFQ, Quote, PurchaseOrder } from './types';

const API_BASE = '/api';

export interface AuthResponse {
  user: User;
  org: Org;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  orgName: string;
  cnpj: string;
  orgType: 'buyer' | 'supplier';
  referralCode?: string;
}

class ApiService {
  private async request<T>(url: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE}${url}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      credentials: 'include', // Important for sessions
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Erro no servidor' }));
      throw new Error(error.message || 'Erro no servidor');
    }

    return response.json();
  }

  // Authentication
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async register(data: RegisterData): Promise<AuthResponse> {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async logout(): Promise<void> {
    return this.request('/auth/logout', { method: 'POST' });
  }

  async getCurrentUser(): Promise<AuthResponse> {
    return this.request('/auth/me');
  }

  async switchOrg(orgId: string): Promise<{ org: Org }> {
    return this.request(`/auth/switch-org/${orgId}`, { method: 'POST' });
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return this.request('/products');
  }

  async createProduct(product: Omit<Product, 'id' | 'orgId'>): Promise<Product> {
    return this.request('/products', {
      method: 'POST',
      body: JSON.stringify(product),
    });
  }

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
    return this.request(`/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async deleteProduct(id: string): Promise<void> {
    return this.request(`/products/${id}`, { method: 'DELETE' });
  }

  // RFQs
  async getRfqs(): Promise<RFQ[]> {
    return this.request('/rfqs');
  }

  async getRfqDetail(id: string): Promise<RFQ> {
    return this.request(`/rfqs/${id}`);
  }

  async createRfq(data: {
    title: string;
    dueDate: string;
    items: any[];
    supplierIds?: string[];
  }): Promise<RFQ> {
    return this.request('/rfqs', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateRfqStatus(id: string, status: string): Promise<void> {
    return this.request(`/rfqs/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  // Quotes
  async getQuotesByRfq(rfqId: string): Promise<Quote[]> {
    return this.request(`/quotes/rfq/${rfqId}`);
  }

  async createQuote(data: {
    rfqId: string;
    items: any[];
    paymentTerms?: string;
    freightCost?: number;
  }): Promise<Quote> {
    return this.request('/quotes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async submitQuote(id: string): Promise<void> {
    return this.request(`/quotes/${id}/submit`, { method: 'PATCH' });
  }

  // Purchase Orders
  async getOrders(): Promise<PurchaseOrder[]> {
    return this.request('/orders');
  }

  async getOrderDetail(id: string): Promise<PurchaseOrder> {
    return this.request(`/orders/${id}`);
  }

  async getBuyerOrderDetail(id: string): Promise<{
    order: PurchaseOrder;
    buyerOrg: any;
    supplierOrg: any;
  }> {
    return this.request(`/buyer/orders/${id}`);
  }

  async createOrder(data: {
    supplierOrgId: string;
    rfqId?: string;
    quoteId?: string;
    items: any[];
    totalAmount: number;
  }): Promise<PurchaseOrder> {
    return this.request('/orders', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateOrderStatus(id: string, status: string): Promise<void> {
    return this.request(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  // Stock Movements
  async getMovements(): Promise<any[]> {
    return this.request<any[]>('/movements').catch(() => []);
  }

  async createMovement(data: { productId: string; type: 'in' | 'out'; quantity: number; reason: string }): Promise<any> {
    return this.request('/movements', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Analytics
  async getAnalytics(): Promise<any> {
    return this.request('/buyer/analytics');
  }

  // Organizations
  async getSuppliers(): Promise<Org[]> {
    return this.request('/suppliers');
  }

  // Referrals (for suppliers)
  async getReferralProfile(): Promise<{
    id: string;
    code: string;
    totalCredits: string;
    isActive: string;
    createdAt: string;
  }> {
    return this.request('/referral/profile');
  }

  async getReferralRegistrations(): Promise<Array<{
    id: string;
    buyerOrgId: string;
    buyerOrgName: string;
    buyerOrgCnpj: string;
    bonusAmount: string;
    createdAt: string;
  }>> {
    return this.request('/referral/registrations');
  }

  async getReferralCredits(): Promise<{
    totalCredits: string;
    bonusPerReferral: string;
  }> {
    return this.request('/referral/credits');
  }

  async validateReferralCode(code: string): Promise<{
    valid: boolean;
    supplierName?: string;
  }> {
    return this.request(`/referral/validate/${code}`);
  }

  // Quick RFQ - criar RFQ a partir de texto colado
  async createQuickRfq(data: {
    title?: string;
    rawText: string;
    dueDate?: string;
    invitedSupplierOrgIds?: string[];
  }): Promise<{
    rfqId: string;
    createdCount: number;
    warnings: string[];
    parsedItems: { name: string; quantity: number; unit: string }[];
  }> {
    return this.request('/rfqs/quick', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Convidar fornecedores para RFQ existente
  async inviteSuppliersToRfq(rfqId: string, supplierOrgIds: string[]): Promise<{
    message: string;
    invitedCount: number;
    skippedCount: number;
  }> {
    return this.request(`/rfqs/${rfqId}/invite`, {
      method: 'POST',
      body: JSON.stringify({ supplierOrgIds }),
    });
  }

  // Análise comparativa de cotações
  async getRfqAnalysis(rfqId: string): Promise<{
    rfqId: string;
    items: any[];
    suggestedOrders: any[];
    summary: {
      suppliersResponded: number;
      itemsQuotedPercent: number;
      grandTotalBest: string;
    };
  }> {
    return this.request(`/rfqs/${rfqId}/analysis`);
  }

  // Gerar pedidos a partir da análise
  async generateOrdersFromRfq(rfqId: string): Promise<{
    message: string;
    orders: { orderId: string; supplierOrgId: string; totalAmount: string; itemsCount: number }[];
  }> {
    return this.request(`/rfqs/${rfqId}/generate-orders`, {
      method: 'POST',
    });
  }

  // Enviar pedido (marcar como enviado)
  async sendOrder(orderId: string): Promise<{
    message: string;
    orderId: string;
    supplierName: string;
    copyText: string;
  }> {
    return this.request(`/orders/${orderId}/send`, {
      method: 'POST',
    });
  }

  // Supplier RFQs
  async getSupplierRfqs(): Promise<any[]> {
    return this.request('/supplier/rfqs');
  }

  // Supplier Quote Submit
  async getSupplierRfqDetail(rfqId: string): Promise<any> {
    return this.request(`/supplier/rfqs/${rfqId}`);
  }
}

export const api = new ApiService();
