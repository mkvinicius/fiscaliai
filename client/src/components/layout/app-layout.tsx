import { Link, useLocation } from "wouter";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LayoutDashboard, FileSearch, Calculator, Building2, TrendingUp, LogOut, Menu, X, MessageSquare, CalendarDays } from "lucide-react";
import { useState } from "react";

const NAV_ITEMS = [
  { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard, badge: null },
  { href: "/app/auditor", label: "Auditor NCM", icon: FileSearch, badge: null },
  { href: "/app/simulador", label: "Simulador", icon: Calculator, badge: null },
  { href: "/app/creditos", label: "Créditos", icon: TrendingUp, badge: "Beta" },
  { href: "/app/reforma2026", label: "Reforma 2026", icon: CalendarDays, badge: "Novo" },
  { href: "/app/assistente", label: "Assistente IA", icon: MessageSquare, badge: "Novo" },
  { href: "/app/empresas", label: "Empresas", icon: Building2, badge: null },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { currentUser, logout } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Sessão expirada</p>
          <Link href="/auth/login"><Button>Fazer login</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background" data-testid="app-layout">
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-card border-r transform transition-transform lg:relative lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between h-16 px-6 border-b">
          <Link href="/app/dashboard">
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-600 to-emerald-500 flex items-center justify-center text-white text-sm font-bold">F</div>
              <span className="font-bold text-lg">Fiscal<span className="text-emerald-600">AI</span></span>
            </div>
          </Link>
          <button className="lg:hidden" onClick={() => setMobileOpen(false)}><X className="h-5 w-5" /></button>
        </div>

        <nav className="p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = location.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href}>
                <div className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-colors ${isActive ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`} data-testid={`nav-${item.label.toLowerCase().replace(/\s/g, "-")}`}>
                  <item.icon className="h-5 w-5" />
                  <span className="flex-1">{item.label}</span>
                  {item.badge && <Badge variant="secondary" className="text-xs py-0 px-1.5">{item.badge}</Badge>}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-700 dark:text-emerald-400 text-sm font-bold">
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{currentUser.name}</p>
              <p className="text-xs text-muted-foreground truncate">{currentUser.email}</p>
            </div>
          </div>
          <Button variant="ghost" className="w-full justify-start text-muted-foreground" onClick={logout} data-testid="button-logout">
            <LogOut className="h-4 w-4 mr-2" /> Sair
          </Button>
        </div>
      </aside>

      {mobileOpen && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />}

      <div className="flex-1 flex flex-col min-h-screen">
        <header className="h-16 border-b flex items-center px-6 lg:hidden">
          <button onClick={() => setMobileOpen(true)} data-testid="button-menu">
            <Menu className="h-6 w-6" />
          </button>
          <span className="ml-4 font-bold">FiscalAI</span>
        </header>
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
