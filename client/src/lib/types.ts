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

// New Entity: RFQ Invite
// Tracks the lifecycle of a supplier invitation independently of the quote
export interface RFQInvite {
  id: string;
  rfqId: string;
  supplierOrgId: string;
  status: 'pending' | 'viewed' | 'declined' | 'quoted';
  sentAt: string;
  viewedAt?: string;
}

export interface RFQ {
  id: string;
  orgId: string; // Buyer Org
  title: string;
  status: 'draft' | 'open' | 'closed' | 'awarded';
  dueDate: string;
  createdAt: string;
  items: RFQItem[];
  // supplierIds removed in favor of RFQInvite entity relation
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

// Strict typing for Order Items
export interface OrderItem {
  productId: string; // ID from the supplier's catalog (if mapped) or buyer's catalog
  productName: string; // Snapshot of name at time of purchase
  quantity: number;
  unitPrice: number;
  total: number;
  unit: string;
}

export interface PurchaseOrder {
  id: string;
  buyerOrgId: string;
  supplierOrgId: string;
  rfqId?: string;
  quoteId?: string;
  status: 'pending' | 'accepted' | 'in_delivery' | 'delivered' | 'canceled';
  items: OrderItem[]; // Replaced any[] with OrderItem[]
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
