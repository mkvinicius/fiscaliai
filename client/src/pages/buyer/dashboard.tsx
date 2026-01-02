import { KPICard } from "@/components/ui/kpi-card";
import { DollarSign, FileText, Package, ShoppingCart, TrendingUp, Plus, ArrowRight } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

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

  const lowStockCount = products.filter((p: any) => p.currentQty <= p.minQty).length;
  const openRFQsCount = rfqs.filter((r: any) => r.status === 'open').length;
  const pendingOrdersCount = orders.filter((o: any) => o.status === 'pending').length;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight" data-testid="title-buyer-dashboard">
            Painel de Controle
          </h1>
          <p className="text-muted-foreground mt-1">
            Acompanhe suas compras e gerencie seu estoque
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/app/buyer/rfqs/new">
            <Button className="gap-2 shadow-lg shadow-primary/20" data-testid="button-new-rfq">
              <Plus className="h-4 w-4" />
              Nova Cotação
            </Button>
          </Link>
          <Link href="/app/buyer/products/new">
            <Button variant="outline" className="gap-2" data-testid="button-new-product">
              <Package className="h-4 w-4" />
              Novo Produto
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <KPICard 
          title="Gasto Total (Anual)" 
          value="R$ 12.345" 
          icon={DollarSign}
          trend={{ value: 12, isPositive: true }}
          description="vs mês anterior"
          data-testid="kpi-total-spend"
        />
        <KPICard 
          title="Cotações Abertas" 
          value={openRFQsCount} 
          icon={FileText}
          description="Aguardando resposta"
          iconClassName="bg-blue-500/10 text-blue-500"
          data-testid="kpi-open-rfqs"
        />
        <KPICard 
          title="Pedidos Pendentes" 
          value={pendingOrdersCount} 
          icon={ShoppingCart}
          description="Aguardando confirmação"
          iconClassName="bg-amber-500/10 text-amber-500"
          data-testid="kpi-pending-orders"
        />
        <KPICard 
          title="Estoque Baixo" 
          value={lowStockCount} 
          icon={Package}
          trend={lowStockCount > 0 ? { value: 5, isPositive: false } : undefined}
          className={lowStockCount > 0 ? "border-destructive/30 bg-destructive/5" : ""}
          iconClassName={lowStockCount > 0 ? "bg-destructive/10 text-destructive" : "bg-orange-500/10 text-orange-500"}
          description="Requer reposição"
          data-testid="kpi-low-stock"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="lg:col-span-4 premium-shadow-md">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold">Visão Geral de Gastos</CardTitle>
                <CardDescription className="mt-1">
                  Gasto mensal de compras no ano fiscal atual
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="text-muted-foreground gap-1">
                Ver Relatório
                <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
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
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false}
                    dy={10}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `R$${value}`}
                    dx={-10}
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
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold">Ações Necessárias</CardTitle>
            <CardDescription>
              Tarefas que requerem sua atenção
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {lowStockCount > 0 && (
              <div className="flex items-center gap-4 p-4 rounded-xl border border-destructive/20 bg-destructive/5 transition-all hover:bg-destructive/10">
                <div className="h-10 w-10 rounded-xl bg-destructive/10 flex items-center justify-center text-destructive shrink-0">
                  <Package className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">Reposição necessária</p>
                  <p className="text-xs text-muted-foreground">{lowStockCount} itens abaixo do mínimo</p>
                </div>
                <Link href="/app/buyer/products">
                  <Button size="sm" variant="secondary" className="rounded-lg shrink-0">
                    Ver
                  </Button>
                </Link>
              </div>
            )}
            
            <div className="flex items-center gap-4 p-4 rounded-xl border transition-all hover:bg-muted/50">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">Revisar Previsão Q3</p>
                <p className="text-xs text-muted-foreground">Gerado há 2 dias</p>
              </div>
              <Button size="sm" variant="ghost" className="rounded-lg shrink-0">
                Ver
              </Button>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl border transition-all hover:bg-muted/50">
              <div className="h-10 w-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-500 shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">Rascunho: Material de Escritório</p>
                <p className="text-xs text-muted-foreground">Criado ontem por Você</p>
              </div>
              <Button size="sm" variant="ghost" className="rounded-lg shrink-0">
                Retomar
              </Button>
            </div>

            {lowStockCount === 0 && (
              <div className="flex items-center gap-4 p-4 rounded-xl border border-success/20 bg-success/5">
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
    </div>
  );
}
