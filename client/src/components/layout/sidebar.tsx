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
  LogOut,
  ChevronRight,
  Sparkles
} from "lucide-react";
import { useApp } from "@/lib/store";

export function Sidebar() {
  const [location] = useLocation();
  const { currentOrg, logout } = useApp();
  const isBuyer = currentOrg?.type === 'buyer';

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
    <aside className="h-screen w-72 bg-sidebar text-sidebar-foreground flex flex-col fixed left-0 top-0 z-30 border-r border-sidebar-border/50">
      <div className="p-6 border-b border-sidebar-border/50">
        <Link href={isBuyer ? "/app/buyer/dashboard" : "/app/supplier/dashboard"}>
          <div className="flex items-center gap-3 group cursor-pointer">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-primary-foreground font-bold text-lg shadow-lg shadow-primary/25 transition-transform group-hover:scale-105">
                H
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-success border-2 border-sidebar" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg tracking-tight text-sidebar-foreground">Hub Pedidos</h1>
              <p className="text-xs text-sidebar-foreground/50 font-medium">Plataforma B2B</p>
            </div>
          </div>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto py-6 px-4 space-y-6 scrollbar-thin">
        <div>
          <div className="px-3 mb-3 flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase text-sidebar-foreground/40 tracking-widest">
              {isBuyer ? 'Área do Comprador' : 'Área do Fornecedor'}
            </span>
            <div className="flex-1 h-px bg-sidebar-border/50" />
          </div>
          <nav className="space-y-1">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = location === link.href || (link.href !== "/" && location.startsWith(link.href));
              return (
                <Link key={link.href} href={link.href}>
                  <div className={cn(
                    "group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer",
                    isActive 
                      ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-lg shadow-primary/20" 
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  )}>
                    <Icon className={cn(
                      "h-[18px] w-[18px] transition-transform duration-200",
                      isActive ? "" : "group-hover:scale-110"
                    )} />
                    <span className="flex-1">{link.label}</span>
                    {isActive && <ChevronRight className="h-4 w-4 opacity-50" />}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="px-3 mb-3 flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase text-sidebar-foreground/40 tracking-widest">
              Organização
            </span>
            <div className="flex-1 h-px bg-sidebar-border/50" />
          </div>
          <nav className="space-y-1">
            <Link href={`/app/${currentOrg?.type}/settings`}>
              <div className="group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all duration-200 cursor-pointer">
                <Settings className="h-[18px] w-[18px] group-hover:rotate-45 transition-transform duration-300" />
                <span>Configurações</span>
              </div>
            </Link>
            <Link href={`/app/${currentOrg?.type}/members`}>
              <div className="group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all duration-200 cursor-pointer">
                <Users className="h-[18px] w-[18px] group-hover:scale-110 transition-transform duration-200" />
                <span>Membros</span>
              </div>
            </Link>
            {isBuyer && (
              <Link href="/app/buyer/billing">
                <div className="group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all duration-200 cursor-pointer">
                  <CreditCard className="h-[18px] w-[18px] group-hover:scale-110 transition-transform duration-200" />
                  <span>Faturamento</span>
                </div>
              </Link>
            )}
          </nav>
        </div>

        {!isBuyer && (
          <div className="mx-1 p-4 rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent border border-primary/20">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold text-primary">Indique e Ganhe</span>
            </div>
            <p className="text-xs text-sidebar-foreground/70 mb-3 leading-relaxed">
              Ganhe R$ 199,90 por cada comprador que se cadastrar com seu código!
            </p>
            <Link href="/app/supplier/dashboard">
              <div className="text-xs font-medium text-primary hover:underline cursor-pointer">
                Ver meu código →
              </div>
            </Link>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-sidebar-border/50">
        <div className="flex items-center gap-3 mb-4 p-3 rounded-xl bg-sidebar-accent/50">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sidebar-accent to-sidebar-border flex items-center justify-center text-sm font-bold text-sidebar-foreground">
              {currentOrg?.name.charAt(0).toUpperCase()}
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate text-sidebar-foreground">{currentOrg?.name}</p>
            <p className="text-xs text-sidebar-foreground/50 font-medium">
              {currentOrg?.type === 'buyer' ? 'Comprador' : 'Fornecedor'}
            </p>
          </div>
        </div>
        <button 
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-sidebar-foreground/70 hover:bg-destructive/10 hover:text-destructive transition-all duration-200"
          data-testid="button-logout"
        >
          <LogOut className="h-4 w-4" />
          Sair da conta
        </button>
      </div>
    </aside>
  );
}
