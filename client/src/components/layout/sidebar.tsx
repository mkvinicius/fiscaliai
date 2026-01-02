import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Package, 
  ArrowRightLeft, 
  ShoppingCart, 
  FileText, 
  MessageSquare, 
  Settings, 
  Users, 
  CreditCard,
  BarChart3,
  Truck,
  Building2,
  LogOut
} from "lucide-react";
import { useApp } from "@/lib/store";

export function Sidebar() {
  const [location] = useLocation();
  const { getCurrentOrg, logout } = useApp();
  const org = getCurrentOrg();
  const isBuyer = org?.type === 'buyer';

  const buyerLinks = [
    { href: "/app/buyer/dashboard", label: "Painel", icon: LayoutDashboard },
    { href: "/app/buyer/analytics", label: "Análises", icon: BarChart3 },
    { href: "/app/buyer/products", label: "Produtos", icon: Package },
    { href: "/app/buyer/movements", label: "Estoque", icon: ArrowRightLeft },
    { href: "/app/buyer/rfqs", label: "Cotações (RFQs)", icon: FileText },
    { href: "/app/buyer/orders", label: "Pedidos de Compra", icon: ShoppingCart },
    { href: "/app/buyer/suppliers", label: "Fornecedores", icon: Truck },
    { href: "/app/buyer/messages", label: "Mensagens", icon: MessageSquare },
  ];

  const supplierLinks = [
    { href: "/app/supplier/dashboard", label: "Painel", icon: LayoutDashboard },
    { href: "/app/supplier/rfqs", label: "Caixa de Entrada", icon: FileText },
    { href: "/app/supplier/quotes", label: "Minhas Cotações", icon: FileText },
    { href: "/app/supplier/orders", label: "Pedidos de Venda", icon: ShoppingCart },
    { href: "/app/supplier/customers", label: "Clientes", icon: Users },
    { href: "/app/supplier/messages", label: "Mensagens", icon: MessageSquare },
  ];

  const links = isBuyer ? buyerLinks : supplierLinks;

  return (
    <div className="h-screen w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col fixed left-0 top-0 z-20">
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-2 font-display font-bold text-xl tracking-tight">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground">
            H
          </div>
          Hub pedidos
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        <div className="px-3 mb-2 text-xs font-semibold uppercase text-sidebar-foreground/50 tracking-wider">
          WORKSPACE {org?.type === 'buyer' ? 'COMPRADOR' : 'FORNECEDOR'}
        </div>
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = location.startsWith(link.href);
          return (
            <Link key={link.href} href={link.href}>
              <a className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}>
                <Icon size={18} />
                {link.label}
              </a>
            </Link>
          );
        })}

        <div className="mt-8 px-3 mb-2 text-xs font-semibold uppercase text-sidebar-foreground/50 tracking-wider">
          Organização
        </div>
        <Link href={`/app/${org?.type}/settings`}>
          <a className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors">
            <Settings size={18} />
            Configurações
          </a>
        </Link>
        <Link href={`/app/${org?.type}/members`}>
          <a className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors">
            <Users size={18} />
            Membros
          </a>
        </Link>
        {isBuyer && (
          <Link href="/app/buyer/billing">
            <a className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors">
              <CreditCard size={18} />
              Faturamento
            </a>
          </Link>
        )}
      </div>

      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3 mb-4 px-2">
          <div className="w-8 h-8 rounded-full bg-sidebar-accent flex items-center justify-center text-sm font-medium">
            {org?.name.charAt(0)}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-medium truncate">{org?.name}</p>
            <p className="text-xs text-sidebar-foreground/50 truncate capitalize">
              {org?.type === 'buyer' ? 'Comprador' : 'Fornecedor'}
            </p>
          </div>
        </div>
        <button 
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-sidebar-foreground/70 hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <LogOut size={16} />
          Sair
        </button>
      </div>
    </div>
  );
}
