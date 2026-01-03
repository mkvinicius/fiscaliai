import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { KPICard } from "@/components/ui/kpi-card";
import { DollarSign, TrendingUp, Package, ShoppingCart, BarChart3, PieChart, ArrowRight } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar, BarChart, Cell, Pie, PieChart as RechartsPieChart } from "recharts";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

const SPEND_DATA = [
  { name: "Jan", value: 4200 },
  { name: "Fev", value: 3800 },
  { name: "Mar", value: 5100 },
  { name: "Abr", value: 4600 },
  { name: "Mai", value: 5800 },
  { name: "Jun", value: 4900 },
  { name: "Jul", value: 6200 },
];

const CATEGORY_DATA = [
  { name: "Matéria Prima", value: 45, color: "hsl(var(--primary))" },
  { name: "Embalagens", value: 25, color: "hsl(221 83% 53%)" },
  { name: "Equipamentos", value: 20, color: "hsl(142 76% 36%)" },
  { name: "Outros", value: 10, color: "hsl(38 92% 50%)" },
];

const SUPPLIER_DATA = [
  { name: "Fornecedor A", value: 12500 },
  { name: "Fornecedor B", value: 9800 },
  { name: "Fornecedor C", value: 7200 },
  { name: "Fornecedor D", value: 5400 },
  { name: "Fornecedor E", value: 3100 },
];

export default function AnalyticsPage() {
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

  const totalSpend = SPEND_DATA.reduce((acc, item) => acc + item.value, 0);
  const avgSpend = Math.round(totalSpend / SPEND_DATA.length);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-analytics">
          Análises
        </h1>
        <p className="text-muted-foreground mt-1 text-sm sm:text-base">
          Insights sobre suas compras e fornecedores
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-6 lg:grid-cols-4">
        <KPICard 
          title="Gasto Total" 
          value={`R$ ${(totalSpend).toLocaleString('pt-BR')}`}
          icon={DollarSign}
          trend={{ value: 12, isPositive: true }}
          description="Este ano"
          data-testid="kpi-total-spend"
        />
        <KPICard 
          title="Média Mensal" 
          value={`R$ ${avgSpend.toLocaleString('pt-BR')}`}
          icon={TrendingUp}
          description="Por mês"
          iconClassName="bg-blue-500/10 text-blue-500"
          data-testid="kpi-avg-spend"
        />
        <KPICard 
          title="Produtos" 
          value={products.length}
          icon={Package}
          description="Cadastrados"
          iconClassName="bg-violet-500/10 text-violet-500"
          data-testid="kpi-products"
        />
        <KPICard 
          title="Cotações" 
          value={rfqs.length}
          icon={ShoppingCart}
          description="Realizadas"
          iconClassName="bg-amber-500/10 text-amber-500"
          data-testid="kpi-rfqs"
        />
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <Card className="premium-shadow-md">
          <CardHeader className="pb-4 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base sm:text-lg font-semibold">Gastos Mensais</CardTitle>
                <CardDescription className="text-xs sm:text-sm">Evolução de gastos ao longo do ano</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-2 sm:px-6">
            <div className="h-[200px] sm:h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={SPEND_DATA}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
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
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `${value/1000}k`}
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
                    formatter={(value: number) => [`R$ ${value.toLocaleString('pt-BR')}`, 'Gastos']}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="value" 
                    stroke="hsl(var(--primary))" 
                    fillOpacity={1} 
                    fill="url(#colorValue)" 
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="premium-shadow-md">
          <CardHeader className="pb-4 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-500">
                <PieChart className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base sm:text-lg font-semibold">Por Categoria</CardTitle>
                <CardDescription className="text-xs sm:text-sm">Distribuição de gastos</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="h-[150px] w-[150px] sm:h-[180px] sm:w-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={CATEGORY_DATA}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={70}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {CATEGORY_DATA.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none', 
                        boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                        backgroundColor: 'hsl(var(--card))',
                        padding: '8px 12px'
                      }}
                      formatter={(value: number) => [`${value}%`, '']}
                    />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-2">
                {CATEGORY_DATA.map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-sm">{item.name}</span>
                    </div>
                    <span className="text-sm font-semibold">{item.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="premium-shadow-md">
        <CardHeader className="pb-4 px-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base sm:text-lg font-semibold">Top Fornecedores</CardTitle>
                <CardDescription className="text-xs sm:text-sm">Maiores volumes de compra</CardDescription>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground h-8">
              Ver Todos <ArrowRight className="h-3 w-3" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-2 sm:px-6">
          <div className="h-[200px] sm:h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SUPPLIER_DATA} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted/30" horizontal={false} />
                <XAxis 
                  type="number"
                  stroke="hsl(var(--muted-foreground))" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={false}
                  tickFormatter={(value) => `${value/1000}k`}
                />
                <YAxis 
                  type="category"
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={false}
                  width={90}
                />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '12px', 
                    border: 'none', 
                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                    backgroundColor: 'hsl(var(--card))',
                    padding: '12px 16px'
                  }}
                  formatter={(value: number) => [`R$ ${value.toLocaleString('pt-BR')}`, 'Volume']}
                />
                <Bar 
                  dataKey="value" 
                  fill="hsl(var(--primary))" 
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
