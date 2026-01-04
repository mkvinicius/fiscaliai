import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Building2, ShoppingCart, DollarSign, Clock, TrendingUp, ArrowRight, ChevronRight } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";

const MOCK_CUSTOMERS: Record<string, any> = {
  "1": { id: "1", name: "Empresa Alpha Ltda", cnpj: "12.345.678/0001-99", totalOrders: 15, totalSpent: 45000, status: "active" },
  "2": { id: "2", name: "Indústria Beta S.A.", cnpj: "98.765.432/0001-11", totalOrders: 8, totalSpent: 28000, status: "active" },
  "3": { id: "3", name: "Comércio Gama ME", cnpj: "11.222.333/0001-44", totalOrders: 3, totalSpent: 5500, status: "inactive" },
};

const MOCK_ORDERS: Record<string, any[]> = {
  "1": [
    { id: "ord-001", date: "2024-01-10", items: 5, total: 4500, status: "delivered" },
    { id: "ord-002", date: "2024-01-08", items: 3, total: 2800, status: "delivered" },
    { id: "ord-003", date: "2024-01-05", items: 8, total: 6200, status: "delivered" },
    { id: "ord-004", date: "2024-01-02", items: 2, total: 1500, status: "delivered" },
    { id: "ord-005", date: "2023-12-28", items: 4, total: 3200, status: "delivered" },
    { id: "ord-006", date: "2023-12-20", items: 6, total: 4800, status: "delivered" },
    { id: "ord-007", date: "2023-12-15", items: 3, total: 2100, status: "delivered" },
    { id: "ord-008", date: "2023-12-10", items: 7, total: 5500, status: "delivered" },
    { id: "ord-009", date: "2023-12-05", items: 4, total: 3400, status: "delivered" },
    { id: "ord-010", date: "2023-11-28", items: 2, total: 1800, status: "delivered" },
    { id: "ord-011", date: "2023-11-20", items: 5, total: 4200, status: "delivered" },
    { id: "ord-012", date: "2023-11-15", items: 3, total: 2500, status: "delivered" },
    { id: "ord-013", date: "2023-11-10", items: 1, total: 800, status: "delivered" },
    { id: "ord-014", date: "2023-11-05", items: 2, total: 1200, status: "delivered" },
    { id: "ord-015", date: "2023-10-28", items: 3, total: 500, status: "pending" },
  ],
  "2": [
    { id: "ord-020", date: "2024-01-09", items: 4, total: 5500, status: "shipped" },
    { id: "ord-021", date: "2024-01-05", items: 6, total: 4200, status: "delivered" },
    { id: "ord-022", date: "2023-12-28", items: 3, total: 3800, status: "delivered" },
    { id: "ord-023", date: "2023-12-20", items: 5, total: 4500, status: "delivered" },
    { id: "ord-024", date: "2023-12-12", items: 2, total: 2200, status: "delivered" },
    { id: "ord-025", date: "2023-12-05", items: 4, total: 3300, status: "delivered" },
    { id: "ord-026", date: "2023-11-28", items: 3, total: 2500, status: "delivered" },
    { id: "ord-027", date: "2023-11-20", items: 2, total: 2000, status: "delivered" },
  ],
  "3": [
    { id: "ord-030", date: "2024-01-05", items: 2, total: 2200, status: "pending" },
    { id: "ord-031", date: "2023-12-15", items: 3, total: 1800, status: "delivered" },
    { id: "ord-032", date: "2023-11-10", items: 2, total: 1500, status: "delivered" },
  ],
};

