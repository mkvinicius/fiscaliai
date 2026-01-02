import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Org, Product, StockMovement, RFQ, Quote, PurchaseOrder, Message, Thread, Role, RFQInvite, OrderItem } from './types';
import { useToast } from '@/hooks/use-toast';

// Initial Mock Data
const INITIAL_ORGS: Org[] = [
  { id: 'org-1', name: 'Acme Corp (Comprador)', cnpj: '12.345.678/0001-90', type: 'buyer', currency: 'BRL', locale: 'pt-BR' },
  { id: 'org-2', name: 'Global Supplies (Fornecedor)', cnpj: '98.765.432/0001-10', type: 'supplier', currency: 'BRL', locale: 'pt-BR', referralCode: 'SUPPLY10' },
  { id: 'org-3', name: 'Fast Parts Ltda (Fornecedor)', cnpj: '11.222.333/0001-11', type: 'supplier', currency: 'BRL', locale: 'pt-BR' },
];

const INITIAL_USERS: User[] = [
  { 
    id: 'user-1', 
    email: 'buyer@acme.com', 
    name: 'Alice Compradora', 
    currentOrgId: 'org-1',
    roles: { 'org-1': 'buyer_owner' }
  },
  { 
    id: 'user-2', 
    email: 'sales@global.com', 
    name: 'Roberto Vendas', 
    currentOrgId: 'org-2',
    roles: { 'org-2': 'supplier_owner' }
  }
];

const INITIAL_PRODUCTS: Product[] = [
  { id: 'prod-1', orgId: 'org-1', name: 'Tubo de Aço 10mm', sku: 'SP-10', unit: 'm', minQty: 100, targetQty: 500, currentQty: 120, price: 50 },
  { id: 'prod-2', orgId: 'org-1', name: 'Fio de Cobre', sku: 'CW-05', unit: 'kg', minQty: 50, targetQty: 200, currentQty: 20, price: 150 },
];

interface AppState {
  users: User[];
  orgs: Org[];
  products: Product[];
  movements: StockMovement[];
  rfqs: RFQ[];
  rfqInvites: RFQInvite[]; // New state for invites
  quotes: Quote[];
  orders: PurchaseOrder[];
  threads: Thread[];
  messages: Message[];
  currentUser: User | null;
}

interface AppContextType extends AppState {
  login: (email: string) => void;
  logout: () => void;
  switchOrg: (orgId: string) => void;
  
  // Actions
  addProduct: (product: Product) => void;
  addMovement: (movement: StockMovement) => void;
  createRFQ: (rfq: RFQ, supplierIds: string[]) => void; // Updated signature
  submitQuote: (quote: Quote) => void;
  createOrder: (order: PurchaseOrder) => void;
  updateOrderStatus: (orderId: string, status: PurchaseOrder['status']) => void;
  sendMessage: (message: Message) => void;
  markInviteViewed: (rfqId: string, supplierOrgId: string) => void; // New action
  
