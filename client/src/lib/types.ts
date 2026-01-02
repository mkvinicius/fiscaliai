export type Role = 
  | 'buyer_owner' | 'buyer_admin' | 'buyer_operator' | 'buyer_viewer'
  | 'supplier_owner' | 'supplier_sales' | 'supplier_viewer';

export type OrgType = 'buyer' | 'supplier';

export interface Org {
  id: string;
  name: string;
  cnpj: string;
  type: OrgType;
  currency: string;
  locale: string;
  referralCode?: string; // For suppliers
}

export interface User {
  id: string;
  email: string;
  name: string;
  currentOrgId: string;
  roles: Record<string, Role>; // orgId -> Role
}

export interface Product {
  id: string;
  orgId: string;
  name: string;
  sku: string;
  description?: string;
  unit: string;
  minQty: number;
  targetQty: number;
  currentQty: number;
  price?: number;
}

export interface StockMovement {
  id: string;
  orgId: string;
  productId: string;
  type: 'IN' | 'OUT' | 'ADJUST' | 'COUNT';
  quantity: number;
  date: string;
  notes?: string;
}

export interface RFQItem {
  id: string;
  productId: string;
  quantity: number;
  unit: string;
  notes?: string;
}

export interface RFQ {
  id: string;
  orgId: string; // Buyer Org
  title: string;
  status: 'draft' | 'open' | 'closed' | 'awarded';
  dueDate: string;
  createdAt: string;
  items: RFQItem[];
  supplierIds: string[]; // Invited suppliers
}

export interface QuoteItem {
  rfqItemId: string;
  price: number;
  leadTime?: string;
  notes?: string;
}

export interface Quote {
  id: string;
  rfqId: string;
  supplierOrgId: string;
  status: 'draft' | 'submitted' | 'accepted' | 'declined';
  items: QuoteItem[];
  totalAmount: number;
  paymentTerms?: string;
  freightCost?: number;
  submittedAt?: string;
}

export interface PurchaseOrder {
  id: string;
  buyerOrgId: string;
  supplierOrgId: string;
  rfqId?: string;
  quoteId?: string;
  status: 'pending' | 'accepted' | 'in_delivery' | 'delivered' | 'canceled';
  items: any[];
  totalAmount: number;
  createdAt: string;
  history: { status: string; date: string; userId: string }[];
}

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  content: string;
  attachments?: { name: string; url: string }[];
  createdAt: string;
}

export interface Thread {
  id: string;
  buyerOrgId: string;
  supplierOrgId: string;
  contextType: 'general' | 'rfq' | 'po';
  contextId?: string;
  lastMessageAt: string;
}
