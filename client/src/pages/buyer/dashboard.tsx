import { KPICard } from "@/components/ui/kpi-card";
import { useApp } from "@/lib/store";
import { DollarSign, FileText, Package, ShoppingCart, TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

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
  const { products, rfqs, orders } = useApp();

  const lowStockCount = products.filter(p => p.currentQty <= p.minQty).length;
  const openRFQsCount = rfqs.filter(r => r.status === 'open').length;
  const pendingOrdersCount = orders.filter(o => o.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold font-display tracking-tight">Painel de Controle</h1>
        <div className="flex gap-2">
          <Link href="/app/buyer/rfqs/new">
            <Button>Criar Cotação</Button>
          </Link>
          <Link href="/app/buyer/movements/new">
            <Button variant="outline">Novo Movimento</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KPICard 
          title="Gasto Total (Anual)" 
          value="R$ 12.345,00" 
          icon={DollarSign}
          trend={{ value: 12, isPositive: true }}
          description="vs mês anterior"
        />
        <KPICard 
          title="Cotações Abertas" 
          value={openRFQsCount} 
          icon={FileText}
          description="Aguardando resposta"
        />
        <KPICard 
          title="Pedidos Pendentes" 
          value={pendingOrdersCount} 
          icon={ShoppingCart}
          description="Aguardando confirmação"
        />
        <KPICard 
          title="Estoque Baixo" 
          value={lowStockCount} 
          icon={Package}
          trend={{ value: 5, isPositive: false }}
          className={lowStockCount > 0 ? "border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-900" : ""}
          description="Requer reposição"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Visão Geral de Gastos</CardTitle>
            <CardDescription>
              Gasto mensal de compras no ano fiscal atual.
            </CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={CHART_DATA}>
                  <defs>
                    <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    stroke="#888888" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                  />
                  <YAxis 
                    stroke="#888888" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `R$${value}`} 
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="spend" 
                    stroke="hsl(var(--primary))" 
                    fillOpacity={1} 
                    fill="url(#colorSpend)" 
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Ações Necessárias</CardTitle>
            <CardDescription>
              Tarefas que requerem sua atenção.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {lowStockCount > 0 && (
                <div className="flex items-center gap-4 p-3 rounded-lg border border-red-100 bg-red-50/50 dark:bg-red-900/10 dark:border-red-900/50">
                  <div className="h-8 w-8 rounded-full bg-red-100 dark:bg-red-900/50 flex items-center justify-center text-red-600">
                    <Package size={16} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">Reposição necessária</p>
                    <p className="text-xs text-muted-foreground">{lowStockCount} itens abaixo do mínimo</p>
                  </div>
                  <Button size="sm" variant="secondary" className="h-8">Ver</Button>
                </div>
              )}
              
              <div className="flex items-center gap-4 p-3 rounded-lg border border-border">
                <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600">
                  <TrendingUp size={16} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Revisar Previsão Q3</p>
                  <p className="text-xs text-muted-foreground">Gerado há 2 dias</p>
                </div>
                <Button size="sm" variant="ghost" className="h-8">Ver</Button>
              </div>

               <div className="flex items-center gap-4 p-3 rounded-lg border border-border">
                <div className="h-8 w-8 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center text-purple-600">
                  <FileText size={16} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Rascunho: Material de Escritório</p>
                  <p className="text-xs text-muted-foreground">Criado ontem por Você</p>
                </div>
                <Button size="sm" variant="ghost" className="h-8">Retomar</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
