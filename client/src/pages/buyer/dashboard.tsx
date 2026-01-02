import { KPICard } from "@/components/ui/kpi-card";
import { useApp } from "@/lib/store";
import { DollarSign, FileText, Package, ShoppingCart, TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

const CHART_DATA = [
  { name: "Jan", spend: 4000 },
  { name: "Feb", spend: 3000 },
  { name: "Mar", spend: 2000 },
  { name: "Apr", spend: 2780 },
  { name: "May", spend: 1890 },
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
        <h1 className="text-3xl font-bold font-display tracking-tight">Dashboard</h1>
        <div className="flex gap-2">
          <Link href="/app/buyer/rfqs/new">
            <Button>Create RFQ</Button>
          </Link>
          <Link href="/app/buyer/movements/new">
            <Button variant="outline">Add Movement</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KPICard 
          title="Total Spend (YTD)" 
          value="$12,345.00" 
          icon={DollarSign}
          trend={{ value: 12, isPositive: true }}
          description="vs last month"
        />
        <KPICard 
          title="Open RFQs" 
          value={openRFQsCount} 
          icon={FileText}
          description="Awaiting quotes"
        />
        <KPICard 
          title="Pending Orders" 
          value={pendingOrdersCount} 
          icon={ShoppingCart}
          description="Need confirmation"
        />
        <KPICard 
          title="Low Stock Items" 
          value={lowStockCount} 
          icon={Package}
          trend={{ value: 5, isPositive: false }}
          className={lowStockCount > 0 ? "border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-900" : ""}
          description="Requires reorder"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Spend Overview</CardTitle>
            <CardDescription>
              Monthly procurement spend for the current fiscal year.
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
                    tickFormatter={(value) => `$${value}`} 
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
            <CardTitle>Action Items</CardTitle>
            <CardDescription>
              Tasks requiring your attention.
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
                    <p className="text-sm font-medium">Reorder needed</p>
                    <p className="text-xs text-muted-foreground">{lowStockCount} items below min quantity</p>
                  </div>
                  <Button size="sm" variant="secondary" className="h-8">View</Button>
                </div>
              )}
              
              <div className="flex items-center gap-4 p-3 rounded-lg border border-border">
                <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600">
                  <TrendingUp size={16} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Review Q3 Forecast</p>
                  <p className="text-xs text-muted-foreground">Generated 2 days ago</p>
                </div>
                <Button size="sm" variant="ghost" className="h-8">View</Button>
              </div>

               <div className="flex items-center gap-4 p-3 rounded-lg border border-border">
                <div className="h-8 w-8 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center text-purple-600">
                  <FileText size={16} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Draft RFQ: Office Supplies</p>
                  <p className="text-xs text-muted-foreground">Created yesterday by You</p>
                </div>
                <Button size="sm" variant="ghost" className="h-8">Resume</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
