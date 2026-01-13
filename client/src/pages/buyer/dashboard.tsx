import { KPICard } from "@/components/ui/kpi-card";
import { DollarSign, FileText, Package, ShoppingCart, TrendingUp, Plus, ArrowRight, AlertTriangle, Building2, Sparkles, Star } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { WelcomeModal } from "@/components/onboarding/welcome-modal";

const CHART_DATA = [
  { name: "Jan", spend: 4000 },
  { name: "Fev", spend: 3000 },
  { name: "Mar", spend: 2000 },
  { name: "Abr", spend: 2780 },
  { name: "Mai", spend: 1890 },
  { name: "Jun", spend: 2390 },
  { name: "Jul", spend: 3490 },
];

export default function BuyerDashboard() {
  const { data: products = [] } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProducts(),
  });

  const { data: rfqs = [] } = useQuery({
    queryKey: ['rfqs'],
    queryFn: () => api.getRfqs(),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['orders'],
    queryFn: () => api.getOrders(),
  });

  const { data: lowStockProducts = [] } = useQuery<any[]>({
    queryKey: ['/api/buyer/alerts/low-stock'],
  });

  const { data: suggestedSuppliers = [] } = useQuery<any[]>({
    queryKey: ['/api/buyer/suggested-suppliers'],
  });

  const lowStockCount = lowStockProducts.length || products.filter((p: any) => p.currentQty <= p.minQty).length;
  const openRFQsCount = rfqs.filter((r: any) => r.status === 'open').length;
  const pendingOrdersCount = orders.filter((o: any) => o.status === 'pending').length;

  return (
    <>
    <WelcomeModal />
    <div className="space-y-6 sm:space-y-8">
      {/* Header - mobile optimizado */}
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-buyer-dashboard">
            Painel de Controle
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Acompanhe suas compras e gerencie seu estoque
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
          <Link href="/app/buyer/rfqs/new" className="flex-1 sm:flex-initial">
            <Button className="w-full sm:w-auto gap-2 shadow-lg shadow-primary/20 h-11 sm:h-10" data-testid="button-new-rfq">
              <Plus className="h-4 w-4" />
              Nova Cotação
            </Button>
          </Link>
          <Link href="/app/buyer/products/new" className="flex-1 sm:flex-initial">
            <Button variant="outline" className="w-full sm:w-auto gap-2 h-11 sm:h-10" data-testid="button-new-product">
              <Package className="h-4 w-4" />
              Novo Produto
            </Button>
          </Link>
        </div>
      </div>

      {/* KPIs - 2x2 no mobile, 4 colunas no desktop */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-6 lg:grid-cols-4">
        <Link href="/app/buyer/analytics" className="block">
          <KPICard 
            title="Gasto Anual" 
            value="R$ 12.345" 
            icon={DollarSign}
            trend={{ value: 12, isPositive: true }}
            description="vs mês anterior"
            className="cursor-pointer hover:border-primary/30 transition-colors"
            data-testid="kpi-total-spend"
          />
        </Link>
        <Link href="/app/buyer/rfqs" className="block">
          <KPICard 
            title="RFQs Abertas" 
            value={openRFQsCount} 
            icon={FileText}
            description="Aguardando"
            iconClassName="bg-blue-500/10 text-blue-500"
            className="cursor-pointer hover:border-primary/30 transition-colors"
            data-testid="kpi-open-rfqs"
          />
        </Link>
        <Link href="/app/buyer/orders" className="block">
          <KPICard 
            title="Pedidos" 
            value={pendingOrdersCount} 
            icon={ShoppingCart}
            description="Pendentes"
            iconClassName="bg-amber-500/10 text-amber-500"
            className="cursor-pointer hover:border-primary/30 transition-colors"
            data-testid="kpi-pending-orders"
          />
        </Link>
        <Link href="/app/buyer/products" className="block">
          <KPICard 
            title="Estoque Baixo" 
            value={lowStockCount} 
            trend={lowStockCount > 0 ? { value: 5, isPositive: false } : undefined}
            className={`cursor-pointer hover:border-primary/30 transition-colors ${lowStockCount > 0 ? "border-destructive/30 bg-destructive/5" : ""}`}
            iconClassName={lowStockCount > 0 ? "bg-destructive/10 text-destructive" : "bg-orange-500/10 text-orange-500"}
            icon={Package}
            description="Reposição"
            data-testid="kpi-low-stock"
          />
        </Link>
      </div>

      {/* Cards - empilhados no mobile, lado a lado no desktop */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-7">
        <Card className="lg:col-span-4 premium-shadow-md">
          <CardHeader className="pb-4 px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base sm:text-lg font-semibold">Visão Geral de Gastos</CardTitle>
                <CardDescription className="mt-1 text-xs sm:text-sm">
                  Gasto mensal no ano fiscal atual
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="text-muted-foreground gap-1 self-start sm:self-center h-8">
                Ver Relatório
                <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="px-2 sm:px-6">
            <div className="h-[200px] sm:h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={CHART_DATA}>
                  <defs>
                    <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted/30" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false}
                    dy={10}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `${value/1000}k`}
                    dx={-5}
                    width={35}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '12px', 
                      border: 'none', 
                      boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                      backgroundColor: 'hsl(var(--card))',
                      padding: '12px 16px'
                    }}
                    labelStyle={{ fontWeight: 600, marginBottom: 4 }}
                    formatter={(value: number) => [`R$ ${value.toLocaleString('pt-BR')}`, 'Gastos']}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="spend" 
                    stroke="hsl(var(--primary))" 
                    fillOpacity={1} 
                    fill="url(#colorSpend)" 
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 premium-shadow-md">
          <CardHeader className="pb-4 px-4 sm:px-6">
            <CardTitle className="text-base sm:text-lg font-semibold">Ações Necessárias</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Tarefas que requerem sua atenção
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 px-4 sm:px-6">
            {lowStockCount > 0 && (
              <div className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border border-destructive/20 bg-destructive/5 transition-all hover:bg-destructive/10 active:scale-[0.98]">
                <div className="h-10 w-10 rounded-xl bg-destructive/10 flex items-center justify-center text-destructive shrink-0">
                  <Package className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">Reposição necessária</p>
                  <p className="text-xs text-muted-foreground">{lowStockCount} itens abaixo do mínimo</p>
                </div>
                <Link href="/app/buyer/products">
                  <Button size="sm" variant="secondary" className="rounded-lg shrink-0 h-8 px-3">
                    Ver
                  </Button>
                </Link>
              </div>
            )}
            
            <Link href="/app/buyer/analytics" className="block">
              <div className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border transition-all hover:bg-muted/50 active:scale-[0.98]">
                <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">Revisar Previsão Q3</p>
                  <p className="text-xs text-muted-foreground">Gerado há 2 dias</p>
                </div>
                <Button size="sm" variant="ghost" className="rounded-lg shrink-0 h-8 px-3">
                  Ver
                </Button>
              </div>
            </Link>

            <Link href="/app/buyer/rfqs/new" className="block">
              <div className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border transition-all hover:bg-muted/50 active:scale-[0.98]">
                <div className="h-10 w-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-500 shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">Rascunho: Material de Escritório</p>
                  <p className="text-xs text-muted-foreground">Criado ontem por Você</p>
                </div>
                <Button size="sm" variant="ghost" className="rounded-lg shrink-0 h-8 px-3">
                  Retomar
                </Button>
              </div>
            </Link>

            {lowStockCount === 0 && (
              <div className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border border-success/20 bg-success/5">
                <div className="h-10 w-10 rounded-xl bg-success/10 flex items-center justify-center text-success shrink-0">
                  <Package className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-success">Estoque saudável</p>
                  <p className="text-xs text-muted-foreground">Todos os produtos acima do mínimo</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Alertas de Estoque e Fornecedores Sugeridos */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        {/* Alertas de Estoque Baixo */}
        {lowStockProducts.length > 0 && (
          <Card className="premium-shadow-md border-amber-500/30">
            <CardHeader className="pb-3 px-4 sm:px-6">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    Alertas de Estoque
                    <Badge variant="secondary" className="bg-amber-100 text-amber-700 text-[10px]">
                      {lowStockProducts.length}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Produtos abaixo do nível mínimo
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 px-4 sm:px-6">
              {lowStockProducts.slice(0, 4).map((product: any) => (
                <div 
                  key={product.id} 
                  className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200/50 dark:border-amber-800/30"
                >
                  <div className="h-9 w-9 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-600 shrink-0">
                    <Package className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{product.name}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>Atual: <span className="text-amber-600 font-medium">{product.currentQty}</span></span>
                      <span>•</span>
                      <span>Mín: {product.minQty}</span>
                    </div>
                  </div>
                  <Link href="/app/buyer/rfqs/new">
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs">
                      Cotar
                    </Button>
                  </Link>
                </div>
              ))}
              {lowStockProducts.length > 4 && (
                <Link href="/app/buyer/products" className="block">
                  <Button variant="ghost" className="w-full gap-2 text-amber-600" size="sm">
                    Ver todos ({lowStockProducts.length}) <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        )}

        {/* Fornecedores Sugeridos */}
        {suggestedSuppliers.length > 0 && (
          <Card className="premium-shadow-md border-violet-500/20">
            <CardHeader className="pb-3 px-4 sm:px-6">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-violet-500/10 flex items-center justify-center text-violet-500">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    Fornecedores Sugeridos
                    <Badge variant="secondary" className="bg-violet-100 text-violet-700 text-[10px]">
                      IA
                    </Badge>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Baseado no seu histórico de compras
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 px-4 sm:px-6">
              {suggestedSuppliers.slice(0, 3).filter((s: any) => s?.org).map((supplier: any, index: number) => (
                <div 
                  key={supplier.org.id} 
                  className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border hover:bg-muted/50 transition-colors"
                >
                  <div className="h-9 w-9 rounded-lg bg-violet-500/10 flex items-center justify-center text-violet-600 font-semibold text-sm shrink-0">
                    {index === 0 ? <Star className="h-4 w-4 fill-current" /> : (index + 1)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{supplier.org.name}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{supplier.orderCount || 0} pedidos</span>
                      <span>•</span>
                      <span>R$ {(supplier.totalValue || 0).toLocaleString('pt-BR', { minimumFractionDigits: 0 })}</span>
                    </div>
                  </div>
                  <Link href="/app/buyer/rfqs/new">
                    <Button size="sm" variant="secondary" className="h-7 px-2 text-xs rounded-lg">
                      Convidar
                    </Button>
                  </Link>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
    </>
  );
}