export default function SupplierCustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const customer = MOCK_CUSTOMERS[id || ""];
  const orders = MOCK_ORDERS[id || ""] || [];

  if (!customer) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Cliente não encontrado</p>
        <Link href="/app/supplier/customers">
          <Button variant="outline" className="mt-4">Voltar</Button>
        </Link>
      </div>
    );
  }

  const statusConfig: Record<string, { label: string; className: string }> = {
    pending: { label: "Pendente", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
    confirmed: { label: "Confirmado", className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
    shipped: { label: "Enviado", className: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400" },
    delivered: { label: "Entregue", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  };

  const customerStatusConfig: Record<string, { label: string; className: string }> = {
    active: { label: "Ativo", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
    inactive: { label: "Inativo", className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  };

  const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'shipped').length;
  const deliveredOrders = orders.filter(o => o.status === 'delivered').length;

  const MobileOrderCard = (row: any, index: number) => {
    const config = statusConfig[row.status] || statusConfig.pending;
    
    return (
      <Link href={`/app/supplier/orders/${row.id}`} className="block">
        <Card className="premium-shadow-sm cursor-pointer hover:border-primary/30 transition-all active:scale-[0.98]" data-testid={`card-order-${row.id}`}>
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <ShoppingCart className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm">#{row.id}</p>
                  <Badge variant="secondary" className={`rounded-md font-medium text-[10px] ${config.className}`}>
                    {config.label}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                  <span>{row.items} itens</span>
                  <span>•</span>
                  <span>{new Date(row.date).toLocaleDateString('pt-BR')}</span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <p className="font-semibold text-emerald-600">
                    R$ {row.total.toLocaleString('pt-BR')}
                  </p>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    );
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex items-center gap-3">
        <Link href="/app/supplier/customers">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-xl sm:text-2xl font-bold font-display tracking-tight" data-testid="title-customer-detail">
            {customer.name}
          </h1>
          <p className="text-muted-foreground text-sm">{customer.cnpj}</p>
        </div>
        <Badge variant="secondary" className={`rounded-lg font-medium ${customerStatusConfig[customer.status]?.className}`}>
          {customerStatusConfig[customer.status]?.label}
        </Badge>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="premium-shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                <ShoppingCart className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xl font-bold" data-testid="text-total-orders">{customer.totalOrders}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Total Pedidos</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-lg font-bold text-emerald-600" data-testid="text-total-spent">R$ {(customer.totalSpent / 1000).toFixed(0)}k</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Total Gasto</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xl font-bold">{pendingOrders}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Em Andamento</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xl font-bold">{deliveredOrders}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Entregues</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="premium-shadow-md">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-muted-foreground" />
            Histórico de Pedidos
          </CardTitle>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <div className="text-center py-8">
              <ShoppingCart className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">Nenhum pedido encontrado</p>
            </div>
          ) : (
            <DataTable 
              columns={[
                { 
                  header: "Pedido", 
                  cell: (row: any) => (
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                        <ShoppingCart className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-semibold">#{row.id}</p>
                        <p className="text-xs text-muted-foreground">{row.items} itens</p>
                      </div>
                    </div>
                  )
                },
                { 
                  header: "Data", 
                  cell: (row: any) => (
                    <span className="text-sm">{new Date(row.date).toLocaleDateString('pt-BR')}</span>
                  )
                },
                { 
                  header: "Valor", 
                  cell: (row: any) => (
                    <span className="font-semibold text-emerald-600">
                      R$ {row.total.toLocaleString('pt-BR')}
                    </span>
                  )
                },
                { 
                  header: "Status", 
                  cell: (row: any) => {
                    const config = statusConfig[row.status] || statusConfig.pending;
                    return (
                      <Badge variant="secondary" className={`rounded-md font-medium ${config.className}`}>
                        {config.label}
                      </Badge>
                    )
                  }
                },
                { 
                  header: "", 
                  cell: (row: any) => (
                    <Link href={`/app/supplier/orders/${row.id}`}>
                      <Button variant="ghost" size="sm" className="gap-1" data-testid={`button-view-order-${row.id}`}>
                        Ver <ArrowRight className="h-3 w-3" />
                      </Button>
                    </Link>
                  )
                }
              ]}
              data={orders}
              emptyMessage="Nenhum pedido encontrado."
              mobileCard={MobileOrderCard}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
