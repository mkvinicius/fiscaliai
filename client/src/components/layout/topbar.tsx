import { Bell, Search, Moon, Sun, Building2, ChevronDown, Sparkles } from "lucide-react";
import { useApp } from "@/lib/store";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";

export function Topbar() {
  const { currentUser, currentOrg } = useApp();
  const { setTheme, theme } = useTheme();
  const [location] = useLocation();

  const getPageTitle = () => {
    if (location.includes('/dashboard')) return 'Painel';
    if (location.includes('/products')) return 'Produtos';
    if (location.includes('/rfqs')) return 'Cotações';
    if (location.includes('/orders')) return 'Pedidos';
    if (location.includes('/suppliers')) return 'Fornecedores';
    if (location.includes('/messages')) return 'Mensagens';
    if (location.includes('/settings')) return 'Configurações';
    if (location.includes('/billing')) return 'Faturamento';
    if (location.includes('/analytics')) return 'Análises';
    return 'Hub Pedidos';
  };

  return (
    <header className="h-16 border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-20 flex items-center justify-between px-6 gap-4">
      <div className="flex items-center gap-6 flex-1">
        <div>
          <h2 className="text-lg font-semibold font-display tracking-tight text-foreground">
            {getPageTitle()}
          </h2>
        </div>
        
        <div className="relative w-80 hidden lg:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input 
            type="text" 
            placeholder="Buscar produtos, cotações, pedidos..." 
            className="w-full bg-muted/50 hover:bg-muted rounded-xl pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:bg-background border border-transparent focus:border-border transition-all duration-200 placeholder:text-muted-foreground/70"
            data-testid="input-search"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
            ⌘K
          </kbd>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button 
          variant="ghost" 
          size="icon"
          className="rounded-xl hover:bg-muted"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          data-testid="button-toggle-theme"
        >
          <Sun className="h-[18px] w-[18px] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-[18px] w-[18px] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Alternar tema</span>
        </Button>

        <Button variant="ghost" size="icon" className="relative rounded-xl hover:bg-muted" data-testid="button-notifications">
          <Bell className="h-[18px] w-[18px] text-muted-foreground" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full animate-pulse" />
        </Button>

        <div className="w-px h-6 bg-border mx-2" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-3 rounded-xl hover:bg-muted h-10" data-testid="button-org-selector">
              <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
                <Building2 className="h-3.5 w-3.5 text-primary" />
              </div>
              <span className="font-medium text-sm hidden md:inline max-w-32 truncate">{currentOrg?.name}</span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64 rounded-xl p-2">
            <DropdownMenuLabel className="text-xs text-muted-foreground font-normal px-2">Suas Organizações</DropdownMenuLabel>
            <DropdownMenuSeparator className="my-2" />
            <DropdownMenuItem className="rounded-lg p-2 cursor-pointer">
              <div className="flex items-center gap-3 w-full">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <span className="text-sm font-semibold text-primary">{currentOrg?.name.charAt(0)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{currentOrg?.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{currentOrg?.type === 'buyer' ? 'Comprador' : 'Fornecedor'}</p>
                </div>
                <Badge variant="secondary" className="text-[10px] px-1.5">Atual</Badge>
              </div>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="my-2" />
            <DropdownMenuItem className="rounded-lg p-2 cursor-pointer text-muted-foreground">
              <Sparkles className="h-4 w-4 mr-2" />
              Criar Nova Organização
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-xl p-0 hover:bg-muted" data-testid="button-user-menu">
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarFallback className="rounded-lg bg-gradient-to-br from-primary to-primary/80 text-primary-foreground text-sm font-semibold">
                  {currentUser?.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-64 rounded-xl p-2" align="end">
            <div className="px-3 py-3 mb-2 rounded-lg bg-muted/50">
              <p className="text-sm font-semibold">{currentUser?.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{currentUser?.email}</p>
            </div>
            <DropdownMenuItem className="rounded-lg cursor-pointer">
              Meu Perfil
            </DropdownMenuItem>
            <DropdownMenuItem className="rounded-lg cursor-pointer">
              Preferências
            </DropdownMenuItem>
            <DropdownMenuSeparator className="my-2" />
            <DropdownMenuItem className="rounded-lg cursor-pointer text-muted-foreground">
              Ajuda & Suporte
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
