import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { KPICard } from "@/components/ui/kpi-card";
import { DollarSign, TrendingUp, Package, ShoppingCart, BarChart3, PieChart, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar, BarChart, Cell, Pie, PieChart as RechartsPieChart } from "recharts";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function AnalyticsPage() {
  const { data: analytics, isLoading, error } = useQuery({
    queryKey: ['/api/buyer/analytics'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight">Análises</h1>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Erro</AlertTitle>
          <AlertDescription>
            Não foi possível carregar as análises. Tente novamente mais tarde.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const data = analytics as any || {
    totalSpend: 0,
    monthlySpend: [],
    categorySpend: [],
    supplierSpend: [],
    orderCount: 0,
    rfqCount: 0,
    productCount: 0
  };

  const totalSpend = data.totalSpend || 0;
  const avgSpend = data.monthlySpend?.length > 0 
    ? Math.round(totalSpend / data.monthlySpend.length) 
    : 0;
  
  const SPEND_DATA = data.monthlySpend?.length > 0 ? data.monthlySpend : [
    { name: "Jan", value: 0 },
    { name: "Fev", value: 0 },
    { name: "Mar", value: 0 },
  ];

  const CATEGORY_DATA = data.categorySpend?.length > 0 ? data.categorySpend : [
    { name: "Sem dados", value: 100, color: "hsl(var(--muted))" },
  ];

  const SUPPLIER_DATA = data.supplierSpend?.length > 0 ? data.supplierSpend : [];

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
          value={data.productCount}
          icon={Package}
          description="Cadastrados"
          iconClassName="bg-violet-500/10 text-violet-500"
          data-testid="kpi-products"
        />
        <KPICard 
          title="Cotações" 
          value={data.rfqCount}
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
                      {CATEGORY_DATA.map((entry: any, index: number) => (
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
                {CATEGORY_DATA.map((item: any, index: number) => (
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