  // Helpers
  getCurrentOrg: () => Org | undefined;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  
  // Initialize state
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('procureflow_db');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Ensure rfqInvites exists for migrated data
      return { ...parsed, rfqInvites: parsed.rfqInvites || [] };
    }
    return {
      users: INITIAL_USERS,
      orgs: INITIAL_ORGS,
      products: INITIAL_PRODUCTS,
      movements: [],
      rfqs: [],
      rfqInvites: [],
      quotes: [],
      orders: [],
      threads: [],
      messages: [],
      currentUser: null,
    };
  });

  // Persistence
  useEffect(() => {
    localStorage.setItem('procureflow_db', JSON.stringify(state));
  }, [state]);

  const login = (email: string) => {
    const user = state.users.find(u => u.email === email);
    if (user) {
      setState(prev => ({ ...prev, currentUser: user }));
      toast({ title: "Bem-vindo de volta!", description: `Logado como ${user.name}` });
    } else {
      toast({ title: "Falha no Login", description: "Usuário não encontrado.", variant: "destructive" });
    }
  };

  const logout = () => {
    setState(prev => ({ ...prev, currentUser: null }));
    window.location.href = '/';
  };

  const switchOrg = (orgId: string) => {
    if (!state.currentUser) return;
    if (state.currentUser.roles[orgId]) {
      setState(prev => ({
        ...prev,
        currentUser: { ...prev.currentUser!, currentOrgId: orgId }
      }));
      toast({ title: "Organização Alternada" });
    }
  };

  const getCurrentOrg = () => {
    return state.orgs.find(o => o.id === state.currentUser?.currentOrgId);
  };

  // --- Actions ---

  const addProduct = (product: Product) => {
    // 4. Validation: Check for duplicate SKU in same Org
    const exists = state.products.some(p => 
      p.orgId === product.orgId && 
      p.sku.toLowerCase() === product.sku.toLowerCase()
    );

    if (exists) {
      toast({ 
        title: "Erro ao criar produto", 
        description: `O SKU '${product.sku}' já existe nesta organização.`, 
        variant: "destructive" 
      });
      return; // Block creation
    }

    setState(prev => ({ ...prev, products: [...prev.products, product] }));
    toast({ title: "Produto Criado" });
  };

  const addMovement = (movement: StockMovement) => {
    setState(prev => {
      const products = prev.products.map(p => {
        if (p.id === movement.productId) {
          let newQty = p.currentQty;
          if (movement.type === 'IN') newQty += movement.quantity;
          if (movement.type === 'OUT') newQty -= movement.quantity;
          if (movement.type === 'ADJUST' || movement.type === 'COUNT') newQty = movement.quantity;
          return { ...p, currentQty: newQty };
        }
        return p;
      });
      return { ...prev, movements: [...prev.movements, movement], products };
    });
    toast({ title: "Estoque Atualizado" });
  };

  const createRFQ = (rfq: RFQ, supplierIds: string[]) => {
    // 3. Invites: Create invite records for each supplier
    const invites: RFQInvite[] = supplierIds.map((supplierId, idx) => ({
      id: `invite-${Date.now()}-${idx}`,
      rfqId: rfq.id,
      supplierOrgId: supplierId,
      status: 'pending',
      sentAt: new Date().toISOString()
    }));

    setState(prev => ({ 
      ...prev, 
      rfqs: [...prev.rfqs, rfq],
      rfqInvites: [...prev.rfqInvites, ...invites]
    }));
    toast({ title: "RFQ Enviada", description: `Enviada para ${supplierIds.length} fornecedores` });
  };

  const markInviteViewed = (rfqId: string, supplierOrgId: string) => {
    setState(prev => ({
      ...prev,
      rfqInvites: prev.rfqInvites.map(invite => {
        if (invite.rfqId === rfqId && invite.supplierOrgId === supplierOrgId && invite.status === 'pending') {
          return { ...invite, status: 'viewed', viewedAt: new Date().toISOString() };
        }
        return invite;
      })
    }));
  };

  const submitQuote = (quote: Quote) => {
    setState(prev => ({ 
      ...prev, 
      quotes: [...prev.quotes, quote],
      // Update invite status to quoted
      rfqInvites: prev.rfqInvites.map(inv => 
        inv.rfqId === quote.rfqId && inv.supplierOrgId === quote.supplierOrgId 
          ? { ...inv, status: 'quoted' } 
          : inv
      )
    }));
    toast({ title: "Cotação Enviada" });
  };

  const createOrder = (order: PurchaseOrder) => {
    setState(prev => ({ ...prev, orders: [...prev.orders, order] }));
    toast({ title: "Pedido Criado" });
  };

  const updateOrderStatus = (orderId: string, status: PurchaseOrder['status']) => {
     setState(prev => ({
       ...prev,
       orders: prev.orders.map(o => o.id === orderId ? { 
         ...o, 
         status, 
         history: [...o.history, { status, date: new Date().toISOString(), userId: prev.currentUser?.id || 'sys' }] 
       } : o)
     }));
     toast({ title: `Pedido ${status}` });
  };

  const sendMessage = (message: Message) => {
    setState(prev => ({ ...prev, messages: [...prev.messages, message] }));
  };

  return (
    <AppContext.Provider value={{
      ...state,
      login,
      logout,
      switchOrg,
      getCurrentOrg,
      addProduct,
      addMovement,
      createRFQ,
      submitQuote,
      createOrder,
      updateOrderStatus,
      sendMessage,
      markInviteViewed
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
